// Pure time and rain logic, shared by the app and the tests
const DAY = 86400000;

function departureWindow(date, earliest, latest, nowMs) {
    const start = Date.parse(`${date}T${earliest}:00+05:30`); // Sri Lanka time
    let end = Date.parse(`${date}T${latest}:00+05:30`);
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

if (typeof module !== "undefined") module.exports = { departureWindow, rainAt, DAY };
