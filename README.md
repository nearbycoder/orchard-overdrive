# Orchard Overdrive

**Drive the last orchard train across a salt flat.** A wall of dust is eating up the track. Brake for the bends, snatch rain out of the sky and give every tree a ticket home.

[Play free](https://nearbycoder.github.io/orchard-overdrive/play/) · [Visit the timetable and seed catalogue](https://nearbycoder.github.io/orchard-overdrive/) · [Watch the 50-second trailer](https://nearbycoder.github.io/orchard-overdrive/media/trailer-720.mp4) · [Captions](docs/media/trailer.vtt)

[![Orchard Overdrive. A red streamliner and a long glass orchard racing a dust front.](docs/media/cover.webp)](https://nearbycoder.github.io/orchard-overdrive/)

## The first crossing

Tap Power to open the throttle. The blue hose lights up as you approach a rain balloon. Tap to pull it down, then tap again between balloons to water the next car. Holding the hose also works. Get within ten metres for a perfect catch. Fruit and close shaves fill the boost gauge.

**Try Seven Drops.** Throw the first switch to the upper line and catch all seven balloons on the way to Needle Wells. Your first brass ticket pays six extra fruit, enough for Long Throw. Couple the new pear car to the engine to make dew every six seconds. Fit Clockwork Drip for automatic watering.

Eight short crossings cover 12.38 km, out and back. Work up to a five-car orchard, take on eight brass tickets and restore eight gardens. The ten regular upgrades carry over into replays and Seed Express. After the story, enter any seed from 1 to 9999 or punch the four special service tickets for four more fittings. Their effects depend on where you put the cars.

![Throwing a switch on the way to Needle Wells.](docs/media/needle-wells.webp)

## After the last delivery

Try [Seed Express 1706](https://nearbycoder.github.io/orchard-overdrive/play/?seed=1706) under a full moon. After the story, sharing a seed number is enough to race the same course. The blue diamond follows your best run on the progress bar. A negative split means you’re ahead. See how much time you can save by moving the Apricot flywheel or by carrying a boost through the next gate.

![Catching a balloon over a gap on the moonlit express.](docs/media/moonrise.webp)

## Controls

| Action | Keyboard | Standard gamepad | Mouse or touch |
| --- | --- | --- | --- |
| Start or confirm | Enter | A or Start at the title | Play or the menu item |
| Toggle power and coast | W or ↑ | RT | Power |
| Hold brake | S or ↓ | LT | Brake |
| Catch, water or plant | Space | A | Blue drop or playfield |
| Throw the switch | X | X | Switch |
| Overdrive at full pressure | Shift | Y | Boost |
| Pause or resume | Esc or P | Start | Pause or Resume |
| Mute | M | Sound setting | Speaker or Settings |
| Move, select, back | Arrows, Enter, Esc | D-pad, A, B | Tap the menu item |
| Step through controls | Tab, Shift + Tab | RB, LB | Point or tap |
| Scroll | Page Up or Page Down | Right stick | Wheel or swipe |

The front of the train locks the switch. Bends, crosswinds and gates have a maximum speed. Jumps have a minimum. A clean pass within 9 km/h of the limit earns extra pressure and fruit. Brake to leave overdrive when a planting board calls for a slower speed. Press the hose inside the green ring. Missing a plot gives you another approach.

The game pauses when the window loses focus. Choose Sunday for a gentler front with speed and rain assistance, Regular for the standard run or Redline for a quicker chase. Separate speed, rain and planting aids, reduced motion, an economy rendering mode, captions and volume controls are in Settings. All routes and rewards work with the aids.

## Running locally

The game, site and film are ready to serve from [docs](docs/). A current browser needs WebAssembly and Canvas 2D. No sign-in, keys, package installation or network service is needed by the running game.

```sh
python3 -m http.server 41873 --bind 127.0.0.1 -d docs
```

Open [the station](http://127.0.0.1:41873/) or [the cab](http://127.0.0.1:41873/play/). Serve over HTTP so modules and Wasm can load. On GitHub Pages the publishing source is `main` and `/docs`. All game and site resource paths are relative.

Saves use this browser’s local storage under `nearbycoder.orchard-overdrive.v4`. The game saves in motion, on pause, after transactions and at stops. A second checkpoint can recover damaged progress. Blocked storage leaves the session playable in memory. The catalogue keeps its ticket punch in a separate game-specific key.

## Building and testing

The [Blood](https://blood-lang.org/) package in [simulation](simulation/) owns the fixed-step motion, wind, track, collisions, pressure, irrigation, economy, progression, achievements and save validation. The [browser host](docs/play/) draws the world, reads input, plays recordings, runs menus and persists the engine image. The shipped [Wasm](docs/play/game.wasm) has no imports.

Use the [Blood 0.0.24 release](https://github.com/anomalyco/blood/releases/tag/v0.0.24), Clang and LLD with WebAssembly support, Bash, Python 3.10+ and Node.js 22+. Put the desired toolchain on PATH. From the repository root run

```sh
bash tools/build.sh
node tests/journey.mjs
node tests/pace.mjs
```

The build checks, tests and lints the package, compiles the release library and regenerates the field layout. To exercise the browser paths with a local Chromium installation managed by Playwright, use a Python virtual environment.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install playwright
python -m playwright install chromium
python tests/site.py --full
python tests/controls.py
python tests/sound.py
python tests/browser.py --postgame
```

The browser tests serve the project under its Pages prefix on an ephemeral loopback port. The full campaign and postgame test takes several minutes at normal speed. See the [QA record](notes/QA.md) for measured runs and [production notes](notes/PRODUCTION.md) for the compiler, visuals, sound, film workflow and credits.

## Licenses

[MIT](LICENSE) covers the code, tests, tools and documentation. Original art, illustrations, recordings, music and game footage are offered under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) to the extent rights apply. Credit **Orchard Overdrive by nearbycoder**, link to [this repository](https://github.com/nearbycoder/orchard-overdrive) and the license, and indicate changes.

The [cover](art/cover-source.png) was created with OpenAI ImageGen. The [art direction](art/cover-prompt.md) and [OpenAI Sound production cues](art/sound.json) document the generated media. Third-party fonts and Blood components retain their own [notices and licenses](notes/licenses/).

[Buy nearbycoder a coffee](https://buymeacoffee.com/nearbycoder)
