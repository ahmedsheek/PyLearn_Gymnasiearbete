"use strict";

const form = document.querySelector("#participant-start");
const methodSelect = document.querySelector("#study-method");
const idText = document.querySelector("#current-id");
const methodText = document.querySelector("#current-method");
const countText = document.querySelector("#participant-count");
const message = document.querySelector("#storage-message");
const list = document.querySelector("#participant-list");

function methodName(method) {
    return method === "text"
        ? "Textbaserat lärande"
        : "Interaktivt lärande";
}

function showParticipants() {
    const current = window.PyLearnStore.getCurrent();
    const participants = window.PyLearnStore.getAll();

    idText.textContent = current
        ? current.id
        : "Ingen deltagare skapad ännu.";

    methodText.textContent = current
        ? methodName(current.method)
        : "—";

    countText.textContent =
        `${participants.length} demonstrationsförsök sparade på denna webbplats i den här webbläsaren.`;

    list.replaceChildren();

    participants.forEach(participant => {
        const item = document.createElement("li");

        item.textContent =
            `${participant.id} · ${methodName(participant.method)} · Demo`;

        list.append(item);
    });
}

form.addEventListener("submit", event => {
    event.preventDefault();
    message.textContent = "";

    try {
        const current = window.PyLearnStore.getCurrent();

        if (current) {
            const confirmed = window.confirm(
                "Skapa ett nytt demonstrationsförsök? Det nuvarande försöket finns kvar i listan."
            );

            if (!confirmed) {
                return;
            }
        }

        window.PyLearnStore.startDemo(methodSelect.value);
        showParticipants();

        message.textContent =
            "Demonstrationsförsöket är sparat. Tidigare försök finns kvar.";
    } catch (error) {
        message.textContent =
            `Kunde inte skapa försöket: ${error.message}`;
    }
});

function refresh() {
    try {
        showParticipants();
    } catch (error) {
        message.textContent =
            `Kunde inte läsa sparade försök: ${error.message}`;
    }
}

// Uppdatera även när sidan återbesöks eller lagringen ändras i en annan flik.
window.addEventListener("pageshow", refresh);
window.addEventListener("storage", refresh);

refresh();