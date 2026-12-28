# Who's next?

A neural network that has read one book, *The Adventures of Sherlock Holmes*, lines up five suspects for the next word. **[Try it in your browser](https://vasudevcodereaper.github.io/Next-Word-Predictor/)**

<a href="https://vasudevcodereaper.github.io/Next-Word-Predictor/">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/VasudevCodeReaper/Next-Word-Predictor/main/docs/img/page.png">
    <img src="docs/img/film.webp" alt="Five figures in Victorian hats stand for five words. The likelier a word, the taller its figure. Then the network writes a sentence by itself">
  </picture>
</a>

The likelier the word, the taller the suspect. Click on one to take the word, or let it write by itself. It has learned the sound of the book, and nothing about its meaning: *there was never any mystery in a man and then the lady had been out of the room*.

## How good is it?

A fifth of the book was kept out of the training. On those 20,872 words:

| | Right word |
|---|---|
| **First guess** | **12.9%** |
| Among its five suspects | 30.1% |
| Always guessing “the” | 5.3% |

It looks back 20 words, but the last four are nearly all it needs: with only those, the first guess is still right for 12.6%.

## How it works

- **The model** is an LSTM with 150 units, made with Keras in `Next_Word.ipynb`. It knows the 8,252 different words of the book.
- **The page** runs it in plain JavaScript, about 15 ms for a word. `export.py` rounds every weight to one character, so the whole model is a 1.7 MB download. The first guess is still right for 12.9%.
- **The API** in `app.py` works out the LSTM with numpy, so there's no TensorFlow to install.

## Run it

Open `docs/index.html`, that's all. For the API:

```bash
pip install -r requirements.txt
```

```bash
python app.py
```

```bash
curl -X POST http://127.0.0.1:5000/predict -H "Content-Type: application/json" -d '{"text": "I left my laptop with Sherlock"}'
```

`python -m pytest` runs the tests. `python measure.py 1661-0.txt` repeats the check above, with the [book from Project Gutenberg](https://www.gutenberg.org/ebooks/1661).

MIT licence, made by [Vasudev Varshney](https://vasudevcodereaper.github.io).
