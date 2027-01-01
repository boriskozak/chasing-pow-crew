# Chasing Pow: the crew page

One link for the crew: a New Year's countdown, the mountain in 3D, and a live race down it with chat.

- `docs/` is the whole page, plain files, nothing to install. Serve it from any static host.
- `src3d/` is the mountain and the race. `MODS=<node_modules> node tools/build.mjs` bundles it into `docs/js/mountain.js`, `story.js` and a shared `three.js`.
- `docs/js/net.js` is the room: phones talk straight to each other (WebRTC), with free public MQTT relays as the way to find each other and the fallback. Everything is encrypted with a key made from the end of the link.
- `docs/js/tale.js` plays the story. The places and every word of it are in `docs/data/house.bin`, locked like the trip, so only the full link opens it. Calling rooms and raising a glass are live between phones.
- `docs/data/trip.bin` is locked with that same link (AES-GCM). `tools/lock.mjs` makes it from two files that must never be in this repository.
- `tests/crew.mjs direct|relay|boss|alone` runs up to four pretend phones in one room, with a stand-in relay. `tests/house.mjs rooms|cheers|out` does the same for the story, and `tests/tale.mjs <out dir>` plays it through and takes pictures. Both need `STORY=<story.json>`, which stays outside this repository.

Credits and licenses are in `THIRD-PARTY.md`.
