const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parseRange } = require("../src/modules/audio/range");

test("accepts no range, bounded, open and suffix ranges", () => {
    assert.equal(parseRange(undefined, 100), null);
    assert.deepEqual(parseRange("bytes=10-19", 100), { start: 10, end: 19 });
    assert.deepEqual(parseRange("bytes=90-", 100), { start: 90, end: 99 });
    assert.deepEqual(parseRange("bytes=-10", 100), { start: 90, end: 99 });
    assert.deepEqual(parseRange("bytes=0-999", 100), { start: 0, end: 99 });
});

test("rejects malformed, multiple or unsatisfiable ranges", () => {
    for (const header of ["bytes=", "bytes=100-", "bytes=10-9", "bytes=-0", "bytes=0-1,3-4", "items=0-1", "bytes=1.5-2"]) {
        assert.deepEqual(parseRange(header, 100), { invalid: true });
    }
});
