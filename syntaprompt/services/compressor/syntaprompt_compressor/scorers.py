"""Scorers assign self-information (surprisal, in bits) to spans of text.

High surprisal = the model could not predict the text = it carries information. Compression drops the
lowest-surprisal words first (Selective Context / LLMLingua idea).
"""

from __future__ import annotations

import math
import re
from collections import Counter
from typing import Protocol

Span = tuple[int, int, float]  # start, end, surprisal in bits


class Scorer(Protocol):
    name: str

    def spans(self, text: str) -> list[Span]: ...


# Very common words: little information on their own.
STOPWORDS = {
    # English
    "a", "an", "the", "and", "or", "of", "to", "in", "on", "at", "for", "with", "by", "from", "as", "is", "are",
    "was", "were", "be", "been", "it", "this", "that", "these", "those", "which", "who", "so", "very", "really",
    "just", "also", "then", "there", "here", "about", "into", "some", "any", "would", "could", "should", "will",
    "i", "you", "we", "they", "he", "she", "my", "your", "our", "their", "its",
    "basically", "actually", "literally", "honestly", "totally", "quite", "kind", "sort", "please", "kindly",
    # Turkish
    "ve", "bir", "bu", "şu", "o", "için", "ile", "da", "de", "ki", "mi", "çok", "daha", "en", "gibi", "olarak",
    "olan", "her", "veya", "ya", "ise", "kadar", "sonra", "önce", "ben", "sen", "biz", "siz", "onlar", "bunu",
    "şunu", "onu", "bana", "sana", "yani", "aslında", "gerçekten", "tabii", "artık", "zaten",
}

WORD_RE = re.compile(r"\w+(?:['’]\w+)*")


class FrequencyScorer:
    """Model-free fallback: stop words and repeated words score low, long rare words high."""

    name = "frequency"

    def spans(self, text: str) -> list[Span]:
        seen: Counter[str] = Counter()
        out: list[Span] = []
        for m in WORD_RE.finditer(text):
            w = m.group(0).lower()
            base = 1.0 if w in STOPWORDS else 2.0 + min(len(w), 12) * 0.6
            out.append((m.start(), m.end(), base / (1 + seen[w])))
            seen[w] += 1
        return out


class CausalLMScorer:
    """Token surprisal -log2 p(token | previous tokens) from a small causal LM (default Qwen2.5-0.5B)."""

    def __init__(self, model_name: str = "Qwen/Qwen2.5-0.5B", max_tokens: int = 1024, overlap: int = 128, threads: int | None = None):
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer

        if threads:
            torch.set_num_threads(threads)
        self._torch = torch
        self.name = f"causal:{model_name}"
        self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        if not self.tokenizer.is_fast:
            raise ValueError("A fast tokenizer (offset mapping) is required.")
        self.model = AutoModelForCausalLM.from_pretrained(model_name, torch_dtype=torch.float32)
        self.model.eval()
        self.max_tokens = max_tokens
        self.overlap = overlap
        start = self.tokenizer.bos_token_id
        if start is None:
            start = self.tokenizer.eos_token_id
        self.start_id = start

    def spans(self, text: str) -> list[Span]:
        torch = self._torch
        enc = self.tokenizer(text, return_offsets_mapping=True, add_special_tokens=False)
        ids: list[int] = enc["input_ids"]
        offsets: list[tuple[int, int]] = enc["offset_mapping"]
        surprisal: list[float] = []
        step = self.max_tokens - self.overlap - 1
        for begin in range(0, len(ids), step):
            ctx_begin = max(0, begin - self.overlap)
            chunk = ids[ctx_begin : begin + step]
            inp = torch.tensor([[self.start_id, *chunk]])
            with torch.no_grad():
                logits = self.model(inp).logits[0, :-1].float()
            logp = torch.log_softmax(logits, dim=-1)
            target = torch.tensor(chunk)
            values = -logp[torch.arange(len(chunk)), target] / math.log(2)
            surprisal.extend(values[begin - ctx_begin :].tolist())
        return [(s, e, v) for (s, e), v in zip(offsets, surprisal) if e > s]


def make_scorer(kind: str = "causal", model_name: str | None = None) -> Scorer:
    if kind == "frequency":
        return FrequencyScorer()
    return CausalLMScorer(model_name or "Qwen/Qwen2.5-0.5B")
