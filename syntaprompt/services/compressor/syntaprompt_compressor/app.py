"""HTTP API. Binds to localhost by default: prompts may hold private data."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from . import __version__
from .compressor import compress
from .protect import is_locked_word, protected_ranges
from .scorers import FrequencyScorer, Scorer, make_scorer
from .units import split_units

MAX_CHARS = 200_000
MAX_ITEMS = 64


class Item(BaseModel):
    id: str
    text: str = Field(max_length=MAX_CHARS)
    protected: list[tuple[int, int]] = []


class CompressRequest(BaseModel):
    items: list[Item] = Field(max_length=MAX_ITEMS)
    rate: float = Field(0.75, gt=0, le=1)


class ItemResult(BaseModel):
    id: str
    text: str
    words: int
    kept_words: int
    target_words: int
    dropped: list[str]


class CompressResponse(BaseModel):
    scorer: str
    items: list[ItemResult]


class ScoreRequest(BaseModel):
    text: str = Field(max_length=MAX_CHARS)


def create_app(scorer: Scorer | None = None) -> FastAPI:
    state: dict[str, object] = {"scorer": scorer, "error": None}

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        if state["scorer"] is None:
            kind = os.environ.get("SYNTAPROMPT_SCORER", "causal")
            try:
                state["scorer"] = make_scorer(kind, os.environ.get("SYNTAPROMPT_MODEL"))
            except Exception as err:  # model missing or no torch: keep serving with the fallback
                state["scorer"] = FrequencyScorer()
                state["error"] = f"{type(err).__name__}: {err}"
        yield

    app = FastAPI(title="SyntaPrompt compressor", version=__version__, lifespan=lifespan)

    def current() -> Scorer:
        s = state["scorer"]
        if s is None:
            raise HTTPException(503, "scorer not ready")
        return s  # type: ignore[return-value]

    @app.get("/health")
    def health() -> dict[str, object]:
        s = current()
        return {"status": "ok", "version": __version__, "scorer": s.name, "degraded": state["error"] is not None, "error": state["error"]}

    @app.post("/v1/compress", response_model=CompressResponse)
    def compress_items(req: CompressRequest) -> CompressResponse:
        s = current()
        items = []
        for it in req.items:
            r = compress(it.text, req.rate, s, list(it.protected))
            items.append(ItemResult(id=it.id, text=r.text, words=r.words, kept_words=r.kept_words, target_words=r.target_words, dropped=r.dropped))
        return CompressResponse(scorer=s.name, items=items)

    @app.post("/v1/score")
    def score(req: ScoreRequest) -> dict[str, object]:
        """Per-word information, for UIs that show a heat map."""
        s = current()
        from .compressor import _word_scores

        units = split_units(req.text)
        scores = _word_scores(req.text, units, s)
        ranges = protected_ranges(req.text)
        return {
            "scorer": s.name,
            "units": [
                {
                    "text": u.text,
                    "start": u.start,
                    "score": round(scores[i], 3),
                    "locked": is_locked_word(u.text) or any(u.start < e and u.end > b for b, e in ranges),
                }
                for i, u in enumerate(units)
                if u.kind == "word"
            ],
        }

    return app
