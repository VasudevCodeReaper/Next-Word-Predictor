"""
Shows the page in docs/ and answers the same question as an API.

python app.py, then open http://127.0.0.1:5000
"""
from flask import Flask, jsonify, request

from next_word import clean, next_words, number_of

app = Flask(__name__, static_folder="docs", static_url_path="")


@app.get("/")
def page():
    return app.send_static_file("index.html")


@app.post("/predict")
def predict():
    data = request.get_json(silent=True)
    text = data.get("text") if isinstance(data, dict) else None
    if not isinstance(text, str):
        return jsonify(error='send your words as JSON, like {"text": "holmes shook his"}'), 400
    return jsonify(
        next=[{"word": word, "chance": round(chance, 4)} for word, chance in next_words(text).items()],
        skipped=[word for word in clean(text) if word not in number_of],
    )


if __name__ == "__main__":
    app.run()
