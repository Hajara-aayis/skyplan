const $ = id => document.getElementById(id);
const OFFSET = 5.5 * 3600000; // Sri Lanka is UTC+05:30
const MODES = {
    "walking":       { limit: 30, max: 240, tip: "Take an umbrella." },
    "motorbike":     { limit: 30, max: 720, tip: "Carry a raincoat and ride slowly on wet roads." },
    "three-wheeler": { limit: 50, max: 720, tip: "The sides are open, so protect your bags." },
    "bus":           { limit: 60, max: 720, tip: "Take an umbrella for the walk to and from the bus." }
};

const colomboDate = ms => new Date(ms + OFFSET).toISOString().slice(0, 10);
const clock = ms => new Date(ms).toLocaleString("en-GB", {
    timeZone: "Asia/Colombo", weekday: "short", hour: "2-digit", minute: "2-digit"
});

function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}

async function getJSON(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Request failed: " + response.status);
    return response.json();
}

// ---------- Choosing the right place ----------
const chosen = {}; // input id -> location picked for the current text

function choose(input, place) {
    chosen[input.id] = place;
    input.value = place.name;
    input.parentElement.querySelector(".matches")?.remove();
    input.removeAttribute("aria-invalid");
}

["origin", "destination", "city-search"].forEach(id => {
    let timer;
    $(id).addEventListener("input", () => {
        const input = $(id), text = input.value.trim();
        delete chosen[id];
        clearTimeout(timer);
        input.parentElement.querySelector(".matches")?.remove();
        if (text.length < 3) return;
        timer = setTimeout(async () => {
            try {
                const places = await findPlaces(text);
                if (input.value.trim() === text && !chosen[id]) showMatches(input, places);
            } catch { /* the submit button reports connection problems */ }
        }, 300);
    });
});

const areaOf = p => [...new Set([p.admin2, p.admin1].filter(Boolean))].join(", ");

async function findPlaces(name) {
    const data = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=8&language=en&countryCode=LK`);
    // Drop matches within about 5 km of an earlier one: the forecast is practically the same
    return (data.results || []).filter((place, i, all) => !all.slice(0, i).some(other =>
        Math.hypot(place.latitude - other.latitude, place.longitude - other.longitude) < 0.045)).slice(0, 5);
}

function showMatches(input, places, after) {
    input.parentElement.querySelector(".matches")?.remove();
    const list = el("div", undefined, "matches");
    places.forEach(place => {
        const button = el("button", `${place.name}${areaOf(place) ? " (" + areaOf(place) + ")" : ""}`);
        button.type = "button";
        button.addEventListener("click", () => { choose(input, place); after?.(); });
        list.append(button);
    });
    input.parentElement.append(list);
}

// Returns a location, or null after showing a message or a list to pick from
async function resolvePlace(id, errorId, form) {
    const input = $(id);
    if (chosen[id]) return chosen[id];
    const name = input.value.trim();
    if (!name) return fail(errorId, "Enter a town or city name.", input);

    const results = await findPlaces(name);
    if (!results.length) return fail(errorId, `"${name}" was not found in Sri Lanka. Check the spelling or try a nearby town.`, input);
    if (results.length === 1) {
        choose(input, results[0]);
        return results[0];
    }

    showMatches(input, results, () => { $(errorId).hidden = true; form.requestSubmit(); });
    return fail(errorId, `More than one place matches "${name}". Pick the one you mean.`, input);
}

function fail(errorId, message, input) {
    const box = $(errorId);
    box.textContent = message;
    box.hidden = false;
    if (input) {
        input.setAttribute("aria-invalid", "true");
        input.focus();
    }
    return null;
}

// Shared loading state and error handling for both forms
function handle(form, button, errorId, task) {
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (button.disabled) return;
        $(errorId).hidden = true;
        form.querySelectorAll("[aria-invalid]").forEach(n => n.removeAttribute("aria-invalid"));
        const label = button.textContent;
        button.disabled = true;
        button.textContent = "Checking the weather…";
        try {
            await task();
        } catch (error) {
            console.error(error);
            fail(errorId, "Could not get the weather. Check your connection and try again.");
        } finally {
            button.disabled = false;
            button.textContent = label;
        }
    });
}

// ---------- Journey planner ----------
const dateInput = $("departure-date");
function setDateLimits() {
    dateInput.min = colomboDate(Date.now());
    dateInput.max = colomboDate(Date.now() + 6 * DAY);
}
setDateLimits();
dateInput.value = dateInput.min;
$("journey-form").addEventListener("input", () => { $("journey-result").hidden = true; });

const forecast = place => getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&hourly=precipitation_probability,precipitation&timeformat=unixtime&timezone=Asia%2FColombo&forecast_days=8`);

