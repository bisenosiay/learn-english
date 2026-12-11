export function cambridgeHref(word) {
    const text = String(word || "").trim();
    if (!text) return "";
    return `https://dictionary.cambridge.org/vi/dictionary/english/${encodeURIComponent(text)}`;
}

export function normalizeAnswer(value) {
    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
}

export function answersMatch(input, expected) {
    return normalizeAnswer(input) === normalizeAnswer(expected);
}

/** Build OTP slots. First letter of each word is locked/prefilled. */
export function buildSpellSlots(english) {
    const text = String(english || "");
    const slots = [];
    const initialLetters = [];
    let letterIndex = 0;
    let inputIndex = 0;

    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (/\s/.test(ch)) {
            slots.push({ kind: "space", value: " ", expected: " " });
            letterIndex = 0;
            continue;
        }
        if (/[a-zA-Z]/.test(ch)) {
            const locked = letterIndex === 0;
            const expected = ch.toLowerCase();
            slots.push({
                kind: "input",
                expected,
                inputIndex,
                locked,
            });
            initialLetters[inputIndex] = locked ? expected : "";
            inputIndex += 1;
            letterIndex += 1;
            continue;
        }
        slots.push({ kind: "mark", value: ch, expected: ch });
        letterIndex = 0;
    }

    return { slots, initialLetters, inputCount: inputIndex };
}

export function composeAnswer(slots, letters) {
    return slots
        .map((slot) => {
            if (slot.kind === "input") return letters[slot.inputIndex] || "";
            return slot.value;
        })
        .join("");
}

export function letterCount(english) {
    return String(english || "").replace(/[^a-zA-Z]/g, "").length;
}

export function firstEditableIndex(slots) {
    const slot = slots.find((item) => item.kind === "input" && !item.locked);
    return slot ? slot.inputIndex : -1;
}

export function nextEditableIndex(slots, fromIndex, direction = 1) {
    const inputs = slots.filter((item) => item.kind === "input");
    let index = fromIndex + direction;
    while (index >= 0 && index < inputs.length) {
        if (!inputs[index].locked) return index;
        index += direction;
    }
    return -1;
}
