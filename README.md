# Ember Canyon GP — a sunset desert circuit racer

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/ray5367/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/ray5367/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Five cars line up on a canyon circuit carved through a sunset desert. You are car #7, the red wedge with the white ring — chase down Azure, Jade, Sol and Violet over 3 laps, brake early for the hairpins, drift through them on the handbrake, and ride the cyan boost pads on the straights while the oil slicks wait to spin you out. Rivals get faster every lap, so the field stays close to the flag; the finish line is a checkered strip across the road, and a lap only counts when you cross it.

## How to run

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. The game is plain static files under `game/` — no build step, no network request, all sound synthesized live with WebAudio.

## Controls

- **Drive:** WASD / arrow keys (mouse steers nothing — this is a keyboard racer)
- **Drift / handbrake:** Space
- **Start:** Enter or click — R restarts instantly from anywhere
- **Pause:** P · **Mute:** M

## Screenshots

The four renders in `screenshots/` are real frames of this game's own code, taken in headless Chrome from deterministic states: `?shot=start`, `?shot=play`, `?shot=race`, and `?shot=end` (each with `&seed=1`). The first by name is the cover.

Built for the [make.fun](https://make.fun/) best-racing-game bounty.
