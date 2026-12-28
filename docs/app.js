/* The page: a sentence on a tape and five suspects for the next word. The model is in predict.js, the drawings are in figures.js. */

// lines of the book, and the word that comes next there
const LINES = [
  ["there was never any mystery", "in"],
  ["pray sit down on the sofa said", "holmes"],
  ["you see but you do not", "observe"],
  ["it was late before sherlock", "holmes"],
  ["to sherlock holmes she is always", "the"],
  ["well moonshine is a brighter thing than fog said", "holmes"],
  ["it is a capital mistake to theorise before one has", "data"],
  ["sherlock holmes sat silent for a few", "minutes"],
  ["how could my hair have", "been"],
  ["there is nothing so important as", "trifles"],
  ["i think watson that you", "have"],
];

const SCALES = [[0.05, 0.01], [0.1, 0.02], [0.2, 0.05], [0.3, 0.1], [0.5, 0.1], [1, 0.2]];      // the top of the wall, and the step between two lines
const CALM = matchMedia("(prefers-reduced-motion: reduce)");
const MOUSE = matchMedia("(hover: hover)").matches;
const find = id => document.getElementById(id);
const percent = chance => chance < 0.01 ? "<1%" : `${Math.round(chance * 100)}%`;
const quoted = words => words.map(word => `“${word}”`).join(" and ");
const text = find("text");

function make(tag, className, parent, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  parent.append(element);
  return element;
}

// ------------------------------------------------------------ the wall and the suspects

const marks = [...new Set(SCALES.flatMap(([top, step]) => Array.from({ length: Math.round(top / step) }, (_, i) => +((i + 1) * step).toFixed(2))))]
  .map(chance => ({ chance, line: make("span", "", find("wall"), `${Math.round(chance * 100)}%`) }));

const places = FIGURES.map((figure, i) => {
  const button = make("button", "suspect", find("suspects"));
  button.type = "button";
  button.innerHTML = `<span class="figure"><svg viewBox="0 0 200 1400" aria-hidden="true">${figure}</svg></span><span class="plate"><b></b><small></small></span>`;
  button.style.setProperty("--place", i);
  button.onclick = () => { stop(); take(suspects[order.indexOf(i)]?.word); };
  return { button, word: button.querySelector("b"), chance: button.querySelector("small"), eyes: button.querySelector(".eyes"), pupils: [...button.querySelectorAll(".pupil")] };
});

// some words can only be one of them
const CAST = { holmes: 0, sherlock: 0, watson: 1, doctor: 1, king: 2, lord: 2, boy: 3, lad: 3, she: 4, her: 4, miss: 4, lady: 4, woman: 4 };

/* Who stands where: mixed, but always the same for the same text. */
function lineUp(seed) {
  let number = 7;
  for (const letter of seed) number = (number * 31 + letter.charCodeAt(0)) % 9973;
  const order = [0, 1, 2, 3, 4], swap = (a, b) => { [order[a], order[b]] = [order[b], order[a]]; };
  for (let i = 4; i > 0; i--) {
    number = (number * 137 + 11) % 9973;
    swap(i, number % (i + 1));
  }
  suspects.forEach(({ word }, i) => { if (word in CAST) swap(i, order.indexOf(CAST[word])); });
  return order;
}

// ------------------------------------------------------------ reading the text

/* Splits the text into the words that the model knows, the ones that it doesn't, and the first letters of the next. */
function read() {
  const pieces = text.value.split(/\s+/).filter(Boolean).map(piece => ({ piece, words: clean(piece) }));
  let letters = "";
  const last = pieces.at(-1);
  if (last && !/\s$/.test(text.value) && last.words.length === 1 && !NUMBER.has(last.words[0]) && WORDS.some(word => word?.startsWith(last.words[0]))) {
    letters = pieces.pop().words[0];
  }
  for (const each of pieces) each.known = each.words.filter(word => NUMBER.has(word));
  return { pieces, letters, known: pieces.flatMap(each => each.known), unknown: pieces.flatMap(each => each.words.filter(word => !NUMBER.has(word))) };
}

