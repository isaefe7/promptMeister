"""Splits text into word, punctuation and whitespace units with character offsets."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

UNIT_RE = re.compile(r"\w+(?:['’]\w+)*|[^\w\s]|\s+")


@dataclass(frozen=True)
class Unit:
    start: int
    end: int
    text: str
    kind: Literal["word", "punct", "space"]


def split_units(text: str) -> list[Unit]:
    units = []
    for m in UNIT_RE.finditer(text):
        s = m.group(0)
        kind = "space" if s.isspace() else "word" if (s[0].isalnum() or s[0] == "_") else "punct"
        units.append(Unit(m.start(), m.end(), s, kind))
    return units
