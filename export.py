"""
Writes the trained model into docs/model.js, so that the website can run it in the browser.

python export.py
"""
import json
from pathlib import Path

import numpy as np

import next_word as trained

# One character for every weight: 91 characters stand for 91 steps between the lowest and the highest.
STEPS = [chr(code).replace("\\", "!") for code in range(35, 126)]


def pack(matrix):
    """Every row gets a scale of its own, that keeps the small weights exact."""
    scale = np.abs(matrix).max(axis=1)
    steps = np.round(matrix / scale[:, None] * 45).astype(int) + 45
    return {"scale": short(scale), "data": "".join(np.array(STEPS)[steps.ravel()])}


def short(numbers):
    return [float(f"{number:.4g}") for number in numbers]


def export():
    return {
        "words": " ".join(trained.words[1:]), "unsaid": sorted(trained.UNSAID),
        "embedding": pack(trained.embedding),
        "fromWord": pack(trained.from_word.T), "fromState": pack(trained.from_state.T), "bias": short(trained.bias),
        "toWords": pack(trained.to_words.T), "wordBias": short(trained.word_bias),
    }


if __name__ == "__main__":
    text = "// Made by export.py from the model folder. Do not edit.\nconst MODEL = " + json.dumps(export(), ensure_ascii=False, separators=(",", ":")) + ";\n"
    (Path(__file__).parent/"docs"/"model.js").write_text(text, encoding="utf-8")
    print(f"{len(text) / 1e6:.1f} MB")
