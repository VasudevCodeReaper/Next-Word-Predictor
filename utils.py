import pickle
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.sequence import pad_sequences
import numpy as np

def load_trained_model():
    """
    It will load the model
    """
    model = load_model("model/sherlock_next_word_model.keras")
    return model


def load_tokenizer():
    """
    Loads the saved tokenizer.
    """
    with open("model/tokenizer.pkl", "rb") as file:
        tokenizer = pickle.load(file)

    return tokenizer


def preprocess_text(text, tokenizer, window_size=20):
    """
    Converts user text into the input format expected by the model.
    Also checks whether every input word exists in the tokenizer vocabulary.
    """

    if not text.strip():
        return {
            "error": "Please enter some text."
        }

    words = text.lower().split()

    # Find words that are not in the tokenizer vocabulary
    unknown_words = [
        word for word in words
        if word not in tokenizer.word_index
    ]

    if unknown_words:
        return {
            "error": (
                f"Hmm... '{unknown_words[0]}' isn't part of the Sherlock Holmes "
                "vocabulary that this model was trained on."
            )
        }

    sequence = tokenizer.texts_to_sequences([text])[0]

    padded_sequence = pad_sequences(
        [sequence],
        maxlen=window_size,
        padding="pre"
    )

    return {
        "sequence": padded_sequence
    }


# def predict_next_word(text, model, tokenizer):
#     """
#     Predicts the next word for the given input text.
#     """

#     processed_text = preprocess_text(text, tokenizer)

#     if processed_text is None:
#         return None

#     prediction = model.predict(processed_text, verbose=0)

#     predicted_index = np.argmax(prediction[0])

#     predicted_word = tokenizer.index_word.get(predicted_index)

#     return predicted_word

# Prevent the model from generating repeated phrases.
# If the highest-probability prediction recreates a phrase
# that already exists in the sentence, try the next candidate.

def creates_repetition(words, max_phrase_length=6):
    """
    Checks whether the end of the sentence repeats
    a phrase that already appeared earlier.
    """

    n = len(words)

    for phrase_len in range(3, min(max_phrase_length, n // 2) + 1):

        suffix = words[-phrase_len:]

        # Search earlier parts of the sentence
        for i in range(n - 2 * phrase_len + 1):
            if words[i:i + phrase_len] == suffix:
                return True

    return False

def predict_next_word(text, model, tokenizer):
    """
    Predicts the next word while avoiding repeated phrases.
    """

    processed = preprocess_text(text, tokenizer)

    # Return the error directly if preprocessing failed
    if "error" in processed:
        return processed

    processed_text = processed["sequence"]

    prediction = model.predict(processed_text, verbose=0)[0]

    # Get predictions sorted by probability (highest first)
    top_indices = np.argsort(prediction)[::-1]

    words = text.lower().split()

    for idx in top_indices:

        predicted_word = tokenizer.index_word.get(idx)

        if predicted_word is None:
            continue

        candidate = words + [predicted_word]

        # Reject if it creates a repeated phrase
        if not creates_repetition(candidate):
            return {
                "prediction": predicted_word
            }

    return {
        "error": "Sorry! I couldn't generate a suitable prediction."
    }
