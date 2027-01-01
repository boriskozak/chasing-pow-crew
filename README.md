# Chasing Pow: the crew page

One link for the crew: a New Year's countdown, the mountain in 3D, and a live race down it with chat.

- `docs/` is the whole page, plain files, nothing to install. Serve it from any static host.
- `src3d/` is the mountain and the race. `MODS=<node_modules> node tools/build.mjs` bundles it into `docs/js/mountain.js`.
- `docs/js/net.js` is the room: phones talk straight to each other (WebRTC), with free public MQTT relays as the way to find each other and the fallback. Everything is encrypted with a key made from the end of the link.
- `docs/data/trip.bin` is locked with that same link (AES-GCM). `tools/lock.mjs` makes it from two files that must never be in this repository.
- `tests/crew.mjs direct|relay|boss|alone` runs up to four pretend phones in one room, with a stand-in relay.

Mountain data: see the credits inside `docs/data/baldy.json`. three.js is MIT. Sofia Sans is under the SIL Open Font License, in `docs/fonts/OFL.txt`.
