"""Entropy-based prompt compression: drop the words a language model finds most predictable."""

from .compressor import CompressResult, compress
from .scorers import CausalLMScorer, FrequencyScorer, Scorer

__all__ = ["compress", "CompressResult", "Scorer", "CausalLMScorer", "FrequencyScorer"]
__version__ = "0.1.0"
