# Orchard Overdrive

Drive the last orchard train across a salt flat. Catch rain for the glasshouse cars, brake before the bends and leave the dust behind. Every tree has a ticket home.

## Play locally

The compiled game and its artwork, music and voices are checked in. From the repository root run `python3 -m http.server 41873 --bind 127.0.0.1 -d docs` and open [the cab](http://127.0.0.1:41873/play/). A recent browser with WebAssembly and Canvas 2D is sufficient. The game saves in local storage under `nearbycoder.orchard-overdrive.v4`.

| Action | Keyboard | Standard pad | Mouse or touch |
| --- | --- | --- | --- |
| Toggle power or coast | W / ↑ | RT | Power |
| Hold brake | S / ↓ | LT | Brake |
| Catch, water or plant | Space | A | Blue drop or playfield |
| Throw the switch | X | X | Switch |
| Overdrive at full pressure | Shift | Y | Boost |
| Pause or resume | Esc / P | Start | Pause / Resume |
| Move, select, back | Arrows, Enter, Esc | D-pad, A, B | Tap the menu item |

## Build and test

Install [Blood 0.0.24](https://github.com/anomalyco/blood/releases/tag/v0.0.24), Clang, the WebAssembly linker, Python 3.10+ and Node.js 22+. With the toolchain on PATH run `bash tools/build.sh` and `node tests/journey.mjs`. The build checks and tests the Blood package, compiles a self-contained Wasm library, and regenerates the matching field layout. The journey test drives the shipped module using its ordinary controls. No package manager or keys are needed to play.

## Licenses

Code and documentation are licensed under the [MIT License](LICENSE). Original artwork, illustrations, audio, recordings and game footage are offered under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) to the extent rights apply. Credit **Orchard Overdrive by nearbycoder**, link to this repository and the license, and indicate changes. The original key art was made with OpenAI ImageGen. The [art direction](art/cover-prompt.md) and [Sound production cues](art/sound.json) are included. OpenAI Sound generated the recordings. The browser uses local audio files only.

Alfa Slab One and Racing Sans One inform the wordmark outlines. Barlow, Barlow Condensed and Changa One are served locally. Fonts retain their [SIL Open Font Licenses](notes/licenses).
