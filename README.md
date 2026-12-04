# Age of Sovereigns

A mobile-first medieval empire strategy game. Play the [current hosted build](https://age-of-sovereigns-v04.michaelwinwood94.workers.dev/).

## Run offline on Windows, macOS or Linux

Install Node.js (a current LTS version), clone or download this repository, then run:

```sh
node scripts/build.mjs
node scripts/serve.mjs
```

Open http://localhost:8080 in a browser. The local server does not need an internet connection. Multiplayer requires the hosted Worker.

On iPhone or Android, visit the hosted build once online, then install it from the browser's Add to Home Screen option. The service worker caches the client, art and simulation files. Local saves remain in the browser; export backups through Council → Settings.

## Development

```sh
node scripts/test.mjs
node scripts/build.mjs
```

The build extracts preserved artwork from backup/v0.3.4/worker.js, and writes the updated static game to dist/web and the deployable Worker module to dist/worker.mjs. The deployed multiplayer Worker needs the CAMPAIGNS SQLite Durable Object binding to CampaignRoom (migration tag v1). Do not recreate the existing namespace when updating it.

## Scope

28 buildings, 18 trainable unit types, 100, 250 or 500 settlements on a sparse 125×125 realm, regional illustrated villages and a world overview, independent provincial development, cooperative or opt-in competitive three-player campaigns, 23 AFK controls, trade, espionage, research, loyalty, quests, commander progression, morale, siege targets, timed allied troop gifts and coordinated raid arrivals. Competitive raids do not permanently capture human capitals. Offline progress is elapsed-time catch-up, bounded to 24 real hours, not an always-running background app. Longer absences may need repeated batches.

Original city and building images are preserved; additional institution illustrations are SVG, not Blender models. Full game balancing and native iPhone testing remain ongoing. The realm artwork is original SVG and does not reuse Tribal Wars assets.
