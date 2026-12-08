"use strict";

// Fasta ID:n gör att samma fråga kan jämföras före och efter lärandet.
const surveyQuestions = [
{
id: "interest",
text: "Jag är intresserad av att lära mig Python."
},
{
id: "confidence",
text: "Jag känner mig säker på att jag kan lära mig grunderna i Python."
},
{
id: "continue",
text: "Jag vill fortsätta lära mig Python."
},
{
id: "clarity",
text: "Förklaringarna i den metod jag använde var lätta att förstå.",
postOnly: true
},
{
id: "enjoyment",
text: "Jag tyckte att det var roligt att lära mig med den här metoden.",
postOnly: true
}
];

const surveyScale = [
["1", "1 – Instämmer inte alls"],
["2", "2 – Instämmer lite"],
["3", "3 – Varken instämmer eller tar avstånd"],
["4", "4 – Instämmer ganska mycket"],
["5", "5 – Instämmer helt"],
["skip", "Vill inte svara"]
];

function questionsForPhase(phase) {
return surveyQuestions.filter(question => {
return !question.postOnly || phase === "post";
});
}

// null betyder att deltagaren avstår.
// Det ska inte räknas som noll.
function parseSurveyAnswer(value) {
if (value === "skip") {
return null;
}

if (["1", "2", "3", "4", "5"].includes(value)) {
return Number(value);
}

return undefined;
}

document.addEventListener("DOMContentLoaded", () => {
const phase =
new URLSearchParams(location.search).get("phase") === "post"
? "post"
: "pre";

const activeQuestions = questionsForPhase(phase);

const form = document.querySelector("#survey-form");
const container = document.querySelector("#survey-questions");
const error = document.querySelector("#survey-error");
const result = document.querySelector("#survey-result");
const submit = document.querySelector("#survey-submit");
const openQuestions = document.querySelector("#open-questions");

let submitted = false;

const title =
phase === "post" ? "Efter lärandet" : "Före lärandet";

document.querySelector("#survey-title").textContent = title;
document.title = `${title} – PyLearn`;

document.querySelector("#survey-intro").textContent =
phase === "post"
? "Svara utifrån hur du känner nu och den lärmetod du just använde."
: "Svara utifrån hur du känner innan du börjar med lektionerna.";

openQuestions.hidden = phase !== "post";
openQuestions.disabled = phase !== "post";

activeQuestions.forEach((question, index) => {
const fieldset = document.createElement("fieldset");
const legend = document.createElement("legend");

legend.textContent = `${index + 1}. ${question.text}`;
fieldset.append(legend);

surveyScale.forEach(([value, description]) => {
const label = document.createElement("label");
label.className = "survey-option";

const input = document.createElement("input");
input.type = "radio";
input.name = question.id;
input.value = value;

const text = document.createElement("span");
text.textContent = description;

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
const answers = {};

for (const [index, question] of activeQuestions.entries()) {
const value = parseSurveyAnswer(data.get(question.id));

if (value === undefined) {
error.textContent =
`Välj ett alternativ på påstående ${index + 1}. ` +
"Du kan välja Vill inte svara.";

form.querySelector(`[name="${question.id}"]`).focus();
return;
}

answers[question.id] = value;
}

// Underlag som Ahmeds sparfunktion kan använda i nästa byggdel.
// Inget skickas till en server eller sparas i webbläsarens lagring här.
const response = {
version: 1,
phase,
answers,
comments: phase === "post"
? {
helpful: String(data.get("helpful") || "").trim(),
difficult: String(data.get("difficult") || "").trim()
}
: {},
submittedAt: new Date().toISOString()
};

document.dispatchEvent(
new CustomEvent("pylearn:survey-complete", {
detail: response
})
);

submitted = true;

form.querySelectorAll("fieldset").forEach(fieldset => {
fieldset.disabled = true;
});

submit.disabled = true;
error.textContent = "";

result.hidden = false;
result.textContent =
"Tack! Du har fyllt i enkäten. Svaren sparas inte ännu; " +
"detta är en förhandsversion.";

result.focus();
});
});