handle($("journey-form"), $("journey-btn"), "journey-error", async () => {
    const result = $("journey-result");
    result.hidden = true;
    setDateLimits();
    const error = (message, id) => fail("journey-error", message, id && $(id));

    const date = dateInput.value;
    const earliest = $("earliest-departure").value;
    const latest = $("latest-departure").value;
    const own = $("duration").value.trim(); // optional
    const mode = MODES[$("travel-mode").value];

    if (!date || date < dateInput.min || date > dateInput.max) return error("Choose a date within the next 7 days.", "departure-date");
    if (!earliest) return error("Enter the earliest time you can leave.", "earliest-departure");
    if (!latest) return error("Enter the latest time you can leave.", "latest-departure");
    if (!mode) return error("Select your travel mode.", "travel-mode");
    if (($("duration").validity.badInput) || (own && !(Number(own) >= 5 && Number(own) <= mode.max))) return error(`Enter 5 to ${mode.max} minutes, or leave it empty.`, "duration");

    const range = departureWindow(date, earliest, latest, Date.now());
    if (range.error) return error(range.error, "latest-departure");

    const form = $("journey-form");
    const from = await resolvePlace("origin", "journey-error", form);
    if (!from) return;
    const to = await resolvePlace("destination", "journey-error", form);
    if (!to) return;
    if (from.id === to.id) return error("Start and destination are the same place.", "destination");

    const route = await getRoute(from, to);
    const modeName = $("travel-mode").value;
    const duration = own ? Number(own) : estimateMinutes(modeName, route.km, route.driveMinutes);
    if (duration > mode.max) return error(`This trip takes about ${duration} minutes this way, which is too long. Choose another travel mode.`, "travel-mode");
    const data = await Promise.all(route.points.map(forecast));
    const step = duration * 60000 / (route.points.length - 1);

    const options = range.times.map(t => {
        const points = data.map((d, i) => rainAt(d, t + i * step));
        if (points.includes(null)) return null;
        return { t, ...scoreOption(points) };
    }).filter(Boolean);
    if (!options.length) return error("No forecast is available for that time. Choose an earlier date.", "departure-date");

    const best = options.reduce((a, b) => b.score < a.score ? b : a);
    const worst = options.reduce((a, b) => b.score > a.score ? b : a);
    let reason = `Rain chance is up to ${best.chance}%.`;
    if (options.length > 1) {
        reason += best.score === worst.score
            ? " All times in your window look the same."
            : ` The riskiest time, ${clock(worst.t)}, has up to ${worst.chance}% chance and ${worst.mm} mm per hour.`;
    }

    const card = el("div", undefined, "best-card");
    card.append(el("h3", `Leave at ${clock(best.t)}`), el("p", `Arrive about ${clock(best.t + duration * 60000)}. ${reason}`),
        el("p", own ? `Using your travel time of ${duration} minutes.` : `Estimated travel time: about ${duration} minutes, without traffic or stops.`),
        el("p", best.chance >= mode.limit || best.mm >= 1 ? `Rain is possible. ${mode.tip}` : "Low rain risk for your trip."));

    const timeline = el("div", undefined, "timeline");
    options.forEach(o => {
        const slot = el("div", undefined, o === best ? "slot best" : "slot");
        const bar = el("div", undefined, "bar");
        bar.style.height = `${Math.max(o.chance, 3)}px`;
        slot.title = `${o.mm} mm per hour`;
        slot.append(el("span", `${o.chance}%`), bar, el("span", clock(o.t)));
        timeline.append(slot);
    });

    const save = el("button", "Save this route", "secondary");
    save.type = "button";
    save.addEventListener("click", () => {
        const trip = { from, to, duration: own, mode: $("travel-mode").value };
        const others = readTrips().filter(x => x.from.name !== from.name || x.to.name !== to.name);
        save.textContent = writeTrips([trip, ...others].slice(0, 5)) ? "Route saved" : "Could not save in this browser";
    });

    const note = route.road
        ? "Checks five points along a driving route, assuming steady speed. It does not follow actual bus routes or walking paths."
        : "Road route unavailable, so this checks a straight line and the travel time is a very rough guess.";
    result.replaceChildren(card, timeline, save, el("p", `${note} Forecasts can change.`, "note"));
    result.hidden = false;
});

