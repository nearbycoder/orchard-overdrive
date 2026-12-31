# Release checks

## A timed trip

[The Chromium driver](../tests/browser.py) started on the title screen in an empty profile, on Regular with every aid off. It used keyboard presses, button clicks and the visible cab indications. It read the save at stops to check the results. There was no injected progress, special build, route lookup or change to the browser clock.

The recorded trip from Enter to the ending took **7 minutes 27.14 seconds** including the stops, car swaps, purchases and spring sequence. The train spent **19,937 ticks** in motion, or **5 minutes 32.28 seconds** at 60 Hz. This is an automated driver that knows how to read the signals. A first visit can take longer, particularly when learning how to plant. An earlier run with two extra approaches during the seventh crossing took 7 minutes 44.51 seconds.

| Crossing | Direction | Driving seconds | Rain | Hits | Gardens planted | Fruit paid |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Needle Wells | Out | 31.42 | 7 | 1 | 0 | 25 |
| Bellwater | Out | 40.62 | 8 | 0 | 0 | 52 |
| Sunspoke | Out | 44.17 | 8 | 0 | 0 | 50 |
| Crown Nursery | Out | 54.28 | 9 | 1 | 0 | 47 |
| Sunspoke | Home | 51.97 | 8 | 1 | 1 | 59 |
| Bellwater | Home | 42.73 | 6 | 0 | 2 | 59 |
| Needle Wells | Home | 38.23 | 5 | 0 | 2 | 52 |
| Chalk Bend | Home | 28.87 | 3 | 0 | 3 | 44 |

The first upper line brought in seven balloons and the Seven Drops ticket. Of the 25 fruit paid, the driver spent six on Long Throw and 16 on Clockwork Drip. All five cars, nine regular purchases, five brass tickets and eight gardens were earned on that first trip. The driver used overdrive 26 times, made seven close shaves and caught 54 balloons.

The same profile continued without a break. The driver typed 1706 on the seed screen, finished a night express, bought the remaining standard upgrade, completed all four special services, paid for each fitting, changed the car order and verified all 14 purchases and ticket punches after a reload.

| Service | Seed | Driving seconds | Evidence |
| --- | ---: | ---: | --- |
| Seed Express | 1706 | 55.22 | First time saved |
| Blue Ribbon | 4815 | 55.50 | Eight balloons caught |
| Soft Cargo | 1604 | 60.98 | No boost or collision |
| Dust Devil | 7139 | 53.63 | Outran the faster front |
| Sun Medal | 9229 | 54.80 | No collision, under 63 seconds |

These five optional runs added 4 minutes 40.13 seconds of driving. The full 13 crossings covered 23.48 km. The table rounds individual times to the nearest hundredth. The cab displays completed hundredths.

A second run with the pace marker enabled reached the story ending in 7 minutes 26.68 seconds. In a separate [repeat test](../tests/repeat.py) the driver raced seed 2718, took 3,599 ticks on the first run and finished in 3,309 on the second. The second train resumed after a page reload and beat the first by 4.83 seconds. No score, input history or position was sent to a server.

## Simulation and build

- The original Blood 0.0.24 build produced a 23,982-byte module with SHA-256 `d625483c28e22452dc0e3d966867a67369e7ffd4debf95d8b943b1fbf17fa1f9`.
- With Blood 0.0.28, all nine native tests passed and the linter reported no findings. A clean, separate compiler cache reproduced the field layout and the 25,428-byte [game.wasm](../docs/play/game.wasm) byte for byte. It has no imports and its SHA-256 is `385d3115a480082a1c762db59a13f889ef8f8e8385e0214a5785907a2f63d16a`. The build versions and flags are in [production notes](PRODUCTION.md).
- [The Wasm test](../tests/journey.mjs) runs all eight story legs and compares a second engine restored mid-run against the first. It checks a missed delivery loop, replay rewards, every brass ticket, every purchase, special services twice, three car orders and a Sunday run with planting help. It checks the geometry and contents of all 9,999 seed addresses, comprising 9,433 distinct combinations of boards and speed limits. Only a sample of those routes was driven.
- The same test checks both ways to lose and retry. A fresh Redline driver reached the ending without a collision and completed all four specials. On the last homeward leg, its lead dipped to seven metres.
- [Pace tests](../tests/pace.mjs) check faster, slower and equal finishes, mid-run restore, earlier saves that lack splits, invalid history and the limit on detailed run data.

