"use strict";

// Samma frågor och poäng används för båda lärmetoderna.
const questions = [
{
code: 'print("Hej!")',
options: ["Hej!", "print", '"Hej!"', "Vet inte"],
answer: 0
},
{
code: 'print("namn")',
options: ["Ingenting", "namn", "Ett fel", "Vet inte"],
answer: 1
},
{
code: 'djur = "katt"\nprint(djur)',
options: ["djur", '"djur"', "katt", "Vet inte"],
answer: 2
},
{
code: "antal = 2\nantal = 6\nprint(antal)",
options: ["2", "6", "8", "Vet inte"],
answer: 1
},
{
code: "print(4 + 3)",
options: ["43", "4 + 3", "7", "Vet inte"],
answer: 2
},
{
code: "antal = 3\nprint(antal * 2)",
options: ["6", "5", "32", "Vet inte"],
answer: 0
}
];

function calculateScore(answers) {
return questions.reduce((score, question, index) => {
return score + (answers[index] === question.answer ? 1 : 0);
}, 0);
}

document.addEventListener("DOMContentLoaded", () => {
const phase =
new URLSearchParams(window.location.search).get("phase") === "post"
? "Eftertest"
: "Förtest";

document.querySelector("#test-title").textContent = phase;
document.title = `${phase} – PyLearn`;

const form = document.querySelector("#knowledge-form");
const container = document.querySelector("#questions");
const error = document.querySelector("#test-error");
const result = document.querySelector("#test-result");
const submit = document.querySelector("#submit-test");

let submitted = false;

questions.forEach((question, index) => {
const fieldset = document.createElement("fieldset");
const legend = document.createElement("legend");

legend.textContent = `${index + 1}. Vad skriver koden ut?`;
fieldset.append(legend);

const pre = document.createElement("pre");
const code = document.createElement("code");

code.textContent = question.code;
pre.append(code);
fieldset.append(pre);

question.options.forEach((option, optionIndex) => {
const label = document.createElement("label");
label.className = "answer-option";

const input = document.createElement("input");
input.type = "radio";
input.name = `question-${index}`;
input.value = String(optionIndex);

const text = document.createElement("span");
text.textContent = option;

label.append(input, text);
fieldset.append(label);
});

container.append(fieldset);
});

form.hidden = false;

form.addEventListener("change", () => {
error.textContent = "";
});

form.addEventListener("submit", event => {
event.preventDefault();

if (submitted) {
return;
}

const data = new FormData(form);

const answers = questions.map((question, index) => {
const value = data.get(`question-${index}`);
return value === null ? null : Number(value);
});

const missing = answers.findIndex(answer => answer === null);

if (missing !== -1) {
error.textContent =
`Svara på fråga ${missing + 1}. Du kan välja Vet inte.`;

form.querySelector(`[name="question-${missing}"]`).focus();
return;
}

const score = calculateScore(answers);
submitted = true;

form.querySelectorAll("fieldset").forEach(fieldset => {
fieldset.disabled = true;
});

submit.disabled = true;
error.textContent = "";

result.hidden = false;
result.textContent =
`${phase} klart. Du fick ${score} av ${questions.length} poäng. ` +
"Resultatet sparas inte ännu och försvinner när sidan laddas om.";

result.focus();
});
});