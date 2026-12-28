# SkyPlan
Weather that helps you plan. SkyPlan answers one question for travel in Sri Lanka: **when should I leave to avoid rain?**

## Screenshots

### SkyPlan Overview
![SkyPlan full page](screenshots/full-page.png)

### Journey Planner
![Journey planner](screenshots/journey-planner.png)
### Journey Planner with information filled
![Journey planner results](screenshots/journey-planner-1.png)

### City Weather
![City weather](screenshots/city-weather.png)

### City Weather closest name matches
![City weather details](screenshots/city-weather-match.png)

## Features
Place suggestions, use my location, saved routes (kept in your browser), rain timeline, city weather.

## How the recommendation works
1. Lists departure times every 30 minutes in your window (overnight allowed, past times removed).
2. Gets a driving route and samples five points along it.
3. Reads each point's forecast for when you should reach it.
4. Scores each route point as rain chance + 10 × rain (mm per hour). A departure time takes its highest point score. Lowest wins; ties go to the earlier time. The weighting is a rule of thumb, not a safety measure.

## Travel time
Estimated from the road route unless you enter your own. Walking uses 4.8 km/h. Motorbike uses the driving time, three-wheeler 1.2 times and bus 1.5 times. These are assumptions; traffic and stops are ignored.

## Limits
- Hourly forecasts can be wrong, especially for short local showers.
- The route is for driving. Walking and bus paths may differ, and speed is assumed to be steady.
- The OSRM demo server has no uptime guarantee; a straight line is used if it fails.
- Town and city search only, up to 7 days ahead.

## Technologies and APIs
HTML, CSS and plain JavaScript. Open-Meteo provides place search and forecasts; OSRM provides routes.

## Project structure
```
index.html            page
css/style.css         styles
js/logic.js           pure time, rain and estimate logic
js/app.js             interface and API calls
tests/logic.test.js   automated tests
TEST_CASES.md         manual tests
```

## Run and test
Run `python -m http.server` and open http://localhost:8000. Tests: `node --test tests/logic.test.js`

## Credits
Weather and place data: Open-Meteo. Routing: OSRM, map data © OpenStreetMap contributors. Built with AI assistance.
