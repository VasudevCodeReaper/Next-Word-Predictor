import json
import random
import re
import shutil
import subprocess
from pathlib import Path

import pytest

from app import app
from export import export
from next_word import UNSAID, WINDOW, clean, next_words, number_of, words

DOCS = Path(__file__).parent.parent/"docs"


@pytest.fixture
def client():
    return app.test_client()


# the answers of the same model in TensorFlow
@pytest.mark.parametrize("text, expected", [
    ("pray sit down on the sofa said", {"holmes": 0.3946, "he": 0.1630, "i": 0.1454, "the": 0.0371, "that": 0.0290}),
    ("to sherlock holmes she is always", {"a": 0.0632, "in": 0.0455, "to": 0.0415, "very": 0.0246, "the": 0.0224}),
])
def test_same_answers_as_tensorflow(text, expected):
    assert next_words(text) == pytest.approx(expected, abs=0.0001)


def test_capitals_punctuation_and_unknown_words_change_nothing():
    assert clean("“Don't sit—there!” said Holmes.") == ["dont", "sit", "there", "said", "holmes"]
    assert next_words("Pray sit down on the laptop sofa, said") == next_words("pray sit down on the sofa said")


def test_only_the_last_20_words_count():
    twenty = " ".join(words[100:100 + WINDOW])
    assert next_words("holmes " * 3 + twenty) == next_words(twenty)


def test_it_does_not_repeat_itself():
    assert "holmes" in next_words("said")
    assert "holmes" not in next_words("well said holmes well said")


def test_api(client):
    answer = client.post("/predict", json={"text": "I left my laptop with Sherlock"}).get_json()
    assert answer["next"][0]["word"] == "holmes" and answer["skipped"] == ["laptop"]
    assert len(client.post("/predict", json={"text": ""}).get_json()["next"]) == 5
    for wrong in ({}, {"text": 5}, ["text"], None):
        assert client.post("/predict", json=wrong).status_code == 400
    assert client.post("/predict", data="hello").status_code == 400


def test_the_page_has_this_model():
    exported = json.loads((DOCS/"model.js").read_text(encoding="utf-8").split("const MODEL = ")[1].rstrip(";\n"))
    assert exported == export(), "run python export.py"


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node.js")
def test_the_browser_gives_the_same_answers():
    pick = random.Random(1)
    texts = ["", *(" ".join(pick.choices(words[1:], [1 / i for i in range(1, len(words))], k=pick.randint(1, 25))) for _ in range(150))]
    code = "".join((DOCS/name).read_text(encoding="utf-8") for name in ("model.js", "predict.js"))
    code += f"console.log(JSON.stringify({json.dumps(texts)}.map(text => nextWords(clean(text)))))"
    browser = json.loads(subprocess.run(["node", "-"], input=code, capture_output=True, text=True, check=True, encoding="utf-8").stdout)
    same = 0
    for text, found in zip(texts, browser):
        python, browser = next_words(text), {suspect["word"]: suspect["chance"] for suspect in found}
        assert len(browser) == 5 and not UNSAID & {number_of[word] for word in browser}
        # the browser has rounded weights, so words with nearly the same chance may swap places
        assert all(abs(chance - browser[word]) < 0.03 for word, chance in python.items() if word in browser), text
        same += next(iter(python)) == next(iter(browser))
    assert same >= 0.95 * len(texts)


def test_the_page_has_all_its_files(client):
    page = client.get("/").get_data(as_text=True)
    files = re.findall(r'(?:src|href)="([\w./-]+\.\w+)"', page) + re.findall(r"url\(([\w./-]+)\)", (DOCS/"style.css").read_text())
    assert len(files) == 11
    for name in files:
        assert client.get(f"/{name}").status_code == 200, name


def test_the_lines_on_the_page_are_known():
    lines = re.findall(r'\["([a-z ]+)", "([a-z]+)"\]', (DOCS/"app.js").read_text())
    assert len(lines) == 11 and all(word in number_of for line, answer in lines for word in [*line.split(), answer])
