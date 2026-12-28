const test = require("node:test");
const assert = require("node:assert");
const { departureWindow, rainAt, scoreOption, estimateMinutes, describe } = require("../js/logic.js");
const at = s => Date.parse(s + "+05:30");

test("overnight window crosses midnight", () => {
    const { times } = departureWindow("2027-01-05", "23:00", "01:00", 0);
    assert.strictEqual(times.length, 5);
    assert.strictEqual(times.at(-1), at("2027-01-06T01:00:00"));
});
test("past times are removed", () => {
    const { times } = departureWindow("2027-01-05", "08:00", "10:00", at("2027-01-05T09:00:00"));
    assert.strictEqual(times[0], at("2027-01-05T09:00:00"));
});
test("a fully past window is rejected", () => {
    assert.ok(departureWindow("2027-01-05", "08:00", "09:00", at("2027-01-05T17:00:00")).error);
});
test("a window over 12 hours is rejected", () => {
    assert.ok(departureWindow("2027-01-05", "08:00", "07:00", 0).error);
});
test("on-the-hour departure reads the following hour", () => {
    const time = ["07", "08", "09"].map(h => at(`2027-01-05T${h}:00:00`) / 1000);
    const data = { hourly: { time, precipitation_probability: [10, 20, 90], precipitation: [0, 0, 3] } };
    assert.deepStrictEqual(rainAt(data, at("2027-01-05T08:00:00")), { chance: 90, mm: 3 });
    assert.strictEqual(rainAt(data, at("2027-01-05T09:00:00")), null);
});
test("same start and end is rejected", () => {
    assert.ok(departureWindow("2027-01-05", "08:00", "08:00", 0).error);
});
test("exactly 12 hours is accepted", () => {
    assert.ok(departureWindow("2027-01-05", "08:00", "20:00", 0).times);
});
test("score does not mix different points", () => {
    assert.strictEqual(scoreOption([{ chance: 90, mm: 0 }, { chance: 10, mm: 5 }]).score, 90);
});
test("missing rain data is excluded", () => {
    const data = { hourly: { time: [100], precipitation_probability: [null], precipitation: [0] } };
    assert.strictEqual(rainAt(data, 0), null);
});
test("travel time estimates", () => {
    assert.strictEqual(estimateMinutes("walking", 4.8, 10), 60);
    assert.strictEqual(estimateMinutes("bus", 20, 40), 60);
});
test("weather codes", () => {
    assert.strictEqual(describe(85)[1], "Snow showers");
    assert.strictEqual(describe(120)[1], "Unknown");
});
