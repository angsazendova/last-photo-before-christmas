# Last Photo Before Christmas

A cozy 3D photo-booth game for [Wish #5](https://www.meshy.ai/events/someones-santa?wish=5) in Meshy's `#SomeonesSanta` Bring it to Life track. On Christmas Eve, take one last picture for each visitor who never got theirs. Just as you close up, Dad walks in and asks how to set the timer.

[Watch the 45-second gameplay demo](assets/proof/demo.mp4).

## Run

`python3 -m http.server 8000` from this directory, then open `http://localhost:8000/`. To publish on GitHub Pages, choose **Deploy from a branch** under **Settings → Pages**, then select `main` and `/(root)`. There is no build step; the import map loads a pinned version of Three.js.

## How to play

Read each visitor's wish, then adjust framing, lens, lighting, and props. Take the shot when the smile meter reaches the gold band. Your portrait develops as a Polaroid before joining the photo wall. Retake it or welcome the next guest.

Left/Right change framing, −/+ change the lens, and Space triggers the shutter or self-timer. When Dad arrives, start the ten-second timer and hold the arrow keys or drag across the snow to steer the shopkeeper onto the gold mark beside him. The controls also work with touch and Tab.

## Meshy credits

The current build uses procedural stand-ins; no Meshy-generated models are installed yet. When added, free-tier original meshes will be credited as **generated with [Meshy](https://www.meshy.ai/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**. The in-game Model Workshop links to each installed original. This game changes the models' placement, scale, and materials.

### Install Meshy models

Add untextured GLBs to `assets/models/` named `camera.glb`, `backdrop.glb`, `tree.glb`, `dad.glb`, `pip.glb`, `mira.glb`, `noel.glb`, `tess.glb`, `gift.glb`, `snowman.glb`, or `lantern.glb`. Add the matching keys to `assets/models/manifest.js` with their Meshy URLs, e.g. `tree: {url: 'https://www.meshy.ai/…'}`. This avoids missing-file requests for placeholders. The renderer normalizes height, centers each mesh, and applies a warm toon material. Override a model's orientation with `turn` in degrees, or supply a uniform `scale` in the manifest. Unlisted or failed models leave their procedural stand-ins in place.

## Checks

`node --test tests/game.test.mjs` checks request timing, rating, and finale outcomes. With the local server running, `node tests/chrome.mjs http://localhost:8000/` drives a fresh headless Chrome profile and saves gameplay screenshots under `assets/proof/`.
