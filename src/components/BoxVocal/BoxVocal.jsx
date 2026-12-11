import { useEffect, useRef } from 'react';
import './boxVocal.css'
import { typeClass, typeLabel } from '../../utils/common'


function BoxVocal({
    __vocal,
    __setVocal,
    __setDataList,
    __language,
    __meaning,
    __setMeaning,
    __onRoll,
    __canRoll = true,
    __rollLabel = "Roll a word",
}) {
    const vocalRef = useRef(__vocal)
    const setVocalRef = useRef(__setVocal)
    const setDataListRef = useRef(__setDataList)
    const setMeaningRef = useRef(__setMeaning)
    vocalRef.current = __vocal
    setVocalRef.current = __setVocal
    setDataListRef.current = __setDataList
    setMeaningRef.current = __setMeaning

    const handleRemove = () => {
        const current = vocalRef.current
        if (!current) return
        let removed = []
        try {
            const saved = JSON.parse(localStorage.getItem("old"))
            if (Array.isArray(saved)) removed = saved
        } catch (error) {
            removed = []
        }
        const group = current.members?.length ? current.members : [current]
        const members = current.focusId
            ? group.filter((word) => String(word._id) === String(current.focusId))
            : group
        const ids = new Set((members.length ? members : group).map((word) => String(word._id)))
        const removedWords = members.length ? members : group
        localStorage.setItem("old", JSON.stringify(removed.concat(removedWords)))
        setDataListRef.current((old) => old.filter((word) => !ids.has(String(word._id))))
        setVocalRef.current(null)
    }

    useEffect(() => {
        const keyDownHandler = event => {
            const tag = event.target.tagName
            if (tag === 'INPUT' || tag === 'TEXTAREA' || event.target.isContentEditable) return

            if (event.key === 'r' || event.key === 'R') {
                event.preventDefault();
                handleRemove()
            } else if (event.key === 't' || event.key === 'T') {
                event.preventDefault();
                setMeaningRef.current(pre => !pre)
            }
        };
        document.addEventListener('keydown', keyDownHandler);

        return () => {
            document.removeEventListener('keydown', keyDownHandler);
        };
    }, []);

    const members = __vocal.members?.length ? __vocal.members : [__vocal]
    const englishDetail = __language === "en"
    const forms = englishDetail || !__vocal.focusId
        ? members
        : members.filter((member) => String(member._id) === String(__vocal.focusId))
    const shown = forms.length ? forms : members
    const answer = __vocal[__language === "vi" ? "en" : "vi"]
    const prompt = __language === "vi" ? "Say it in English" : "What does this mean?"
    const typed = shown.filter((member) => member.type)
    const shortTypes = typed.length > 1
    const translateLabel = __meaning ? "Hide" : (englishDetail ? "Translate" : "Reveal")

    const cambridgeHref = (word) => {
        const text = String(word || "").trim()
        if (!text) return ""
        return `https://dictionary.cambridge.org/vi/dictionary/english/${encodeURIComponent(text)}`
    }

    const renderForm = (member) => {
        const href = cambridgeHref(member.en)
        const focused = __vocal.focusId && String(member._id) === String(__vocal.focusId)
        return (
            <li key={member._id} className={focused ? "is-focus" : ""}>
                <div className="form-line">
                    {member.type ? (
                        <span className={typeClass(member.type)} title={member.type}>
                            {typeLabel(member.type, shown.length > 1)}
                        </span>
                    ) : null}
                    <span className="form-en">{member.en || "—"}</span>
                    {href ? (
                        <a className="dictionary-link" target="_blank" rel="noreferrer" href={href}>
                            Cambridge
                        </a>
                    ) : null}
                </div>
                {__meaning ? <p className="form-vi">{member.vi || "No translation in this row."}</p> : null}
            </li>
        )
    }

    return (
        <div className="box_vocal">
            <p className="box_kicker">{prompt}</p>
            <div className="prompt-row">
                <h2>{__vocal[__language]}</h2>
                {typed.length ? (
                    <span className="types">
                        {typed.map((member) => (
                            <span
                                key={member._id}
                                className={typeClass(member.type)}
                                title={member.type}
                            >
                                {typeLabel(member.type, shortTypes)}
                            </span>
                        ))}
                    </span>
                ) : (
                    <span className="tag tag-empty">No type</span>
                )}
            </div>
            {englishDetail ? (
                <>
                    <ul className="group-forms">
                        {shown.map(renderForm)}
                    </ul>
                    {!__meaning && (
                        <p className="hint alone">Translate to see the Vietnamese for each type.</p>
                    )}
                </>
            ) : (
                <div className={__meaning ? "meaning is-open" : "meaning"}>
                    {__meaning ? (
                        shown.length > 1 ? (
                            <ul className="group-forms">
                                {shown.map(renderForm)}
                            </ul>
                        ) : (
                            <div className="single-answer">
                                <p>{answer || "No translation in this row."}</p>
                                {cambridgeHref(shown[0]?.en) ? (
                                    <a
                                        className="dictionary-link"
                                        target="_blank"
                                        rel="noreferrer"
                                        href={cambridgeHref(shown[0].en)}
                                    >
                                        Cambridge
                                    </a>
                                ) : null}
                            </div>
                        )
                    ) : (
                        <p className="hint">
                            {shown.length > 1
                                ? `Think first. This group has ${shown.length} forms.`
                                : "Think first, then reveal the answer."}
                        </p>
                    )}
                </div>
            )}
            <div className="box_actions">
                <button
                    type="button"
                    className="roll_layout_btn mobile-roll"
                    onClick={__onRoll}
                    disabled={!__canRoll}
                >
                    {__rollLabel}
                    <kbd>Space</kbd>
                </button>
                <button type="button" className="primary" onClick={() => __setMeaning(pre => !pre)}>
                    {translateLabel} <kbd>T</kbd>
                </button>
                <button type="button" className="desktop-next" onClick={__onRoll} disabled={!__canRoll}>
                    Next <kbd>Space</kbd>
                </button>
                <button type="button" className="danger" onClick={handleRemove}>
                    Remove <kbd>R</kbd>
                </button>
            </div>
        </div>
    );
}

export default BoxVocal;
