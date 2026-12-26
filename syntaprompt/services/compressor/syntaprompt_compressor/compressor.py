"""Drops the least informative words of a text until `rate` of its words remain."""

from __future__ import annotations

from dataclasses import dataclass, field

from .protect import is_locked_word, is_negation, protected_ranges
from .scorers import STOPWORDS, Scorer
from .units import Unit, split_units


#: A content word is dropped only when the model was nearly certain of it (bits).
CONTENT_MAX_BITS = 1.0

SENTENCE_END = {".", "!", "?", "…"}


@dataclass
class CompressResult:
    text: str
    words: int
    kept_words: int
    dropped: list[str] = field(default_factory=list)
    #: Words the rate asked to keep; kept_words is higher when the safety rules left too few droppable words.
    target_words: int = 0


def _word_scores(text: str, units: list[Unit], scorer: Scorer) -> list[float]:
    """Sum of span surprisals per unit; a span counts for the unit holding its first non-space character."""
    owner = [-1] * (len(text) + 1)
    for i, u in enumerate(units):
        for c in range(u.start, u.end):
            owner[c] = i
    scores = [0.0] * len(units)
    for start, end, value in scorer.spans(text):
        c = start
        while c < end and text[c].isspace():
            c += 1
        if c < end and owner[c] >= 0:
            scores[owner[c]] += value
    return scores


def compress(text: str, rate: float, scorer: Scorer, protected: list[tuple[int, int]] | None = None) -> CompressResult:
    """Keeps about `rate` (0..1] of the words. Protected spans, negations and constraint words are never dropped."""
    if not 0 < rate <= 1:
        raise ValueError("rate must be in (0, 1]")
    units = split_units(text)
    word_idx = [i for i, u in enumerate(units) if u.kind == "word"]
    if rate == 1 or not word_idx:
        return CompressResult(text, len(word_idx), len(word_idx), target_words=len(word_idx))

    locked = [False] * len(units)
    for start, end in [*protected_ranges(text), *(protected or [])]:
        for i, u in enumerate(units):
            if u.start < end and u.end > start:
                locked[i] = True

    # Sentence-level safety: a sentence with a negation or constraint word is kept whole, and the last word
    # of every sentence (Turkish verb, English object) is kept.
    for sentence in _sentences(units):
        words = [i for i in sentence if units[i].kind == "word"]
        if any(is_negation(units[i].text) for i in words):
            for i in words:
                locked[i] = True
            continue
        for i in words:
            if is_locked_word(units[i].text):
                locked[i] = True
        if words:
            locked[words[-1]] = True

    scores = _word_scores(text, units, scorer)
    free = [i for i in word_idx if not locked[i]]
    function_words = sorted((i for i in free if units[i].text.lower() in STOPWORDS), key=lambda i: (scores[i], -i))
    content_words = sorted(
        (i for i in free if units[i].text.lower() not in STOPWORDS and scores[i] < CONTENT_MAX_BITS),
        key=lambda i: (scores[i], -i),
    )
    target = round(len(word_idx) * rate)
    to_drop = min(len(word_idx) - target, len(function_words) + len(content_words))
    drop = set((function_words + content_words)[:to_drop])

    out: list[str] = []
    skip: set[int] = set()
    for i, u in enumerate(units):
        if i in skip:
            continue
        if i in drop:
            nxt = units[i + 1] if i + 1 < len(units) else None
            if nxt is not None and nxt.kind == "space" and "\n" not in nxt.text:
                skip.add(i + 1)  # swallow the following space
            elif out and out[-1].isspace() and "\n" not in out[-1]:
                out.pop()  # or the preceding one ("word ," -> "word,")
            continue
        out.append(u.text)
    return CompressResult(
        text="".join(out).strip() if text.strip() == text else "".join(out),
        words=len(word_idx),
        kept_words=len(word_idx) - to_drop,
        dropped=[units[i].text for i in sorted(drop)],
        target_words=target,
    )


def _sentences(units: list[Unit]) -> list[list[int]]:
    out: list[list[int]] = [[]]
    for i, u in enumerate(units):
        out[-1].append(i)
        if (u.kind == "punct" and u.text in SENTENCE_END) or (u.kind == "space" and "\n" in u.text):
            out.append([])
    return [s for s in out if s]
