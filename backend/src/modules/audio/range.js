const INVALID_RANGE = { invalid: true };

const parseRange = (header, size) => {
    if (header === undefined) return null;
    if (!Number.isSafeInteger(size) || size <= 0) return INVALID_RANGE;

    const match = /^bytes=(\d*)-(\d*)$/.exec(header);
    if (!match || (!match[1] && !match[2])) return INVALID_RANGE;

    const first = match[1] ? Number(match[1]) : null;
    const last = match[2] ? Number(match[2]) : null;
    if ((first !== null && !Number.isSafeInteger(first)) || (last !== null && !Number.isSafeInteger(last))) {
        return INVALID_RANGE;
    }
    if (first === null) {
        if (last === 0) return INVALID_RANGE;
        return { start: Math.max(0, size - last), end: size - 1 };
    }
    if (first >= size || (last !== null && last < first)) return INVALID_RANGE;
    return { start: first, end: last === null ? size - 1 : Math.min(last, size - 1) };
};

module.exports = { parseRange };
