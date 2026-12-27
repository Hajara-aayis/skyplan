# SkyPlan
Weather that helps you plan. SkyPlan answers one question for travel in Sri Lanka: when should I leave to avoid rain?
Live demo: https://skyplan-six.vercel.app/

## Features
Place suggestions, use my location, saved trips (kept in your browser), rain timeline, city weather.


## How the recommendation works
1. Lists departure times every 30 minutes in your window (overnight allowed, past times removed).
2. Gets a driving route and samples five points along it.
3. Reads each point's forecast for when you should reach it.
4. Scores each time: highest rain chance + 10 × highest rain (mm per hour). Lowest score wins; ties go to the earlier time.

## Limits
- Hourly forecasts can be wrong, especially for short local showers.
- The route is for driving. Walking and bus paths may differ, and you enter the duration yourself.
- The OSRM demo server has no uptime guarantee; a straight line is used if it fails.
- Town and city search only, up to 7 days ahead.

## Credits
Weather and place data: Open-Meteo. Routing: OSRM, map data © OpenStreetMap contributors. Built with AI assistance.
