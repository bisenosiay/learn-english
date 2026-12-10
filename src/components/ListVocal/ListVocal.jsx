import './listVocal.css'
import { typeClass, typeLabel } from '../../utils/common'

function ListVocal({ data, language, onPick, activeId }) {
    if (!data.length) {
        return <p className="list-empty">No words in this view.</p>
    }

    return (
        <ul className="list_vocal">
            {data.map((vocal, index) => {
                const label = vocal[language] || "—"
                const forms = vocal.focusId
                    ? [vocal]
                    : (vocal.members?.length ? vocal.members : [vocal])
                const typed = forms.filter((member) => member.type)
                const short = typed.length > 1
                const active = activeId !== undefined && activeId !== null && String(vocal._id) === String(activeId)
                return (
                    <li key={vocal._id || `${label}-${index}`}>
                        <button
                            type="button"
                            className={active ? "is-active" : ""}
                            onClick={() => onPick(vocal)}
                        >
                            <span className="word">{label}</span>
                            {typed.length ? (
                                <span className="types">
                                    {typed.map((member) => (
                                        <span
                                            key={member._id}
                                            className={typeClass(member.type)}
                                            title={member.type}
                                        >
                                            {typeLabel(member.type, short)}
                                        </span>
                                    ))}
                                </span>
                            ) : null}
                        </button>
                    </li>
                )
            })}
        </ul>
    );
}

export default ListVocal;