// ---------- City weather ----------
handle($("city-weather-form"), $("search-btn"), "weather-error", async () => {
    $("current-weather").hidden = true;
    $("hourly-forecast").hidden = true;
    const place = await resolvePlace("city-search", "weather-error", $("city-weather-form"));
    if (!place) return;

    const data = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&hourly=temperature_2m,precipitation_probability,weather_code&timeformat=unixtime&timezone=Asia%2FColombo&forecast_days=3`);
    const now = data.current;
    const [icon, text] = describe(now.weather_code);

    $("weather-icon").textContent = icon;
    $("weather-icon").setAttribute("aria-label", text);
    $("temperature").textContent = `${Math.round(now.temperature_2m)}°C`;
    $("city-name").textContent = place.name;
    $("weather-description").textContent = text;
    $("feels-like").textContent = `${Math.round(now.apparent_temperature)}°C`;
    $("humidity").textContent = `${now.relative_humidity_2m}%`;
    $("wind-speed").textContent = `${Math.round(now.wind_speed_10m)} km/h`;

    const h = data.hourly;
    const first = h.time.findIndex(t => t * 1000 > Date.now());
    $("hourly-list").replaceChildren(...h.time.slice(first, first + 24).map((t, n) => {
        const i = first + n;
        const item = el("div", undefined, "hourly-item");
        // the rain chance for the hour starting at t is stored on the next stamp
        item.append(
            el("p", clock(t * 1000)),
            el("div", describe(h.weather_code[i])[0], "icon"),
            el("div", `${Math.round(h.temperature_2m[i])}°C`, "hour-temp"),
            el("div", `${h.precipitation_probability[i + 1] ?? "–"}% rain`, "rain-chance")
        );
        return item;
    }));

    $("current-weather").hidden = false;
    $("hourly-forecast").hidden = false;
});

// ---------- Road route (OSRM public demo server) ----------
async function getRoute(from, to) {
    try {
        const data = await getJSON(`https://router.project-osrm.org/route/v1/driving/${from.longitude},${from.latitude};${to.longitude},${to.latitude}?overview=full&geometries=geojson`);
        const line = data.routes[0].geometry.coordinates;
        const total = [0];
        for (let i = 1; i < line.length; i++) {
            total.push(total[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
        }
        const points = [0, .25, .5, .75, 1].map(f => {
            const [longitude, latitude] = line[total.findIndex(d => d >= f * total.at(-1))];
            return { latitude, longitude };
        });
        return { points, road: true, km: data.routes[0].distance / 1000, driveMinutes: data.routes[0].duration / 60 };
    } catch {
        const middle = { latitude: (from.latitude + to.latitude) / 2, longitude: (from.longitude + to.longitude) / 2 };
        // rough guess: roads about 1.3 times the straight line, driven at 30 km/h
        const rad = Math.PI / 180;
        const km = 1.3 * 6371 * rad * Math.hypot(to.latitude - from.latitude, (to.longitude - from.longitude) * Math.cos(middle.latitude * rad));
        return { points: [from, middle, to], road: false, km, driveMinutes: km * 2 };
    }
}

// ---------- Use my location ----------
$("locate-btn").addEventListener("click", () => {
    const failed = () => fail("journey-error", "Could not get your location. Allow location access or type a town.");
    if (!navigator.geolocation) return failed();
    navigator.geolocation.getCurrentPosition(({ coords: { latitude, longitude } }) => {
        if (latitude < 5.8 || latitude > 9.9 || longitude < 79.4 || longitude > 82) {
            return fail("journey-error", "Your location is outside Sri Lanka. Type a town instead.");
        }
        choose($("origin"), { id: "me", name: "My location", latitude, longitude });
        $("journey-error").hidden = true;
        $("journey-result").hidden = true;
    }, failed, { timeout: 10000 });
});

// ---------- Saved routes ----------
function readTrips() {
    try {
        const saved = JSON.parse(localStorage.getItem("skyplan-trips"));
        return Array.isArray(saved) ? saved.filter(t => t?.from?.name && t?.to?.name) : [];
    } catch { return []; }
}
function writeTrips(trips) {
    try { localStorage.setItem("skyplan-trips", JSON.stringify(trips)); } catch { return false; }
    showTrips();
    return true;
}
function showTrips() {
    $("saved-trips").replaceChildren(...readTrips().flatMap((trip, i) => {
        const use = el("button", `${trip.from.name} to ${trip.to.name}`);
        const remove = el("button", "✕");
        remove.setAttribute("aria-label", "Delete saved route");
        use.addEventListener("click", () => {
            choose($("origin"), trip.from);
            choose($("destination"), trip.to);
            $("duration").value = trip.duration || "";
            $("travel-mode").value = trip.mode;
            $("journey-result").hidden = true;
        });
        remove.addEventListener("click", () => writeTrips(readTrips().filter((_, n) => n !== i)));
        const chip = el("span", undefined, "chip");
        chip.append(use, remove);
        return chip;
    }));
}
showTrips();
