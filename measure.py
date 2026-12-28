"""
Checks the model on words of the book that it wasn't trained on, and saves the result for the website in docs/test.js.

python measure.py 1661-0.txt

The file is the same as in the notebook: The Adventures of Sherlock Holmes from Project Gutenberg.
"""
import json
import re
import sys
from pathlib import Path

import numpy as np

from next_word import WINDOW, chances, clean, number_of

# the same steps as in the notebook
text = Path(sys.argv[1]).read_text(encoding="utf-8")
text = text[text.find("To Sherlock Holmes she is always"):text.find("*** END OF THIS PROJECT GUTENBERG EBOOK")].lower()
text = re.sub(r"\n+\s*[ivxlcdm]+\.\s+[a-z][a-z\s\-',&]+(?:\n+)?", "\n", text)      # headings
text = re.sub(r"\n+\s*[ivxlcdm]+\.\s*\n+", "\n", text)                              # numbers of the parts
numbers = np.array([number_of.get(word, 0) for word in clean(text)])
if len(numbers) != 104376 or 0 in numbers:
    sys.exit("This is another edition of the book, the model didn't learn from it.")

# a random fifth of all words was kept out of the training
count = len(numbers) - WINDOW
kept = np.random.RandomState(42).permutation(count)[:-(-count // 5)]
windows, truth = np.lib.stride_tricks.sliding_window_view(numbers, WINDOW)[kept], numbers[kept + WINDOW]
last_four = np.where(np.arange(WINDOW) < WINDOW - 4, 0, windows)


def places(windows):
    """1 where the right word is the likeliest, 2 where it comes second, and so on."""
    found = []
    for some, right in zip(np.array_split(windows, 20), np.array_split(truth, 20)):
        chance = chances(some)
        found.append((chance > chance[np.arange(len(right)), right][:, None]).sum(axis=1) + 1)
    return np.concatenate(found)


place = places(windows)
result = {
    "words": len(kept), "first": np.mean(place == 1), "five": np.mean(place <= 5),
    "the": np.mean(truth == number_of["the"]), "lastFour": np.mean(places(last_four) == 1),
}
print(json.dumps(result, indent=2))
result = {name: value if name == "words" else round(float(value), 4) for name, value in result.items()}
text = "// Made by measure.py: how well the model does on words of the book that it wasn't trained on. Do not edit.\n"
Path(__file__).with_name("docs").joinpath("test.js").write_text(text + f"const TEST = {json.dumps(result)};\n")