let suspects = [], order = [], state, answer = null;

function update() {
  state = read();
  suspects = nextWords(state.known, state.letters);
  order = lineUp(state.known.join(" ") + state.letters);

  // the tape: words that aren't in the book are crossed out, words that are too long ago are pale
  const written = find("written");
  written.textContent = "";
  let left = state.known.length;
  for (const { piece, words, known } of state.pieces) {
    make("span", words.length && !known.length ? "unknown" : left > WINDOW ? "old" : "", written, piece);
    written.append(" ");
    left -= known.length;
  }
  written.append(state.letters);
  find("ghost").textContent = suspects[0]?.word.slice(state.letters.length) ?? "";

  // the wall grows with the tallest suspect
  const [top] = SCALES.find(([top]) => (suspects[0]?.chance ?? 0) <= top * 0.94) ?? SCALES.at(-1), step = SCALES.find(scale => scale[0] === top)[1];
  for (const { chance, line } of marks) {
    line.style.bottom = `${chance / top * 100}%`;
    line.classList.toggle("shown", chance <= top && Math.abs(chance / step - Math.round(chance / step)) < 0.01);
  }
  places.forEach(({ button, word, chance }, i) => {
    const suspect = suspects[order.indexOf(i)];
    button.disabled = !suspect;
    button.classList.toggle("tallest", order[0] === i);
    button.classList.toggle("guilty", Boolean(answer) && suspect?.word === answer);
    button.style.setProperty("--height", suspect ? suspect.chance / top : 0);
    word.style.setProperty("--letters", suspect?.word.length ?? 1);
    word.textContent = suspect?.word ?? "";
    chance.textContent = suspect ? percent(suspect.chance) : "";
  });
  note();
  lookAt(order[0]);
}

function note() {
  const { unknown, letters, known } = state;
  let says = MOUSE ? "Press Enter to take the tallest, or click on anyone." : "Tap anyone to take their word.";
  if (writing) says = "It picks one of the five at random, the taller the more often.";
  else if (unknown.length) says = `${quoted(unknown.slice(-2))} ${unknown.length > 1 ? "aren't" : "isn't"} in the book, so it skips ${unknown.length > 1 ? "them" : "it"}.`;
  else if (letters) says = `Only words that start with ${quoted([letters])}.`;
  else if (answer) says = suspects.some(({ word }) => word === answer) ? `In the book it was ${quoted([answer])}.` : `The real one got away. In the book it was ${quoted([answer])}.`;
  else if (!known.length) says = "Write something, or start with one of these five.";
  find("note").textContent = says;
}

// ------------------------------------------------------------ writing

/* Puts a word on the tape, and pulls the tape on by its length. */
function take(word) {
  if (!word) return;
  if (text.value.length > 3000) {      // it only looks at the last 20 words
    text.value = text.value.slice(-1500).replace(/^\S*\s+/, "");
    update();
  }
  const before = state.letters ? text.value.slice(0, text.value.length - text.value.split(/\s+/).at(-1).length) : text.value.trimEnd() + (text.value.trim() ? " " : "");
  const width = find("written").offsetWidth;
  const place = order[suspects.findIndex(suspect => suspect.word === word)];
  text.value = `${before}${word} `;
  answer = null;
  update();
  pull(find("written").offsetWidth - width);
  hop(places[place]?.button);
  speak();
}

let pulled = 0;
function pull(distance) {
  if (CALM.matches) return;
  pulled += distance;
  find("tape").style.setProperty("--pulled", `${-pulled}px`);
  find("written").animate([{ translate: `${distance}px` }, { translate: "0" }], { duration: 260, easing: "cubic-bezier(.2, .8, .3, 1)" });
}

const hop = button => CALM.matches || button?.querySelector("svg").animate([{ translate: "0 0" }, { translate: "0 -26px" }, { translate: "0 0" }], { duration: 300, easing: "ease-out" });

