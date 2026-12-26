"""Spans that compression must never touch. Mirrors PROTECTED in packages/compiler/src/compress.ts."""

from __future__ import annotations

import re

PROTECTED_PATTERNS = [
    re.compile(r"(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\1"),  # fenced code
    re.compile(r"`[^`\n]+`"),  # inline code
    re.compile(r"\\?\{\{[^{}\n]*\}\}"),  # {{variables}}
    re.compile(r"https?://\S+"),  # URLs
    re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+"),  # e-mails
    re.compile(r'"[^"\n]*"|“[^”\n]*”|«[^»\n]*»'),  # quoted text
    re.compile(r"[^\s,;:()]*\d[^\s,;:()]*"),  # anything with a digit
]

# Negations: a sentence holding one is never shortened (dropping a word there can flip its meaning).
NEGATIONS = {
    "not", "no", "never", "none", "nor", "without", "cannot", "can't", "don't", "doesn't", "won't",
    "isn't", "aren't", "shouldn't", "mustn't", "didn't", "wasn't", "weren't", "neither",
    "asla", "değil", "degil", "hiç", "hic", "hiçbir", "hicbir", "yok", "olmadan", "sakın", "sakin",
}
# Words that are kept themselves (limits, contrasts, obligations) without locking their sentence.
KEEP_WORDS = {
    "only", "must", "always", "except", "unless", "but", "however", "exactly", "maximum", "minimum",
    "sadece", "yalnızca", "yalnizca", "mutlaka", "kesinlikle", "hariç", "haric", "ama", "fakat", "ancak", "tam",
}
# Turkish negative verb forms: yazma, kullanmayın, vermedik, yapmaz, gelmiyor, olmamalı…
TR_NEGATIVE_VERB = re.compile(
    r"\w{2,}(?:ma|me)(?:|dı|di|dım|dim|dın|din|dık|dik|dılar|diler|mış|miş|z|zsın|zsin|zlar|zler|yacak|yecek|"
    r"sın|sin|sınlar|sinler|sınız|siniz|lı|li|malı|meli|dan|den|yın|yin|yınız|yiniz|ksızın|ksizin|yan|yen)$"
    r"|\w{2,}(?:mı|mi|mu|mü)yor(?:um|sun|uz|lar|du)?$",
    re.IGNORECASE,
)


def is_negation(word: str) -> bool:
    w = word.lower().replace("’", "'")
    return w in NEGATIONS or w.endswith("n't") or bool(TR_NEGATIVE_VERB.search(w))


def protected_ranges(text: str) -> list[tuple[int, int]]:
    ranges: list[tuple[int, int]] = []
    for pattern in PROTECTED_PATTERNS:
        ranges.extend((m.start(), m.end()) for m in pattern.finditer(text) if m.end() > m.start())
    return ranges


def is_locked_word(word: str) -> bool:
    return is_negation(word) or word.lower() in KEEP_WORDS
