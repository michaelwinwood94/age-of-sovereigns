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

28 buildings, 18 trainable unit types, 100, 250 or 500 settlements on a organic 250×250 realm, full-screen regional map with illustrated villages, hover summaries, settlement action pop-ups, a legend and a world overview, independent provincial development, cooperative or opt-in competitive three-player campaigns, 23 AFK controls, trade, espionage, research, loyalty, quests, commander progression, morale, siege targets, timed allied troop gifts and coordinated raid arrivals. Competitive raids do not permanently capture human capitals. Offline progress is elapsed-time catch-up, bounded to 24 real hours, not an always-running background app. Longer absences may need repeated batches.

Original city and building images are preserved; additional institution illustrations are SVG, not Blender models. Full game balancing and native iPhone testing remain ongoing. The realm artwork is original SVG and does not reuse Tribal Wars assets.

## V0.11.0 map-first interface

The game opens directly on the Realm. Tap or click a settlement to inspect it and issue commands; hover on desktop for a brief summary. The compact top bar shows resource totals, with production details available by clicking each resource. The legend and orders are separate overlays. Old world coordinates migrate to the organic map while retaining settlement IDs and ownership. New travel times reflect the revised geography.

## V0.12.0 settlement and terrain artwork

The regional map uses twelve reusable original axonometric SVG architectural models (four development tiers with three variants each). Hamlets progress to market towns, walled cities and royal fortresses at keep levels 3, 6 and 9. The new terrain contains shaded woodland, mountain ridges and branching rivers. Merchant convoys appear as cart markers on the map. Navigation and script requests prefer the network while retaining an offline cache fallback. These projected illustrations are not Blender models; terrain remains decorative rather than a pathfinding constraint.

## V0.13.0 living realm

Forest, highland and river-valley regions influence march duration; nearby direct roads provide a travel bonus. Settlement pop-ups show terrain, resource specialty and estimated march time. The Legend offers optional exploration fog (a presentation mode, not server-side secrecy). Rival kingdoms reserve troops, send visible timed campaigns, capture eligible neutral or rival settlements, and negotiate temporary wars and truces. World News shows visible rival activity. Rival campaign state is shared across multiplayer members. Terrain effects approximate geography along straight-line marches; full route finding and new settlement founding are not implemented.

## V0.14.0 — Expansion and formations

Use the flag in the Realm toolbar to found a settlement. Requires Keep 4, Royal Academy, one noble, five spearmen and resources. One expedition at a time per player, reserved site, maximum 600 total towns. New settlements join the existing provincial development system on arrival. Balanced, Assault and Skirmish formations affect offensive power and casualties for realm battles; forecasts use the selected formation and the order retains it in transit. Opt-in automated conquest targets scouted neutral villages and preserves the configured garrison. Competitive player raids retain the earlier combat rules. Founding site generation is deterministic, with up to three valid sites near the capital. Founding does not yet support cancelling an expedition or choosing any arbitrary coordinate.

## V0.15.0 — Intelligent governors

Council → AFK orders now offers economic, defensive and expansion profiles. Intelligent construction plans follow building prerequisites and reserve resources for the next upgrade rather than spending on unrelated upgrades. Automated recruitment preserves resource reserves and checks food production. Collection uses timed convoys, keeping a minimum provincial reserve of 100 or 35% of storage. Provincial construction and recruitment can be paused individually; the separate supply/repair/collection standing orders may still operate. Expansion is opt-in and targets scouted neutral villages. Manual mode disables automation without cancelling existing orders. Each player has an independent profile. A 24-game-hour simulation reached a royal capital from a fresh start; longer-term pacing still needs balancing. These are deterministic rule-based governors, not external AI services; offline progression remains elapsed-time catch-up.

## V0.17.0 — Alliance warfare and campaign contracts

Cooperative players can launch coordinated raids that resolve against one combined defence, with individual formation modifiers, casualties and return marches. Loot is divided in proportion to surviving carrying capacity. Supply requests cover all five resources, with a maximum of three open requests per player and timed cart deliveries. Goods wait for available storage. Empire → Contracts and Realm → Orders → View contracts show rotating development, scouting, battle and expansion objectives. Uncompleted objectives expire after two game hours; earned rewards are retained until claimed and require storage space. The combined battle mechanic applies to coordinated raids, not noble conquests. Long-term balance, native device installation testing and full terrain pathfinding remain outstanding.
