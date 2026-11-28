# Astra Arena relay server

Pairs two players by a 4-character room code and passes match data between them.

## Put it online for free (Render)
1. Create a new GitHub repository (for example `astra-arena-relay`) and upload `server.js` and `package.json` to it.
2. Sign in to https://render.com with GitHub, then New > Web Service and pick that repository.
3. Settings: Runtime **Node**, Build command `npm install`, Start command `node server.js`, Instance type **Free**. Create it.
4. When it's live, Render shows an address like `https://astra-arena-relay.onrender.com`.
   Open `scripts/net_config.gd` in the Godot project and set:
   `const RELAY_URL := "wss://astra-arena-relay.onrender.com"` (https becomes wss).

A free Render service sleeps after 15 minutes without players; the first connection then takes up to a minute.

## Run it on your own PC instead (for testing)
Install Node.js, then in this folder: `npm install` and `node server.js`.
The game's default `ws://localhost:8080` then works on that PC.
