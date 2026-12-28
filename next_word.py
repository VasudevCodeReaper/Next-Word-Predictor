"""
The trained LSTM, worked out with numpy. It doesn't need TensorFlow.

python next_word.py holmes and i walked down the
"""
import pickle
import re
import string
import sys
import zipfile
from pathlib import Path

import h5py
import numpy as np

MODEL = Path(__file__).parent/"model"
WINDOW = 20      # it looks at the last 20 words
UNSAID = {1997, 5688, 5791, 5979, 6213}      # insults of 1892: it knows these words, but never suggests them


class WordList(pickle.Unpickler):
    """tokenizer.pkl holds a Keras object. Only the words in it are needed, so Keras itself isn't."""
    def find_class(self, module, name):
        return type(name, (), {}) if module.startswith("keras") else super().find_class(module, name)


with open(MODEL/"tokenizer.pkl", "rb") as file:
    number_of = WordList(file).load().word_index      # {"the": 1, "and": 2, ...}, the most common first
words = [None, *number_of]                            # number 0 stands for "nothing written yet"

with zipfile.ZipFile(MODEL/"sherlock_next_word_model.keras") as archive, h5py.File(archive.open("model.weights.h5")) as file:
    embedding = file["layers/embedding/vars/0"][:]                                # 100 numbers for every word
    from_word, from_state, bias = (file[f"layers/lstm/cell/vars/{i}"][:] for i in range(3))
    to_words, word_bias = (file[f"layers/dense/vars/{i}"][:] for i in range(2))


def sigmoid(x):
    return 1 / (1 + np.exp(-x))


def clean(text):
    """Small letters and no punctuation, like the text it learned from."""
    text = re.sub("[—–]", " ", text.lower())
    return text.translate(str.maketrans("", "", string.punctuation + "“”‘’")).split()


def chances(window):
    """Reads 20 words, one after the other, and returns the chance of every word to be the next. Takes many windows at once, too."""
    window = np.asarray(window)
    state = memory = np.zeros((*window.shape[:-1], len(from_state)))
    for i in range(WINDOW):
        gates = embedding[window[..., i]] @ from_word + state @ from_state + bias
        take, keep, new, show = np.split(gates, 4, axis=-1)
        memory = sigmoid(keep) * memory + sigmoid(take) * np.tanh(new)
        state = sigmoid(show) * np.tanh(memory)
    score = np.exp(state @ to_words + word_bias)
    return score / score.sum(axis=-1, keepdims=True)


def repeats(written):
    """Does the end of the text repeat 3 to 6 words that are already in it?"""
    for length in range(3, min(6, len(written) // 2) + 1):
        if any(written[i:i + length] == written[-length:] for i in range(len(written) - 2 * length + 1)):
            return True
    return False


def next_words(text, count=5):
    """The likeliest next words with their chances. Words that aren't in the book are skipped."""
    written = [word for word in clean(text) if word in number_of]
    numbers = [number_of[word] for word in written][-WINDOW:]
    chance = chances([0] * (WINDOW - len(numbers)) + numbers)
    found = {}
    for number in np.argsort(-chance):
        word = words[number]
        if word and number not in UNSAID and not repeats([*written, word]):
            found[word] = float(chance[number])
            if len(found) == count:
                return found


if __name__ == "__main__":
    for word, chance in next_words(" ".join(sys.argv[1:])).items():
        print(f"{chance:6.1%}  {word}")
