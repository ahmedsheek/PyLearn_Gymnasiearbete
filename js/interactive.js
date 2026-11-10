"use strict";

/* Uppgifternas instruktioner, startkod och förväntade utskrift */
const printTasks = [
    {
        description:
            "Komplettera koden så att den skriver ut exakt: Hej, världen!",
        starter: 'print("")',
        expected: "Hej, världen!"
    },
    {
        description:
            "Ändra koden så att den skriver ut exakt: Jag lär mig Python!",
        starter: 'print("Hej, världen!")',
        expected: "Jag lär mig Python!"
    }
];

/* Samma övningsmotor används för båda momenten. */
const variableTasks = [
    {
        description: 'Spara texten Hej, världen! i variabeln meddelande. Skriv sedan ut variabeln med print(meddelande).',
        starter: 'meddelande = ""\nprint(meddelande)',
        expected: "Hej, världen!"
    },
    {
        description: 'Variabeln poang börjar på 3. Ge den ett nytt värde, 7, före print(poang). Utskriften ska vara exakt 7.',
        starter: 'poang = 3\n\nprint(poang)',
        expected: "7"
    }
];

const lesson = document.body.dataset.lesson || "print";
const tasks = lesson === "variables" ? variableTasks : printTasks;

/* Kopplingar till HTML */
const taskSelect = document.querySelector("#task-select");
const taskDescription = document.querySelector("#task-description");
const codeInput = document.querySelector("#code-input");
const progress = document.querySelector("#progress");
const output = document.querySelector("#output");
const feedback = document.querySelector("#feedback");
const statusText = document.querySelector("#python-status");

const runButton = document.querySelector("#run-button");
const stopButton = document.querySelector("#stop-button");
const resetButton = document.querySelector("#reset-button");
const retryButton = document.querySelector("#retry-button");
const nextButton = document.querySelector("#next-button");
const nextLesson = document.querySelector("#next-lesson");

/* Uppgifternas tillstånd */
let currentTask = 0;
let completed = tasks.map(() => false);
let drafts = tasks.map(task => task.starter);

/* Python körs i en separat worker */
let worker = null;
let ready = false;
let running = false;
let timer = null;

function showFeedback(message, state = "") {
    feedback.textContent = message;
    feedback.dataset.state = state;

    nextButton.hidden =
        state !== "success" || completed.every(Boolean);
}

function updateButtons() {
    runButton.disabled = !ready || running;
    stopButton.disabled = !running;
    taskSelect.disabled = running;
    codeInput.readOnly = running;
}

function showTask() {
    taskDescription.textContent = tasks[currentTask].description;
    codeInput.value = drafts[currentTask];
    output.textContent = "Här visas din utskrift.";
    showFeedback(completed[currentTask]
        ? "Du har redan klarat den här uppgiften. Du kan prova igen."
        : "", completed[currentTask] ? "success" : "");
}

function updateProgress() {
    const count = completed.filter(Boolean).length;

    progress.textContent =
        `${count} av ${tasks.length} uppgifter avklarade`;
    if (nextLesson) nextLesson.hidden = !completed.every(Boolean);
}

function loadingFailed() {
    clearTimeout(timer);

    if (worker) {
        worker.terminate();
        worker = null;
    }

    ready = false;
    running = false;

    statusText.textContent =
        "Python kunde inte laddas. Kontrollera internetanslutningen och försök igen.";

    retryButton.hidden = false;
    updateButtons();
}

