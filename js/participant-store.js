(() => {
    "use strict";

    const storageKey = "pylearn.participants.v1";

    function read() {
        const raw = localStorage.getItem(storageKey);

        if (raw === null) {
            return {
                version: 1,
                currentId: null,
                participants: []
            };
        }

        let data;

        try {
            data = JSON.parse(raw);
        } catch {
            throw new Error(
                "Sparade uppgifter kunde inte läsas. Inga uppgifter har skrivits över."
            );
        }

        const valid =
            data !== null &&
            typeof data === "object" &&
            data.version === 1 &&
            Array.isArray(data.participants) &&
            data.participants.every(participant =>
                participant &&
                typeof participant.id === "string" &&
                ["text", "interactive"].includes(participant.method) &&
                participant.demo === true
            );

        if (!valid) {
            throw new Error(
                "Okänt lagringsformat. Inga uppgifter har skrivits över."
            );
        }

        const ids = data.participants.map(participant => participant.id);
        const uniqueIds = new Set(ids);

        if (
            uniqueIds.size !== ids.length ||
            (
                data.currentId !== null &&
                !ids.includes(data.currentId)
            )
        ) {
            throw new Error(
                "Deltagaruppgifterna innehåller ett fel. Inga uppgifter har skrivits över."
            );
        }

        return data;
    }

    function startDemo(method) {
        if (!["text", "interactive"].includes(method)) {
            throw new Error("Välj en giltig lärmetod.");
        }

        const data = read();

        const participant = {
            id: crypto.randomUUID(),
            demo: true,
            method,
            startedAt: new Date().toISOString(),
            status: "in_progress",

            tests: {
                pre: null,
                post: null
            },

            surveys: {
                pre: null,
                post: null
            },

            lessons: {
                print: false,
                variables: false,
                calculations: false
            }
        };

        data.participants.push(participant);
        data.currentId = participant.id;

        // Visa framgång först när uppgifterna faktiskt har sparats.
        localStorage.setItem(storageKey, JSON.stringify(data));

        return participant;
    }

    function getCurrent() {
        const data = read();

        return data.participants.find(
            participant => participant.id === data.currentId
        ) || null;
    }

    function getAll() {
        return read().participants;
    }

    window.PyLearnStore = Object.freeze({
        startDemo,
        getCurrent,
        getAll
    });
})();