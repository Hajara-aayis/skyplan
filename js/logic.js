// Pure time and rain logic, shared by the app and the tests
const DAY = 86400000;

function departureWindow(date, earliest, latest, nowMs) {
    const start = Date.parse(`${date}T${earliest}:00+05:30`); // Sri Lanka time
    let end = Date.parse(`${date}T${latest}:00+05:30`);
    if (end === start) return { error: "Latest departure must be different from earliest departure." };
    if (end < start) end += DAY; // overnight
    if (end - start > DAY / 2) return { error: "Keep the departure window within 12 hours." };
    const times = [];
    for (let t = start; t < end; t += 1800000) times.push(t);
    times.push(end);
    const future = times.filter(t => t >= nowMs - 60000);
    return future.length ? { times: future } : { error: "That time has already passed. Choose a later time or date." };
}

// Rain values cover the hour BEFORE their timestamp, so take the first stamp after the moment
function rainAt(data, ms) {
    const i = data.hourly.time.findIndex(t => t * 1000 > ms);
    if (i === -1) return null;
    const chance = data.hourly.precipitation_probability[i];
    const mm = data.hourly.precipitation[i];
    return chance == null || mm == null ? null : { chance, mm };
}

// Score each route point on its own chance and amount, then keep the riskiest point.
// A rule of thumb (1 mm per hour weighs like 10% chance), not a safety measure.
function scoreOption(points) {
    return {
        chance: Math.max(...points.map(p => p.chance)),
        mm: Math.max(...points.map(p => p.mm)),
        score: Math.max(...points.map(p => p.chance + p.mm * 10))
    };
}

// Rough estimate in minutes from road distance and driving time; ignores traffic and stops
function estimateMinutes(mode, km, driveMinutes) {
    const minutes = mode === "walking"
        ? km / 4.8 * 60
        : driveMinutes * { motorbike: 1, "three-wheeler": 1.2, bus: 1.5 }[mode];
    return Math.max(5, Math.round(minutes));
}

function describe(code) {
    if (!Number.isInteger(code) || code < 0 || code > 99) return ["❔", "Unknown"];
    if (code === 0) return ["☀️", "Clear"];
    if (code <= 3) return ["⛅", "Cloudy"];
    if (code <= 48) return ["🌫️", "Fog"];
    if (code <= 67) return ["🌧️", "Rain"];
    if (code <= 77) return ["❄️", "Snow"];
    if (code <= 82) return ["🌦️", "Showers"];
    if (code <= 86) return ["🌨️", "Snow showers"];
    return ["⛈️", "Thunderstorm"];
}

if (typeof module !== "undefined") module.exports = { departureWindow, rainAt, scoreOption, estimateMinutes, describe, DAY };
