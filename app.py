import streamlit as st

from utils import (
    load_trained_model,
    load_tokenizer,
    predict_next_word
)


st.set_page_config(
    page_title="Sherlock Next Word Predictor",
    page_icon="assets/icon.png",
    layout="centered"
)



st.title("🕵️ Sherlock Next Word Predictor")
st.write("Type a sentence and let the model predict the next word.")

@st.cache_resource
def load_resources():
    model = load_trained_model()
    tokenizer = load_tokenizer()
    return model, tokenizer

model, tokenizer = load_resources()

user_input = st.text_input(
    "Enter a sentence:",
    placeholder="For example: Sherlock Holmes was"
)

if user_input:

    with st.spinner("Thinking..."):

        result = predict_next_word(
            user_input,
            model,
            tokenizer
        )

    if "error" in result:
        st.warning(result["error"])

    else:

        predicted_word = result["prediction"]

        st.markdown("---")
        st.markdown("## Prediction")

        st.markdown(
            f"""
            <div style="
                font-size:22px;
                padding:15px;
                border-radius:10px;
                border:1px solid #888;
                margin-bottom:20px;
            ">
                {user_input}
                <span style="
                    color:#4CAF50;
                    font-weight:bold;
                ">
                    {predicted_word}
                </span>
            </div>
            """,
            unsafe_allow_html=True
        )

        st.markdown("### Suggested Next Word")

        st.markdown(
            f"""
            <div style="
                font-size:36px;
                font-weight:bold;
                color:#4CAF50;
                padding:15px;
                border-radius:12px;
                border:2px solid #4CAF50;
                text-align:center;
            ">
                {predicted_word}
            </div>
            """,
            unsafe_allow_html=True
        )