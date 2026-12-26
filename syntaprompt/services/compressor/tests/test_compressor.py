import os

import pytest
from fastapi.testclient import TestClient

from syntaprompt_compressor import FrequencyScorer, compress
from syntaprompt_compressor.app import create_app
from syntaprompt_compressor.units import split_units

FREQ = FrequencyScorer()
TEXT = (
    "Our company is basically a really small coffee shop in Istanbul and we would like to attract "
    "more students who study near the university during the exam season."
)


def test_units_rebuild_text_exactly():
    s = "Merhaba,  dünya!\n- madde 1: {{x}}"
    assert "".join(u.text for u in split_units(s)) == s


def test_rate_one_is_identity():
    assert compress(TEXT, 1.0, FREQ).text == TEXT


def test_drops_low_information_words_first():
    r = compress(TEXT, 0.6, FREQ)
    assert r.target_words == round(r.words * 0.6)
    assert r.target_words <= r.kept_words < r.words
    assert len(r.text) < len(TEXT)
    for stop in ["basically", "really", "the"]:
        assert stop not in r.text.split()
    for key in ["coffee", "Istanbul", "students", "university"]:
        assert key in r.text


def test_never_drops_protected_spans_negations_or_numbers():
    s = 'Please do not use the word "cheap" and never mention {{price}} or version 2.5, see `the code` and https://a.b/the.'
    r = compress(s, 0.2, FREQ)
    for keep in ['"cheap"', "not", "never", "{{price}}", "2.5", "`the code`", "https://a.b/the."]:
        assert keep in r.text
    tr = compress("Müşteriye asla iade sözü verme ve fiyat hakkında hiçbir şey yazma.", 0.3, FREQ)
    for keep in ["asla", "verme", "hiçbir", "yazma"]:
        assert keep in tr.text


def test_locks_whole_negated_sentences_and_sentence_final_words():
    r = compress("The user does not want the very long answer. Write it for the team.", 0.3, FREQ)
    assert r.text.startswith("The user does not want the very long answer.")
    assert r.text.endswith("team.")
    tr = compress("Kargo firmasını değiştirmeyi düşünüyoruz ama henüz karar vermedik.", 0.3, FREQ)
    assert tr.text == "Kargo firmasını değiştirmeyi düşünüyoruz ama henüz karar vermedik."
    ok = compress("Şirketimiz ve biz gerçekten çok büyük bir kargo firmasıyız ama yavaşız.", 0.5, FREQ)
    assert "ama" in ok.text and ok.text.endswith("yavaşız.") and ok.kept_words < ok.words


def test_honours_client_protected_ranges():
    s = "keep this exact phrase please and drop the rest of these words"
    start = s.index("keep")
    r = compress(s, 0.3, FREQ, [(start, start + len("keep this exact phrase"))])
    assert r.text.startswith("keep this exact phrase")


def test_keeps_line_structure_and_punctuation_spacing():
    s = "- the first item is here\n- and the second item is there, right"
    r = compress(s, 0.5, FREQ)
    assert r.text.count("\n") == 1
    assert " ," not in r.text and "  " not in r.text


def test_rejects_bad_rate():
    with pytest.raises(ValueError):
        compress(TEXT, 0, FREQ)


def test_api_roundtrip():
    with TestClient(create_app(FREQ)) as client:
        assert client.get("/health").json()["scorer"] == "frequency"
        r = client.post("/v1/compress", json={"rate": 0.6, "items": [{"id": "goal", "text": TEXT}]})
        assert r.status_code == 200
        item = r.json()["items"][0]
        assert item["id"] == "goal" and item["kept_words"] < item["words"]
        units = client.post("/v1/score", json={"text": "never the coffee"}).json()["units"]
        assert [u["locked"] for u in units] == [True, False, False]
        assert client.post("/v1/compress", json={"rate": 2, "items": []}).status_code == 422


def test_falls_back_when_model_cannot_load(monkeypatch):
    monkeypatch.setenv("SYNTAPROMPT_SCORER", "causal")
    monkeypatch.setenv("SYNTAPROMPT_MODEL", "/nonexistent/model")
    with TestClient(create_app()) as client:
        h = client.get("/health").json()
        assert h["scorer"] == "frequency" and h["degraded"] is True


@pytest.mark.skipif(os.environ.get("SYNTAPROMPT_TEST_MODEL") is None, reason="set SYNTAPROMPT_TEST_MODEL to a cached HF model")
def test_causal_scorer_end_to_end():
    from syntaprompt_compressor import CausalLMScorer

    scorer = CausalLMScorer(os.environ["SYNTAPROMPT_TEST_MODEL"], max_tokens=32, overlap=8)
    spans = scorer.spans(TEXT)
    assert spans and all(e > s for s, e, _ in spans)
    r = compress(TEXT, 0.5, scorer)
    assert r.target_words <= r.kept_words < r.words
