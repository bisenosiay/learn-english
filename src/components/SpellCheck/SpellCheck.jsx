import { useEffect, useMemo, useRef, useState } from "react";
import "./spellCheck.css";
import { typeClass, typeLabel } from "../../utils/common";
import {
    answersMatch,
    buildSpellSlots,
    cambridgeHref,
    composeAnswer,
    firstEditableIndex,
    letterCount,
    nextEditableIndex,
} from "../../utils/spell";

function pickWord(list, lastId) {
    if (!list.length) return null;
    let pool = list;
    if (list.length > 1 && lastId !== null) {
        const withoutLast = list.filter((word) => String(word._id) !== String(lastId));
        if (withoutLast.length) pool = withoutLast;
    }
    return pool[Math.floor(Math.random() * pool.length)];
}

function SpellCheck({ open, onClose, words }) {
    const [current, setCurrent] = useState(null);
    const [letters, setLetters] = useState([]);
    const [checked, setChecked] = useState(false);
    const lastIdRef = useRef(null);
    const inputRefs = useRef([]);

    const pool = useMemo(
        () => (words || []).filter((word) => word.en && word.vi),
        [words]
    );

    const layout = useMemo(
        () => (current ? buildSpellSlots(current.en) : { slots: [], initialLetters: [], inputCount: 0 }),
        [current]
    );

    const lockedSet = useMemo(() => {
        const set = new Set();
        layout.slots.forEach((slot) => {
            if (slot.kind === "input" && slot.locked) set.add(slot.inputIndex);
        });
        return set;
    }, [layout.slots]);

    const startRound = (list = pool) => {
        const next = pickWord(list, lastIdRef.current);
        if (!next) {
            setCurrent(null);
            setLetters([]);
            return;
        }
        lastIdRef.current = next._id;
        const nextLayout = buildSpellSlots(next.en);
        setCurrent(next);
        setLetters([...nextLayout.initialLetters]);
        setChecked(false);
    };

    useEffect(() => {
        if (!open) return;
        startRound(pool);
        const onKey = (event) => {
            if (event.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = previous;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    useEffect(() => {
        if (!open || !current || !layout.inputCount) return;
        const start = firstEditableIndex(layout.slots);
        if (start < 0) return;
        const timer = window.setTimeout(() => focusAt(start), 40);
        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, current, layout.inputCount]);

    if (!open) return null;

    const answer = composeAnswer(layout.slots, letters);
    const count = current ? letterCount(current.en) : 0;
    const correct = current ? answersMatch(answer, current.en) : false;
    const showRight = checked && correct;
    const href = current ? cambridgeHref(current.en) : "";

    const focusAt = (index) => {
        if (index < 0 || lockedSet.has(index)) return;
        const node = inputRefs.current[index];
        if (!node) return;
        node.focus();
        node.select();
    };

    const updateLetter = (index, value) => {
        if (lockedSet.has(index)) return;
        setLetters((prev) => {
            const next = [...prev];
            next[index] = value;
            return next;
        });
        if (checked) setChecked(false);
    };

    const handleChange = (index, event) => {
        if (lockedSet.has(index)) return;
        const raw = event.target.value;
        const chars = raw.toLowerCase().replace(/[^a-z]/g, "");
        if (!chars) {
            updateLetter(index, "");
            return;
        }

        if (chars.length === 1) {
            updateLetter(index, chars);
            const next = nextEditableIndex(layout.slots, index, 1);
            if (next >= 0) focusAt(next);
            return;
        }

        setLetters((prev) => {
            const next = [...prev];
            let cursor = index;
            for (let i = 0; i < chars.length && cursor < next.length; i++) {
                while (cursor < next.length && lockedSet.has(cursor)) cursor += 1;
                if (cursor >= next.length) break;
                next[cursor] = chars[i];
                cursor += 1;
            }
            return next;
        });
        if (checked) setChecked(false);
        const jump = nextEditableIndex(layout.slots, Math.min(index + chars.length - 1, layout.inputCount - 1), 1);
        focusAt(jump >= 0 ? jump : index);
    };

    const handleKeyDown = (index, event) => {
        if (event.key === "Backspace") {
            if (letters[index] && !lockedSet.has(index)) {
                updateLetter(index, "");
                return;
            }
            const prev = nextEditableIndex(layout.slots, index, -1);
            if (prev >= 0) {
                event.preventDefault();
                updateLetter(prev, "");
                focusAt(prev);
            }
            return;
        }
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            focusAt(nextEditableIndex(layout.slots, index, -1));
            return;
        }
        if (event.key === "ArrowRight") {
            event.preventDefault();
            focusAt(nextEditableIndex(layout.slots, index, 1));
            return;
        }
        if (event.key === "Enter") {
            event.preventDefault();
            setChecked(true);
        }
    };

    return (
        <div className="spell-overlay" onClick={onClose} role="presentation">
            <div
                className="spell-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="spell-title"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="spell-head">
                    <div>
                        <p className="spell-kicker">Practice</p>
                    </div>
                    <button type="button" className="spell-close" onClick={onClose} aria-label="Close">
                        ×
                    </button>
                </div>

                {!current ? (
                    <p className="spell-empty">Load vocabulary with English and Vietnamese to practice spelling.</p>
                ) : (
                    <>
                        <div className="spell-prompt">
                            <p className="spell-vi">{current.vi}</p>
                            {current.type ? (
                                <span className={typeClass(current.type)} title={current.type}>
                                    {typeLabel(current.type)}
                                </span>
                            ) : null}
                            <span className="spell-length">{count} letters</span>
                        </div>

                        <div
                            className={showRight ? "spell-otp is-right" : "spell-otp"}
                            role="group"
                            aria-label="Spell the English word"
                        >
                            {layout.slots.map((slot, index) => {
                                if (slot.kind === "space") {
                                    return <span key={`space-${index}`} className="spell-gap" />;
                                }
                                if (slot.kind === "mark") {
                                    return (
                                        <span key={`mark-${index}`} className="spell-mark">
                                            {slot.value}
                                        </span>
                                    );
                                }
                                const typed = (letters[slot.inputIndex] || "").toLowerCase();
                                const letterWrong = checked && !slot.locked && typed !== slot.expected;
                                const cellClass = [
                                    "spell-otp-cell",
                                    slot.locked ? "is-locked" : "",
                                    letterWrong ? "is-wrong" : "",
                                ].filter(Boolean).join(" ");
                                return (
                                    <input
                                        key={`input-${slot.inputIndex}`}
                                        ref={(node) => {
                                            inputRefs.current[slot.inputIndex] = node;
                                        }}
                                        className={cellClass}
                                        value={letters[slot.inputIndex] || ""}
                                        maxLength={1}
                                        inputMode="text"
                                        autoComplete="off"
                                        autoCorrect="off"
                                        autoCapitalize="off"
                                        spellCheck={false}
                                        disabled={slot.locked}
                                        readOnly={slot.locked}
                                        aria-label={`Letter ${slot.inputIndex + 1} of ${layout.inputCount}`}
                                        onChange={(event) => handleChange(slot.inputIndex, event)}
                                        onKeyDown={(event) => handleKeyDown(slot.inputIndex, event)}
                                        onFocus={(event) => {
                                            if (slot.locked) {
                                                const next = firstEditableIndex(layout.slots);
                                                if (next >= 0) focusAt(next);
                                                return;
                                            }
                                            event.target.select();
                                        }}
                                    />
                                );
                            })}
                        </div>

                        {checked ? (
                            <p className={showRight ? "spell-result is-right" : "spell-result is-wrong"}>
                                {showRight ? "Correct." : `Answer: ${current.en}`}
                            </p>
                        ) : (
                            <p className="spell-result is-muted">Type one letter in each box.</p>
                        )}

                        <div className="spell-actions">
                            <button type="button" className="primary" onClick={() => setChecked(true)}>
                                Show result
                            </button>
                            {href ? (
                                <a
                                    className="dictionary-link"
                                    target="_blank"
                                    rel="noreferrer"
                                    href={href}
                                >
                                    Cambridge
                                </a>
                            ) : null}
                            <button type="button" className="ghost" onClick={() => startRound()}>
                                Next word
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default SpellCheck;
