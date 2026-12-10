function parseCsvLine(line) {
    const cells = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === ',' && !inQuotes) {
            cells.push(current);
            current = "";
        } else {
            current += char;
        }
    }

    cells.push(current);
    return cells;
}

export function parseCSV(csvText) {
    const rows = String(csvText || "").replace(/^\uFEFF/, "").split(/\r?\n/);
    if (!rows.length || !rows[0].trim()) return [];

    const headers = parseCsvLine(rows[0]).map((header) => header.trim());
    const data = [];

    for (let i = 1; i < rows.length; i++) {
        if (!rows[i] || !rows[i].trim()) continue;
        const rowData = parseCsvLine(rows[i]);
        const rowObject = {};
        for (let j = 0; j < headers.length; j++) {
            const cell = rowData[j];
            rowObject[headers[j]] = cell == null ? "" : String(cell).trim();
        }
        data.push(rowObject);
    }

    return data;
}

const FIELD_ALIASES = {
    _id: "_id",
    id: "_id",
    english: "en",
    en: "en",
    vietnamese: "vi",
    vi: "vi",
    type: "type",
    group: "group",
};

const KNOWN_TYPES = new Set([
    "noun",
    "verb",
    "adjective",
    "adverb",
    "preposition",
    "verb-phrase",
]);

export function toVocabulary(rows) {
    return (rows || []).map((row, index) => {
        const word = { _id: "", en: "", vi: "", type: "", group: "" };
        Object.entries(row || {}).forEach(([key, value]) => {
            const field = FIELD_ALIASES[String(key).trim().toLowerCase()];
            if (field) word[field] = value == null ? "" : String(value).trim();
        });
        if (word._id === "") word._id = index;
        return word;
    }).filter((word) => word.en || word.vi);
}

export function groupWords(rows) {
    const order = [];
    const buckets = new Map();

    (rows || []).forEach((row) => {
        const name = String(row.group || "").trim();
        const key = name ? name.toLowerCase() : `__row_${row._id}`;
        if (!buckets.has(key)) {
            buckets.set(key, []);
            order.push(key);
        }
        buckets.get(key).push(row);
    });

    return order.map((key) => {
        const members = buckets.get(key);
        const lead = members[0];
        return {
            _id: lead._id,
            group: String(lead.group || "").trim(),
            en: lead.en,
            vi: lead.vi,
            type: lead.type,
            members,
        };
    });
}

const TYPE_ALIASES = {
    adj: "adjective",
    adv: "adverb",
    n: "noun",
    v: "verb",
    prep: "preposition",
    vp: "verb-phrase",
};

const TYPE_SHORT = {
    noun: "n",
    verb: "v",
    adjective: "adj",
    adverb: "adv",
    preposition: "prep",
    "verb-phrase": "vp",
};

export function normalizeType(type) {
    const raw = String(type || "").trim().toLowerCase().replace(/[\s_]+/g, "-");
    return TYPE_ALIASES[raw] || raw;
}

export function typeClass(type) {
    const key = normalizeType(type);
    return KNOWN_TYPES.has(key) ? `tag tag-${key}` : "tag";
}

export function typeLabel(type, short = false) {
    const key = normalizeType(type);
    if (!key) return "";
    if (short && TYPE_SHORT[key]) return TYPE_SHORT[key];
    return String(type || "").trim();
}