## Browser and input checks

All browser tests serve the actual [distribution](../docs/) over a loopback HTTP connection with the project prefix `/orchard-overdrive/`. The test port is assigned at launch. Browser console errors and failed HTTP responses fail the tests.

- [Input tests](../tests/controls.py) used keyboard alone, mouse alone, Chromium mobile touch events and a simulated standard gamepad. All four covered the guide, controls, pause, resume, retry, Seven Drops, arrival, couplers, purchase, route selection, reload and continued driving. Touch included pressing Brake and Hose together and rotating to landscape. The pad exercised triggers, buttons, menu navigation and disconnect. Other cases covered losing focus, blocked storage, corrupt primary data, reduced motion and the Sunbird paint.
- [Postgame tests](../tests/postgame.py) reopened copies of the earned, unmodified all-parts checkpoint. They checked number entry, zero rejection, clearing and erasing, both seed steppers, fittings, train order, express and story selection, preservation of a destination through the workshop, driving, timer clearance, pause and retry. Viewports were 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1024 × 768, 1100 × 660 and 1280 × 720.
- [Cross-engine tests](../tests/engines.py) on Firefox 162.0.1 and WebKit 27.2 played the opening of the captioned film and covered the title, power, a rain catch, braking, pause, reload, settings and retry. WebKit used touch at 390 × 844. The full campaign was exercised in Chromium 161.
- [Site tests](../tests/site.py) checked the timetable, gallery, controls, audio, trailer, transcript, ticket puzzle and play links. Layouts were checked at 320 × 568, 390 × 844, 844 × 390, 768 × 1024, 1440 × 900 and 1920 × 1080.
- [The axe-core audit](../tests/access.py) with axe-core 4.14.1 reported zero violations across ten states each for keyboard and touch. The states include the live cab after the first catch. Fourteen additional scans covered the postgame UI and the express cab with touch and controller prompts. An automated scan cannot assess every aspect of assistive technology use.

## Media

[Media checks](../tests/media.py) decode the complete film and all 11 MP3 files with FFmpeg. They check the video dimensions, pixel format, codec, frame count, audio, movie index order, cover, six gameplay photographs and cue boundaries. All 25 dialogue lines have captions and all 12 effect clips lie inside their banks. The 20 ordered English WebVTT cues match the recorded script.

[The browser audio test](../tests/sound.py) inspects actual Web Audio start times, offsets and durations. The departure whistle and first two crew lines started in full on a cold load and with an additional 520 ms delay on the banks. Captions matched those two lines, pause suspended the mixer, resume restarted it and captions also worked with the audio API unavailable.

The film has 1,500 frames and a duration of 50 seconds. Playback reached the end in Chromium, including the final spoken cue. The last full headless run reported all 1,500 frames with zero drops. One earlier playback reported 31 dropped frames. All frames decoded offline. The final stereo track measured −16.0 LUFS integrated and −1.3 dBTP. Speech recognition was performed locally on exported audio, including the final narration and Nell’s “Hang on to your fruit!” clip.

Physical phones and controllers, Safari on Apple hardware, a full screen-reader playthrough and subjective listening on the build host remain unverified. The browser tests use Playwright, emulated mobile input and a simulated Gamepad API. The local tests do not verify a particular live Pages deployment.

## Reproduce the longer checks

Run the build and install Playwright as in the [README](../README.md#building-and-testing). For the extra checks install Firefox and WebKit through Playwright, the matching host libraries, FFmpeg and FFprobe. Provide a local copy of axe-core’s `axe.min.js`. Captures and earned browser checkpoints are optional and stay outside the site.

```sh
python -m playwright install firefox webkit
python tests/browser.py --postgame --output .scratch/journey
python tests/postgame.py .scratch/journey/all-parts.json --axe /path/to/axe.min.js
python tests/repeat.py .scratch/journey/all-parts.json
python tests/access.py /path/to/axe.min.js
python tests/engines.py
python tests/media.py
python tests/paths.py
```
