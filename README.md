# Last Photo Before Christmas

A short, cozy Christmas Eve photo-booth game for Meshy's [Wish #5](https://www.meshy.ai/events/someones-santa?wish=5). Frame four visitors' portraits, then get into the fifth photo with Dad before the timer goes off.

## Run

`python3 -m http.server 8000` from this directory, then open `http://localhost:8000/`. Deploy the repository root to GitHub Pages unchanged. There is no build step; the import map loads a pinned version of Three.js.

Use the framing and lens sliders, light and prop menus, and shutter button. Left/Right change framing, −/+ change the lens, and Space triggers the shutter or self-timer. Once the ten-second timer begins, hold the arrow keys or drag across the snow to steer the shopkeeper onto the gold mark by Dad. The native controls also work with touch and Tab.

## Install Meshy models

Add untextured GLBs to `assets/models/` named `camera.glb`, `backdrop.glb`, `tree.glb`, `dad.glb`, `pip.glb`, `mira.glb`, `noel.glb`, `tess.glb`, `gift.glb`, `snowman.glb`, or `lantern.glb`. Add the matching keys to `assets/models/manifest.js` with their Meshy URLs, e.g. `tree: {url: 'https://www.meshy.ai/…'}`. This avoids missing-file requests for placeholders. The renderer normalizes height, centers each mesh, and applies a warm toon material. Override a model's orientation with `turn` in degrees, or supply a uniform `scale` in the manifest. Unlisted or failed models leave their procedural stand-ins in place.

The Model Workshop lists links and credits the installed Meshy originals under CC BY 4.0. The current preview lists only placeholders.

## Checks

`node --test tests/game.test.mjs` checks request timing, rating, and finale outcomes. With the local server running, `node tests/chrome.mjs http://localhost:8000/` drives a fresh headless Chrome profile and saves gameplay screenshots under `assets/proof/`.
