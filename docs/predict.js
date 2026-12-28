/* The trained LSTM, working in the browser. Its weights are in model.js, one character for each. */

const WINDOW = 20, UNITS = 150, PER_WORD = 100;
const WORDS = [null, ...MODEL.words.split(" ")];      // the most common first, number 0 stands for "nothing written yet"
const NUMBER = new Map(WORDS.map((word, number) => [word, number]));
const UNSAID = new Set(MODEL.unsaid);

function unpack({ scale, data }) {
  const weights = new Float32Array(data.length), wide = data.length / scale.length;
  for (let i = 0; i < data.length; i++) {
    const code = data.charCodeAt(i);
    weights[i] = ((code === 33 ? 92 : code) - 80) / 45 * scale[Math.floor(i / wide)];
  }
  return weights;
}

const embedding = unpack(MODEL.embedding), fromWord = unpack(MODEL.fromWord), fromState = unpack(MODEL.fromState), toWords = unpack(MODEL.toWords);
const sigmoid = x => 1 / (1 + Math.exp(-x));

/* Adds matrix × values to the sums. */
function add(sums, matrix, values) {
  for (let row = 0, at = 0; row < sums.length; row++) {
    let sum = 0;
    for (let i = 0; i < values.length; i++) sum += matrix[at++] * values[i];
    sums[row] += sum;
  }
}

/* Reads the last 20 words, one after the other, and returns the chance of every word to be the next. */
function chances(numbers) {
  const state = new Float32Array(UNITS), memory = new Float32Array(UNITS);
  for (let i = numbers.length - WINDOW; i < numbers.length; i++) {
    const number = numbers[i] ?? 0, gates = Float32Array.from(MODEL.bias);
    add(gates, fromWord, embedding.subarray(number * PER_WORD, (number + 1) * PER_WORD));
    add(gates, fromState, state);
    for (let k = 0; k < UNITS; k++) {
      const take = sigmoid(gates[k]), keep = sigmoid(gates[k + UNITS]), fresh = Math.tanh(gates[k + UNITS * 2]), show = sigmoid(gates[k + UNITS * 3]);
      memory[k] = keep * memory[k] + take * fresh;
      state[k] = show * Math.tanh(memory[k]);
    }
  }
  const scores = Float32Array.from(MODEL.wordBias);
  add(scores, toWords, state);
  const powers = scores.map(Math.exp), sum = powers.reduce((a, b) => a + b);
  return powers.map(power => power / sum);
}

/* Small letters and no punctuation, like the text it learned from. */
const clean = text => text.toLowerCase().replace(/[—–]/g, " ").replace(/[!-/:-@[-`{-~“”‘’]/g, "").split(/\s+/).filter(Boolean);

/* Does the end of the text repeat 3 to 6 words that are already in it? */
function repeats(written) {
  for (let length = 3; length <= Math.min(6, Math.floor(written.length / 2)); length++) {
    const end = written.slice(-length).join(" ");
    for (let i = 0; i <= written.length - 2 * length; i++) if (written.slice(i, i + length).join(" ") === end) return true;
  }
  return false;
}

/* The five likeliest next words. If the first letters are known, only words with these letters count. */
function nextWords(written, letters = "") {
  let chance = chances(written.map(word => NUMBER.get(word)));
  if (letters) {
    chance = chance.map((value, number) => WORDS[number]?.startsWith(letters) ? value : 0);
    const sum = chance.reduce((a, b) => a + b);
    chance = chance.map(value => value / sum);
  }
  const found = [];
  for (const number of [...chance.keys()].sort((a, b) => chance[b] - chance[a])) {
    const word = WORDS[number];
    if (!chance[number] || found.length === 5) break;
    if (word && !UNSAID.has(number) && !repeats([...written, word])) found.push({ word, chance: chance[number] });
  }
  return found;
}