let speaking;
function speak() {
  clearTimeout(speaking);
  speaking = setTimeout(() => { find("spoken").textContent = suspects.map(({ word, chance }) => `${word}, ${percent(chance)}`).join("; "); }, 900);
}

text.oninput = () => { stop(); answer = null; update(); speak(); };
text.onkeydown = event => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  stop();
  take(suspects[0]?.word);
};
// the tape only runs forward, so the cursor stays at the end
text.onselect = text.onclick = text.onfocus = text.onkeyup = () => requestAnimationFrame(() => { if (text.selectionStart === text.selectionEnd) text.setSelectionRange(text.value.length, text.value.length); });

// after a click the cursor stays in the text, so you can go on writing
for (const id of ["suspects", "auto", "line"]) find(id).onmousedown = event => event.preventDefault();

let line = 0;
function show(number) {
  stop();
  line = number % LINES.length;
  text.value = `${LINES[line][0]} `;
  answer = LINES[line][1];
  update();
  speak();
}
find("line").onclick = () => show(line + 1);

// it writes by itself: draws one of the five, the likelier the more often
let writing = 0;
function draw() {
  let left = Math.random() * suspects.reduce((sum, { chance }) => sum + chance, 0);
  return suspects.find(({ chance }) => (left -= chance) <= 0) ?? suspects[0];
}
function stop() {
  clearInterval(writing);
  writing = 0;
  find("auto").setAttribute("aria-pressed", "false");
  find("auto").textContent = "Let it write";
}
find("auto").onclick = () => {
  if (writing) { stop(); note(); return; }
  if (state.letters) take(suspects[0]?.word);
  writing = setInterval(() => take(draw().word), 460);
  find("auto").setAttribute("aria-pressed", "true");
  find("auto").textContent = "Stop";
  answer = null;
  update();
};

// ------------------------------------------------------------ the eyes

const centre = element => { const { left, top, width, height } = element.getBoundingClientRect(); return [left + width / 2, top + height / 2]; };

function look(x, y) {
  for (const { eyes, pupils } of places) {
    const [ex, ey] = centre(eyes), far = Math.hypot(x - ex, y - ey) || 1, reach = 4.6 * Math.min(1, far / 90);
    for (const pupil of pupils) pupil.style.translate = `${(x - ex) / far * reach}px ${(y - ey) / far * reach}px`;
  }
}
let pointerAt = 0;
function lookAt(place) {
  if (performance.now() - pointerAt > 2500 && place !== undefined) look(...centre(places[place].button.querySelector(".figure")));
}
addEventListener("pointermove", event => { if (event.pointerType === "mouse") { pointerAt = performance.now(); look(event.clientX, event.clientY); } });

// ------------------------------------------------------------ the 100 cases

const first = Math.round(TEST.first * 100), five = Math.round(TEST.five * 100);
find("solved").textContent = first;
const hat = `<svg viewBox="0 0 100 64"><path d="M20 44C18 12 32 2 50 2S82 12 80 44Z"/><path d="M4 40C10 52 90 52 96 40C98 55 82 62 50 62S2 55 4 40Z"/></svg>`;
find("hats").innerHTML = Array.from({ length: 100 }, (_, i) => `<span class="${i < first ? "first" : i < five ? "five" : ""}">${hat}</span>`).join("");
for (const [kind, says] of [["first", `${first} times the tallest suspect was the right one`], ["five", `${five - first} times it was one of the other four`], ["", `${100 - five} got away`]]) {
  const item = make("li", kind, find("key"));
  item.innerHTML = hat;
  item.append(says);
}
find("facts").textContent = `Checked on ${TEST.words.toLocaleString("en-US")} words of the book that it wasn't trained on. Always accusing “the” would solve ${Math.round(TEST.the * 100)}. It looks back 20 words, but the last four are nearly all it needs: with only those it still solves ${Math.round(TEST.lastFour * 100)}.`;

show(0);
if (MOUSE) text.focus({ preventScroll: true });      // on a phone the keyboard would jump up