function startPython(
    message = "Laddar Python… Första gången kan det ta en stund."
) {
    clearTimeout(timer);

    if (worker) {
        worker.terminate();
        worker = null;
    }

    ready = false;
    running = false;
    retryButton.hidden = true;

    statusText.textContent = message;
    updateButtons();

    let activeWorker;

    try {
        activeWorker = new Worker("js/python-worker.js", {
            type: "module"
        });
    } catch {
        loadingFailed();
        return;
    }

    worker = activeWorker;

    // Avbryt om laddningen inte blir klar inom två minuter.
    timer = setTimeout(loadingFailed, 120000);

    activeWorker.onerror = () => {
        if (worker === activeWorker) {
            loadingFailed();
        }
    };

    activeWorker.onmessage = event => {
        // Ignorera svar från en tidigare, stoppad worker.
        if (worker !== activeWorker) {
            return;
        }

        const data = event.data;

        if (data.type === "ready") {
            clearTimeout(timer);
            ready = true;

            statusText.textContent = "Python är redo.";
            updateButtons();
            return;
        }

        if (data.type === "load-error") {
            loadingFailed();
            return;
        }

        if (data.type !== "result" || !running) {
            return;
        }

        clearTimeout(timer);
        running = false;

        statusText.textContent = "Python är redo.";
        updateButtons();

        output.textContent = data.output || "(Ingen utskrift)";

        if (data.error) {
            showFeedback(`Pythonfel: ${data.error}`, "error");
            return;
        }

        // print() lägger normalt till en radbrytning sist.
        const actual = data.output
            .replace(/\r\n/g, "\n")
            .replace(/\n$/, "");

        if (actual !== tasks[currentTask].expected) {
            showFeedback(
                "Koden kördes, men utskriften matchar inte uppgiften. Kontrollera text, mellanslag och skiljetecken.",
                "error"
            );

            return;
        }

        completed[currentTask] = true;
        updateProgress();

        const nextTask = completed.findIndex(done => !done);

        const message = nextTask === -1
            ? "Rätt! Du har klarat båda uppgifterna."
            : "Rätt! Uppgiften är klar. Fortsätt när du är redo.";

        showFeedback(message, "success");
    };
}

function stopExecution(message) {
    startPython("Körningen stoppades. Laddar Python igen…");

    output.textContent = "Körningen avbröts.";
    showFeedback(message, "error");
}

/* Byt uppgift och behåll den skrivna koden under besöket */
taskSelect.addEventListener("change", () => {
    drafts[currentTask] = codeInput.value;
    currentTask = Number(taskSelect.value);

    showTask();
});

/* Kör Pythonkoden */
runButton.addEventListener("click", () => {
    if (!ready || running) {
        return;
    }

    if (!codeInput.value.trim()) {
        showFeedback("Skriv lite Pythonkod först.", "error");
        return;
    }

    drafts[currentTask] = codeInput.value;
    running = true;

    updateButtons();
    showFeedback("");

    output.textContent = "Kör koden…";
    statusText.textContent = "Python arbetar.";

    // Uppgifterna är små: stoppa körningen efter fem sekunder.
    timer = setTimeout(() => {
        stopExecution(
            "Koden tog för lång tid. Kontrollera den och försök igen."
        );
    }, 5000);

    worker.postMessage({
        code: codeInput.value
    });
});

/* Stoppa pågående körning */
stopButton.addEventListener("click", () => {
    stopExecution("Du stoppade körningen.");
});

/* Återställ samtliga uppgifter */
resetButton.addEventListener("click", () => {
    if (running) {
        startPython();
    }

    currentTask = 0;
    completed = tasks.map(() => false);
    drafts = tasks.map(task => task.starter);

    taskSelect.value = "0";

    updateProgress();
    showTask();
});

/* Försök ladda Python igen */
retryButton.addEventListener("click", () => {
    startPython();
});

/* Fortsätt till nästa olösta uppgift */
nextButton.addEventListener("click", () => {
    if (running) {
        return;
    }

    const nextTask = completed.findIndex(done => !done);

    if (nextTask === -1) {
        return;
    }

    drafts[currentTask] = codeInput.value;
    currentTask = nextTask;
    taskSelect.value = String(currentTask);

    showTask();

    taskDescription.focus({ preventScroll: true });
    taskDescription.scrollIntoView({
        block: "start",
        behavior: "instant"
    });
});

/* Starta sidan */
showTask();
updateProgress();
startPython();