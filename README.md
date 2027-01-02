# Pinewatch

Pinewatch starts in Vietnamese. Use **EN** in the top right for English or **VI** to switch back. Each browser remembers its own choice, including in multiplayer rooms.

Pinewatch is a cooperative fortress survival game for desktop browsers. Gather supplies by day, build defenses and keep the central house alive at night. Play solo or share a fortress with up to 16 players.

## Late-game defense and the Crown vault

From Day 20, additional hordes can arrive two seconds after dusk and every eleven seconds until the last thirteen seconds. The raid alert shows the next fronts. Capturing the banner removes up to twelve attackers from each later wave. From Day 30, horde breakers push past troops to smash towers and open breaches. Intercept them with Legion spears before they reach the walls. Level 3 towers scatter packed hordes, and level 4 towers gain three tiles of range from Day 30. Legion spears slow breakers and Hawkeyes deal double damage to winged troops.

At Keep level 8, select the Keep and start a Crown vault hunt. Search the indicated side of the map, approach to trigger each chamber, destroy the exposed entrance and hold **E** at the chest. Each connected hero receives an heirloom or shards if their pack is full. The remaining hordes that day each lose up to ten attackers. The team can claim one vault per day.

Press **H** for your hero profile. Overview compares both weapon attacks and shows live skill values. Each personal level adds 1 attack. Every five levels improves a class attribute and grants a skill point. Team levels grant 8 HP. The **Skill tree** lets you invest in Offense, Resolve and Focus at the Keep. At rank 2 choose one of two bonuses in that branch. Bonus choices can be changed at the Keep, while purchased ranks last for the match. At level 20 choose one additional specialization. Techniques unlock at level 15 and ultimates at 25.

Use **H → Equipment** for weapons, armor and heirlooms. Open **H → Upgrades** for training. Attack and health training each cap at eight purchases. After the first purchase, the next requires seven more hero levels and two more Keep levels per rank. **F** switches between melee and ranged attacks.

Stables and taverns automatically train a unit every twenty seconds when there is room and the team can pay. Pause training on the building. Group selection skips miners. Click an individual miner to change their assignment. Replacement villagers inherit manual jobs. Ordinary resource nodes reappear when a covering building is removed.

Run `node horde-bench.js --preview` to measure the browser siege presets with no player inputs, or append specific nights and optional seeds, e.g. `node horde-bench.js --preview 37 37:42 37:93`.

Run `node horde-bench.js` for a seeded 257-tile simulation with 144 soldiers and a walled Keep. Each night starts from the same layout, with and without a ring of towers. This measures unattended defense in simulated time.

## Fallen Heroes (V66)

A red cross marks a fallen teammate on the battlefield and map. Follow the compass and hold **R** or the Rescue button within two tiles for two uninterrupted seconds. Moving, taking damage or releasing R resets progress. Multiple rescuers cannot stack progress. The teammate gets half health and 1.5 seconds of protection. Without a rescue, the usual eight-second respawn at the keep still applies.

At night, two heroes who damage the same enemy within four seconds while it is within ten tiles of the keep earn 10 shared silver at dawn. This pays once per night. Open **M → Team** for rescue counts and the defense reward.

## Team coordination (V64)

Press **M → Đội (Team)**, choose Attack, Defend, Gather or Build, then click the map. Each player can post one order for 45 seconds of game time. Posting another replaces it. Click your own order to cancel it.

Choose **Tôi sẽ đến (On my way)** to join one assignment at a time. Orders are voluntary and never move units automatically. The compass prioritizes help calls, then accepted orders, tracked players and unanswered orders.

The Team tab also lets you share an optional role label. At dawn, the multiplayer report shows each hero’s kills, resources gathered and HP repaired during the previous day and night. Soldiers and villagers are excluded.

## Guided play and optional practice

**Chơi đơn** starts a live match. New players see a smaller action bar. Time, resources, nearby threats and damage reveal controls. Keyboard shortcuts always work. Short hints appear beside the action bar when relevant and clear automatically. The first time you open a supported menu, a note explains how to use it. Choose **?** to show all controls and disable tips or to enable guided play. Existing solo saves initially keep the full HUD.

Choose **Tập luyện** (Tutorial) on the start or solo resume screen. Both modes are optional and leave solo saves and multiplayer rooms alone.

**Chiến dịch sinh tồn** runs six guided days in one local world. Scout the gate, gather wood, build a farm and tower, defend the gate, repair damage and welcome new villagers. Research Bronze Age technology, open a silver mine, escort a wagon, make an alliance and prepare for the Bear King. Time advances with objectives. Choose **Tiếp tục** after each result. Leaving or reloading resets this practice campaign.

**Tập luyện tự do** lets you pick a specific skill. The 50 lessons run in an isolated local game. Click the highlighted controls and marked tiles or use the listed keys. The first lesson tracks four tiles of walking and one turn. Each result stays on screen until you choose **Tiếp tục** (Continue). **Thoát tập luyện** (Exit practice) returns to the start screen. Use the lesson list, Back, Retry or Skip to jump between exercises. A jump prepares a fresh practice world with the required progress and your chosen class. Reloading restarts at the last direct jump, or lesson one by default.

Practice keeps your gathered resources and tops up shortfalls for each lesson. Walk with WASD to the marked target. The repair exercise starts with 150 HP missing from the keep. Move within two tiles and hold R to restore 30 HP at a time for free. Each exercise shows what changed and waits for Continue. Research and training are shortened and the clock pauses while you read. It stages a safe caravan delivery, a council vote and training enemies that only heroes can damage. Hold Space to attack repeatedly and press Z to try a skill. The guide supplies part of the beacon objectives and ends when you light the beacon. In a regular match, earn three caches, two banners and one crown, then defend the keep through four waves.

Live hints also work in multiplayer. They never pause the room, issue orders, spend resources or require confirmation. The browser remembers unlocked controls and seen hints separately from the practice world.

## V40 · Adaptive multiplayer raids

From night 3, two or more connected heroes face simultaneous attacks on two approaches. Every fifth night still brings two fronts for solo players. Teams of five or more face three fronts on those major nights. From night 10 they face three fronts every night, and teams of three or four face three on major nights. Open **M** during the scouting countdown to see directions and rally the army to a chosen gate.

Between 8 and 20 seconds after dark, raiders look for an unguarded side if at least 60% of the party is away or concentrated on the threatened approaches. You get six seconds of warning. Defeat the captain before the squad arrives to cancel it.

Night bosses, legendary hunts and shrine guardians scale with connected heroes. From day 10, multiplayer bosses gain 1% extra health per day, up to 30%. Hero upgrades and army strength do not affect boss health. Party changes preserve the fraction of boss health remaining. Upcoming waves and reserves adapt without removing enemies already on the battlefield.

At half health, a shield reduces damage by 60%. Two different heroes must hit the boss within five seconds to break it and earn five seconds of double damage. The shield drops when fewer than two heroes are alive and connected. For shrine guardians, only heroes within 12 tiles count.

Open **H** near the keep to compare classes. Each additional connected teammate in your class adds two seconds to your next **Z** cooldown, up to six seconds. Basic attacks are unaffected.

## V38 · Multiplayer networking

The server sends combat and player updates at 20 Hz. Wildlife more than 12 tiles from every living player can reuse its previous position for up to three ticks. Entering or leaving team sight still takes effect immediately. During short network stalls the local hero predicts movement for 150–450 ms based on recent input latency and jitter. Larger corrections ease back toward the server position, with immediate resets for teleports or corrections over eight tiles.

The room publisher reuses unchanged fog, resource nodes, supplies and research data. It checks building properties before encoding a change. A slow connection catches up from its own most recent snapshot. Route rebuilds after the first use process up to 16,384 queue entries per tick. Enemies use the last complete route during the rebuild and still check current collision and water tiles.

### Performance checks

Run `npm run bench:multiplayer` with Node 22 to start a temporary loopback server and 64 WebSocket clients in four rooms. The benchmark starts night 125 on 257 × 257 maps, moves and attacks for about ten seconds, reconnects one hero, and compares the final state across all 16 clients in each room. Developer controls are enabled only in the benchmark child process.

Run `npm run stress:multiplayer` for a minute of ordered, delayed WebSocket traffic with 50, 100, 200 and 300 ms of added round-trip latency, jitter and a one-second disconnect. Stress mode disables enemy damage so the match lasts through the test. The benchmark checks input acknowledgements and compares all client states at a common server tick. To run for five minutes, use `PINEWATCH_STRESS_SECONDS=300 npm run stress:multiplayer` on macOS or Linux.

For a running server, use `PINEWATCH_PERF=1 npm start`. Every 200 ticks, the server prints simulation and synchronization times, peak interval between tick starts, ticks exceeding the 50 ms processing budget and skipped sends due to backpressure. The room reports use a local sequence number to keep join codes private. Each report separates simulation excluding route builds, route work, snapshot creation and total synchronization. Synchronization includes snapshot creation, encoding and queuing packets. Asynchronous compression and delivery finish separately. The benchmark also reports time from sending an input to receiving its acknowledgement. This includes waiting for a server tick.

Press the backtick key during online play to view frame rate, input round trip, jitter and playback buffer on the actual device.

## How to unlock level 3

Level 2 is the Frontier limit. Open the illustrated research guide from a locked upgrade or press **U**. Stand within three tiles of the Keep to start research. Finish any two projects as a team, one at a time. Stonework and Hot meals are two starter options. Completing two, four and six projects unlocks Bronze, Iron and Imperial respectively. Use **Back** or **U** again to return to the upgrade. Research and the building upgrade each have their own cost.

## V31 · Army roster and siege orders

Open **Q → Army roster** to select an individual, review their kills and XP, promote them or specialize a basic soldier. A matching training building must still be standing. Existing troops keep their rank and health percentage. Alternatively, click a training building and choose **Specialist training** to pay for its next recruit. Basic recruitment resumes automatically after that soldier arrives.

| Age | Barracks | Lodge | Chapel |
|---|---|---|---|
| Bronze | Spearman, Engineer | Crossbowman | |
| Iron | Knight, Cavalry | | Mage, Priest |
| Imperial | Catapult | | |

At Regular rank, spend 5 silver on one permanent kit per soldier. Vigor increases maximum health by 25%. Force increases damage and healing by 20%. Troops at or below 25% health move 20% slower. They recover 5 HP per second within three tiles of the keep.

Select troops and right-click a discovered settlement or watchpost. They engage the defenders first and stop within weapon range. Use Hold, Move or Follow to cancel the assault. Catapults favor structures, cavalry charge after traveling four tiles, and priests can revive one nearby ally every 45 seconds. Engineers use wood for repairs and leave 20 wood in reserve.

## V30 · Supply routes and economy

Press **Tab** for team income, spending and net change in five-second buckets over the last minute. Inventory bars sample the past five minutes at 30-second intervals. The panel also tracks workers, troops, affordable upgrades, mines, deliveries and lost cargo.

Staffed mines send teal carts to the fastest reachable warehouse or keep. Gold and silver enter the shared inventory on arrival. Full depots hold excess cargo on the cart while the mine buffers up to three full loads. Use **M** to inspect routes and **B → Economy → Road** to drag roads for 2 wood per tile. Built roads give carts a 60% speed bonus. Leave gates in walls and rebuild broken bridges to reconnect routes.

From day 2, distant shipments can attract raiders. Select soldiers and click a cart to assign escorts. With no selection, all soldiers are assigned. Other movement orders release escorts. Click dropped cargo within two tiles before it expires after 90 seconds.

## V36 · Hidden shrines and new bosses

Explore north, east, south and west, 24–42 tiles out along each axis. Watch for a directional clue within 14 tiles. Approach within six tiles to mark the shrine on the team map (**M**). Stand within three tiles and press **Enter** to challenge the guardian. It stays at the shrine while the normal night raids continue. Each victory awards 80 gold and 30 silver on top of normal loot. Shrines reset with the match.

| Region | New patrol enemy | Guardian | Tactic |
| --- | --- | --- | --- |
| Frostpine | Rime bat | Aurora Matriarch | Sidestep the beam, then change your distance from the guardian. |
| Amber Hills | Sun scorpion | Sun Pharaoh | Dodge diagonally and keep moving past the blast. |
| Reedwater | Tide crab | Tide Oracle | Wait in the center of the ring, then slip between the waves. |
| Elderwood | Thorn moth | Briar Empress | Avoid the petals and fan of thorns to deny healing. |

## V35.1 · Kingdom visitors

Press **O** for each ruler’s portrait, banner, and hospitality. Friendly and allied guards patrol in daylight, keep watch at night, and make room for visitors. Trade with a neutral ruler to become friendly. Hostile kingdoms still require an alliance for safe visits.

Bring a living hero within three tiles of a guarded friendly or allied capital for a shared daily benefit. Copperfox gives 4 silver, Stonebrook gives 20 wood, Emberleaf gives 10 food, Moonfeather scouts the surrounding area for 10 seconds, and Snowbell restores up to 50 HP to each visiting hero. Snowbell waits until someone needs healing.

## V35 · Regional enemies and free repairs

Hold **R** near a damaged building or caravan, or choose Repair on a building. Heroes and villagers need no wood. Idle villagers automatically repair damaged buildings within 12 tiles. They prioritize the keep, then buildings at or below 35% health. Select a villager and right-click a damaged structure for a direct order. Workshops and military engineers still consume wood and keep a reserve of 20.

Press **M** and expand **Quái vật theo vùng** for illustrated enemy and dodge tips. Venture at least 19 tiles from the center to encounter regional patrols. Northern lynxes and owls use ice, eastern scarabs and tortoises attack in crosses and rings, southern toads and leeches poison or drain life, and western stags and spirits fire thorns or heal their pack. Some daytime visitors approach the fortress from their native direction. The tinted ground shows where a skill will land. Particles move inward as impact approaches.

## V34.1 · Diplomacy

Press **O** or click **Ngoại giao** above the other orders on the right. A new standard match has one friendly and one neutral contact. The remaining rulers are hostile and must be discovered before trading. Friendly rulers start with one trust point. Neutral rulers start with zero. Both respect peaceful borders.

A trade invitation costs 5 silver for 20 wood and 10 food and grants one trust. At two trust the ruler offers a permanent alliance for 15 gold. Offers renew at dawn. Acceptance spends shared resources once. A guard and archer march from each allied capital to the nearest reachable gate. They defend it independently and missing troops are replaced at dawn. The panel tracks arrivals and troops en route.

## V34 · Living kingdoms

- **L** assigns a profession to each gatherer. Every four successful harvests in the same profession cut the base gathering time by 10%, up to 30%. Experience persists when you switch jobs. Local workers help nearby farms and sawmills during the day, then return to rest. Manual orders take priority.
- **K** lists discovered capitals. For hostile kingdoms, spend 8 silver once per capital per day for 20 wood and 10 food. After two trading days, spend 25 gold to form an alliance for the rest of the match. Allies stop attacking, grant vision, send 5 silver each dawn and offer 30 wood and 15 food per trade. Trade alone does not end hostilities.
- Every third day, independent armies target rival capitals. Defenders fight back. The victor takes the capital and its mines. A level-three settlement controlling two mines can build an additional border tower. **M** shows allies in teal and visible invading armies with dashed red lines.
- Destroy a hostile capital and open **K** to found a village on its ruins for 20 wood and 10 gold. Each surviving village outpost, including restored frontier villages, provides 6 food at dawn.

## Enemy kingdoms

Use **M** to trace colored lines from discovered settlements to their occupied mines. Open **K** to check defenders, territory and siege warnings. Goblins move faster and steal gold that can be recovered on defeat. Orcs break walls, undead revive once, demons burn buildings and the Ice Clan slows troops and heroes.

Starting on day 2, guarded settlements send expeditions to seize mines. Defeat the occupying guards to liberate a site. From day 4, expeditions can also target your mining buildings. A staffed enemy settlement with a mine can become a castle from day 7. Each mine strengthens new troops and increases siege pressure every fourth night. Destroy watchposts to stop relief troops, then defeat the defenders and destroy the settlement to free its mines.

## Upgrades and mining

Click a building to compare its current stats with the next level, see the team balance and check missing resources. Every two completed research projects (**U**) advance the age. Frontier, Bronze, Iron and Imperial allow levels 2, 3, 5 and 7 respectively. The Blacksmith stops at level 4. At level 5, choose a permanent Fire, Ice, Lightning, Marksman or Cannon path for each regular or variant archer tower.

For Keep level 6, reach Imperial by finishing all six projects. At Keep level 5, three combined Warehouse levels waive the banner, camp cache and wagon prerequisites. Each study still costs supplies and takes time. Three Warehouse levels also provide enough space for the 450 wood, 225 gold and 63 silver upgrade. Level 7 needs five Warehouse levels to store 650 wood, 350 gold and 100 silver.

From Bronze, clear enemies and click an unclaimed mine within three tiles to claim it. Select villagers and right-click the mine. Small mines take one worker, large mines take three and ancient mines take five. Output scales with staffing and mine level. Each load requires 30 staffed seconds and a delivery to storage. Build warehouses for more beds and storage. A destroyed mine becomes a guarded site again.

Use silver to promote a selected soldier with **Q** from Bronze. From Iron, **H** adds two seconds to your class ability and **I** lets you enchant forged melee and ranged weapons at a working forge. Epic and legendary forging also consumes silver.

## Run locally

Use **Node.js 22.x** and npm. From the project directory, run

```sh
npm ci
npm start
```

Open [http://localhost:8080](http://localhost:8080). Move with **WASD** to start the clock. Press **Ctrl+C** in the terminal to stop the server.

The game has no third-party runtime dependencies. You can also start it directly with `node server.js`. To use a different port on macOS or Linux, run `PORT=9000 npm start` and open [http://localhost:9000](http://localhost:9000).

## Build and test

```sh
npm test
npm run build
node dist/server.js
```

The build copies the server, browser scripts, HTML, sprites and audio into `dist/`. It does not bundle or minify them. The output runs independently with Node.js 22. Stop the source server first or choose a different port.

- `npm start` runs the source files. Reload after client edits and restart Node after server or simulation edits.
- `node dist/server.js` runs the last build. Rebuild after changes.
- `npm test` runs the simulation tests using Node's built-in test runner.
- Check [http://localhost:8080/healthz](http://localhost:8080/healthz) for an `ok` response.

## Play with friends

1. Open **Party**, choose the map size and create a room.
2. Share the invite link or five-character room code. For two-player testing, open the invite in another browser profile.
3. On the same network, use the host computer's LAN address in place of `localhost` on other devices. All players must connect to the same server.

Rooms use WebSockets with an HTTP event-stream fallback. A static host alone supports solo play. Online play requires the Node server. Started multiplayer rooms save every 30 seconds and on final disconnect. Player 1 hosts the room. When all 16 seats are occupied, an offline guest seat can be reassigned after 30 seconds.

### Multiplayer saves and changing tunnels

Open the invite or enter the room code. Returning browsers can resume automatically. On a new tunnel pick your previous hero from the portraits, or choose **New hero**. Online heroes are unavailable. Use trusted groups only. Anyone with the invite can claim an offline hero, including Player 1 with host privileges. Open **Party → Saved rooms** for backups. The saved rooms list uses this browser's remembered rooms on the current origin.

The host can save immediately. **Host history** holds the latest 12 scheduled (roughly every five minutes) and manual snapshots combined. Restore creates a separate room. Share its new room code with friends who can recover their original seats. To import a downloaded .pinewatch file, supply its original room code and host recovery code. Keep the server's private .pinewatch-rooms directory including .vault backed up separately. Without this key encrypted downloads cannot be imported. Set PINEWATCH_SAVE_DIR to a persistent private directory when hosting. Never publish the directory. Normal solo runs autosave in browser storage.

All players share supplies and soldiers. The latest command wins. **Follow** tracks the hero who issued it.

## Developer controls

Click **Dev** or press **F2** during a match. Solo play pauses while the menu is open. **Apply** updates the current run and starts the clock. **Reset edits** discards unsubmitted changes. Close with **Esc** to cancel. Normal solo saves retain applied changes.

| Section | Settings |
| --- | --- |
| Calendar | Current day, daylight or night, seconds remaining, phase lengths, final day and weather |
| Shared supplies | Wood, gold, silver, water, food, gathering time and regrowth |
| Heroes and fortress | Team level, attack level, talent points, hero HP, keep HP and repairs |
| Equipment and materials | Iron, leather, essence, hero gear and army upgrades |
| Army and enemies | Strength, reinforcements, damage multipliers, night raids, random spawns, Bear King and escort count |

Developer grants bypass warehouse limits for all five supplies and the 9,999 cap for crafting materials. **Fill stores** tops up to normal capacity and preserves larger values. Regular gathering still requires free storage.

The default cycle is **90 seconds of daylight** and **60 seconds of night**. A final day of **0** means endless survival. A final day of **5** ends the match after night 5 if the keep survives. Time jumps preserve existing enemies and combat timers. Switching into a new night launches its raid if enabled.

To test a major raid, set **Current day** to **5**, click **Start night**, then **Apply**. To test gathering, use **Gather** at **2** ticks for 0.1 seconds. Each tick is 50 ms. Regrowth changes affect future harvests. Army strength follows food supply again at the next meal.

### Enable developer controls in multiplayer

Online developer controls are disabled by default. For a trusted test server on macOS or Linux, run

```sh
PINEWATCH_DEV=1 npm start
```

For the built version, use `PINEWATCH_DEV=1 node dist/server.js`. The first player in each room becomes its host. The server accepts developer edits only from that host. When the host leaves after the reconnect window, the next remaining player takes over. Online play continues while the menu is open. Leave this flag unset on public servers.

## Rivers and roads

For solo play, press **P → New run** and choose 87, 129, 181 or 257 tiles per side. Starting a new run replaces the current solo save. Older saves keep their original terrain. In multiplayer the first player sets the room size, and everyone sees the same terrain.

New solo and multiplayer runs begin with just the keep and player heroes. Press **B** to build your first tower, barracks and farm before dark. The keep automatically welcomes a free villager every 20 seconds until beds fill. Open **L** to assign jobs. Each warehouse level adds two beds. Follow the winding dirt roads away from the keep. Stone bridges and the wooden crossings already on the map are permanent. For a shortcut, choose **B → Economy → Bridge** and click a river near your hero or outpost. You need 30 wood and a clear landing on both sides. Enemies can destroy these bridges. Units on a collapsing bridge move to a bank.

Stand beside water and hold **E** to fish. Nearby chests and resource nodes take priority. With **T** enabled, an idle hero automatically gathers nearby resources or fills water from the bank when no enemies are within six tiles.

## Controls

| Key | Action |
| --- | --- |
| WASD / C | Move / dash |
| Click or Space / F / T | Attack / switch weapon / toggle auto-attack and idle gathering |
| Hold E / R | Gather or fish while stationary / repair |
| B / Q | Build / command squads |
| Drag, then right-click | Select units and move them |
| G / M | Rally to a raid / open map |
| H / I / L | Hero / equipment / economy |
| N / P / F2 | Weather / solo pause / developer controls |

## Hero training

Press **H** within three tiles of the keep to change class once your ability is ready. Press **Z** to activate your class skill. It lasts six seconds and recharges in 20 seconds by default.

| Class | Skill | Mastery bonus per rank |
| --- | --- | --- |
| Warden | Sanctuary halves damage to nearby allies and buildings | +1 tile of protection |
| Ranger | Quickdraw speeds attacks and extends ranged reach | +5 damage during Quickdraw |
| Druid | Bloom restores 8 HP per second to nearby allies | +3 HP per pulse |
| Stormcaller | Chain Storm strikes up to three different foes each second | +4 damage per strike |

Lightning starts within five tiles and jumps up to three tiles per link. It leaves normal attacks and trophy charges available.

Each player earns a point at team levels 2, 5 and 8 and for each captured banner, up to 12 points. Open **H → Skill tree → Hero talents** to spend points. Each talent has three ranks. Endurance adds one second of active time per rank. Focus reduces cooldown by one second per rank and stacks with Moonstone. Mastery adapts to the selected class. Refund all points for free at the keep when your skill is ready.

## Project layout

- `game.js` contains the simulation, calendar, developer settings and save logic.
- `client.js`, `index.html`, `art.js` and `night.js` handle controls, UI, rendering and lighting.
- `server.js` and `sync.js` handle rooms and synchronization.
- `assets.js` lists files served to browsers. Add new browser assets here so the build includes them.
- `build.js` creates the runnable distribution. `game.test.js` covers simulation behavior.

## Frontier expeditions · Day 10 onward

Press **J** to pick one optional mission for the whole team each in-game day. The first choice starts a 150-second timer. Follow the gold diamond on **M**. Raids keep running. An unfinished expedition carries over dawn until it ends. A timeout clears mission enemies and awards no seals.

| Expedition | Goal | Team seals |
|---|---|---|
| Waystone trail | Stay within two tiles of each of three sites for two consecutive seconds. Different heroes can visit different sites in order. | 1 |
| Frontier watch | Hold a four-tile radius for a total of 25 seconds and defeat three ambushes. | 2 |
| Guardian hunt | Approach within six tiles, then defeat the rotating spellcaster. Boss encounters must be enabled. | 3 |

Within three tiles of the Keep, open **J** to spend shared seals. The first three upgrades each have three ranks costing 1, 2 and 3 seals. Each rank adds 10 repair HP, 15% freight and caravan speed, or one tile of hero vision respectively. Emergency repairs cost one seal once per day and restore up to 150 HP to every damaged wall and gate. Upgrades last through the current match, including endless play.

## Late-game balance

From night 9, scouts report a second attack on the raid panel and map. Defeat the captain in the first **28 seconds** to halve the reinforcements, rounded down. On every fifth night they take the flank. Otherwise they follow the main attack. Press **M** to check the direction and **G** to rally. Custom nights shorter than 48 seconds skip this attack.

From day 10 each basic recruit consumes gold and food. Guards cost 2 gold and 3 food, archers 3 and 3, healers 5 and 4. Specialist orders are prepaid. Open Army supplies to protect the next Keep upgrade’s gold from automatic recruitment. Training waits when supplies are short. Existing troops keep their usual meals.

Hostile garrisons store gold and food at dawn. Higher settlements earn more of both. Each occupied mine adds 4 gold per day. Inspect discovered kingdoms with **O**. Intercept the scout marked on **M** for 5 silver before its six-second report completes. It can identify archers, concentrated troops or towers. At the forecast, each funded camp buys one formation. Siege gunners mark an area for two seconds. Move away or kill the gunner before impact.

From night 10 the escort budget increases 70% per additional connected hero before adding hostile formations. The opening force caps at 54 escorts and reserves at 36. Fortress expansion and stockpiles no longer raise the budget. Enemy health growth slows after day 8. The day-based melee damage bonus caps at 15. After night 8 the last eight seconds of each night stop spawning scattered attackers. Existing enemies remain dangerous after dawn.

Run `npm run balance` to compare seeded solo, four-player, eight-player and 16-player defenses. Each single-night scenario starts on night 101. The three-night scenario runs from night 99 through the end of night 101, with a farm, lodge, sawmill, workshop and chapel. The table counts destroyed structures under `lost`.

The benchmark uses stationary heroes with automatic attacks. Upgraded teams rally once each night. The `upgrades` column indicates how many upgrades were applied to the keep and starting towers. Higher settings also improve hero gear and add archers. At four upgrades the perimeter is reinforced. Setup grants simulate prior progress. The simulation gives no extra supplies during combat. These comparisons test combat and attrition, not the time needed to earn each upgrade.

## Fortress council and world events

In solo play or as the room host with developer controls enabled, press **F2** and select **World events** to review an illustrated event description. **Apply** replaces the current event in the live match. Existing enemies remain. Leave **Keep schedule** selected to change other settings without overriding the event. The next dawn resumes the normal schedule.

Press **M** during a warning to see the expected approach of a legendary boss or both invasion fronts. Once the enemies appear, their markers follow their actual positions.

Press **K** to see the active event, vote, review team bonuses and scout the next boss. The game keeps running while the council is open.

- **Event schedule** introduces a merchant on day 2, earthquakes on day 3, refugees on day 4, a two-front invasion on day 6, Twin Springs on day 7 and a legendary hunt on day 9. From day 12, an event is drawn every third day from a shuffled pool of 12. Offers close at dawn. Disabling waves or bosses also disables the matching invasion or hunt.
- **Twin Springs (V65)** marks A and B on the map. Keep a living hero within two tiles of each spring for five continuous seconds. Split up or run between them solo. Once one spring lights up, finish the other within 30 seconds to earn 25 silver, 30 water and 30 food for the team. A missed window resets both springs. Retry until dawn.
- **Visitors** can be found on M. Click the wagon or open K. One living player can accept the offer for the whole team. Before paying, accompany the wagon within three tiles for five tiles of travel to earn extra materials or a third villager with a bed.
- **Earthquakes** give five seconds of warning per tremor. Dodge the marked areas and repair damage with R. The keep is immune.
- **Invasions and hunts** give ten seconds of warning. Clear both fronts before dawn for 30 silver and 60 XP. Legendary bosses are enhanced versions of the Warlord, Spider Queen and Necromancer. They replace the ordinary Bear King that day and drop 80 gold and 30 silver in addition to normal kill loot.
- **Every five days** choose among three randomly drawn upgrades. Cards range from Common to Mythic. Voting closes once everyone votes or after 60 seconds, whichever comes first. Shorter daylight periods shorten the vote. Plurality wins and ties favor the leftmost tied card, including when nobody votes. Solo choices apply immediately. Damage reduction caps at 35% per category and other bonuses at 60%. Supplies replace exhausted cards.
- **From night 2** the scout report identifies the faction 30 seconds before nightfall. The seven factions unlock progressively. Marked escorts have faction abilities. Use watchtowers against tunneling miners and keep ranged defenders near the keep for flyers.

Bosses arrive 18 seconds after dark. Bear Kings still appear on ordinary odd nights. A surviving night boss prevents a second one from spawning. Each first victory gives the whole team a 5 percentage point bonus up to the category cap. All unlocks reset on a new match.

| Night | Boss | Counterplay and special unlocks |
| --- | --- | --- |
| 5 | Bear King | Dash out of the slam, then punish the recovery after rockfall. |
| 10 | Goblin Warlord | Slow summons. Unlock the Hawkeye Lodge at Keep level 2. |
| 15 | Spider Queen | Leave web circles before they slow the group. |
| 20 | Necromancer | Eliminate the summoner before nearby enemies rise as shades. |
| 25 | Forge Colossus | Evade hammer blasts and parallel fire lanes. |
| 30 | Cinder Dragon | Protect the inner fortress from flight and fire. Unlock the Ember Tower at Keep level 3. |
| 40 | Storm Roc | Spread out for lightning and sidestep the beam. |
| 50 | Mountain Titan | Repair clustered walls after impacts. |
| 60 | Eclipse Knight | Dodge the fan and take shelter inside the ring. |
| 75 | Shadow Emperor | Defeat the hero doubles. Equip the Veil of dusk with H near the keep. |
| 90 | Void Serpent | Change distance for the ring and evade the draining petals. |
| 100 | World Devourer | Adapt to summons, webs and fire as its health falls. |
| 125 | Starbreaker | Alternate between spreading out, dodging diagonally and avoiding petals. |

After night 100, every fifth night cycles through the bosses with a random Haste, Armored or Fury modifier.

For a quick preview, open **F2**, choose day 15 with daylight and 25 seconds left, and apply. Open **K** for a vote, an event and the raid forecast. The Spider Queen follows 18 seconds into the night if no other boss is alive. Use an upgraded fortress for late-night tests.

## Wildlife and gathering

- **Hens** roam the courtyard. Click one within two tiles to collect two food. Each hen lays another egg after 60 seconds of game time.
- **Rabbits and deer** roam the wilderness and flee when heroes approach. Click a rabbit for four food or a deer for eight. Range is 1.5 tiles in melee mode and six in ranged mode. Walls block collection. Wildlife returns after two minutes and is ignored by auto-attacks.
- Food goes into shared storage. If there is only partial space, you receive only what fits. Full storage leaves the animal or egg available.
- **L → Workforce** assigns villagers to wood, gold, silver, water or food. Select villagers and right-click a resource to prioritize that spot. Workers gather from separate explored nodes and credit the team directly. They take twice the hero gathering time.
- Gatherers avoid visible danger, return when stores fill and start heading home 20 seconds before nightfall on the default clock. They resume at dawn. **Recall gatherers** keeps them home until **Resume daytime gathering** is selected. Manual orders replace automatic jobs. Choose **Local duties** to allow normal repairs and nearby production help.

The browser renders moving grass, trees, water, chimney smoke, insects and passing birds in `nature.js`. Wildlife positions and food rewards are simulated in `game.js`. The operating system's reduced-motion preference limits ambient animation.

### V68 kingdom evolution

Preview all three paths at the level 7 Keep. The winning vote changes the Keep, troops and defenses for everyone. Every class keeps its original **Z** ability and triggers a second effect within five tiles on the same cast.

| Kingdom | Appearance | Extra effect on Z |
| --- | --- | --- |
| Military | Steel battlements and crimson capes | War Cry gives heroes and soldiers +20% damage for 5 seconds. Repeat casts refresh the timer. |
| Merchant | Lanterns, green sashes and satchels | Emergency Works restores up to 75 HP each to the three buildings with the lowest health percentages. |
| Arcane | Floating crystals and violet mantles | Starfall deals 40 base damage to up to five nearby enemies. Damaged targets are slowed for 3 seconds. |

### V67 kingdom specializations

Stand within three tiles of a level 7 Keep and click it to vote. Once decided, use the building card in the Keep or press **B**. One exclusive building may stand at a time. It can be upgraded through level 7 or rebuilt after destruction.

| Path | Team effects | Exclusive building |
| --- | --- | --- |
| Military Empire | +25% soldier damage, +25% meal costs | War Bastion fires every 3 seconds at up to four enemies within 8 tiles. Each hit deals 50 base damage at level 1, plus 12 per upgrade. |
| Merchant Republic | +1 gold per kill, −10% soldier damage | Royal Mint earns 3 silver per farm within 5 tiles every 20 seconds, plus 1 per upgrade. Up to four farms count and storage limits apply. |
| Arcane Kingdom | Class cooldowns reduced by 4 seconds, −10% tower damage | Astral Spire reduces remaining Z cooldowns within 6 tiles every 8 seconds. Each pulse removes 1.5 seconds at level 1, plus 0.5 per upgrade. |

Existing saves with Fortress or Nature policies retain their bonuses. Use the solo practice URL `index.html?server=1&empire=1` to try the vote without saving.

### Late-game progression

Inspect a level 7 Keep to vote for a kingdom specialization. A majority settles the vote early. After 30 seconds a unique leader wins, and ties require a new vote. The decision lasts for the match. Upgrade warehouses for the higher costs through Keep 15, where Royal Decree restores 40% health on a two-minute cooldown.

Open H to spend personal skill points near the Keep. Team progression still unlocks relics through level 10. Individual heroes continue to level 50. Use Z for the class skill, 1 for the level 15 technique and 2 for the level 25 ultimate.

Open I and select Báu vật (Heirlooms) near the Keep. Unequip an item before giving it to a nearby teammate. At Keep 11 you can craft with 12 shards.

For a solo practice session open /index.html?server=1&empire=1 on the local server. This starts at Keep 7 and hero level 50 with spare equipment and supplies. Practice skips normal save loading and autosave.

### Castle-only opening

During Day 1, enemy hits cannot hurt your team or structures within 12 tiles of the keep. Wilderness patrols start at dusk. Extra resource clusters are available near the keep on new maps. The first three nights attack from one main front. Night patrols increase gradually, and the keep takes 65%, 35% and 15% less damage from enemy hits on Days 1, 2 and 3 respectively. Normal pressure resumes on Day 4. The first scheduled night boss arrives on Night 5. Exploration encounters remain active.

### V62 · Village priorities

Press **L** to set a shared priority. Any teammate can change it. New castle-only matches start on Balanced. In older saves, choose a priority to enroll idle villagers. Choose **Automatic** beside a worker to restore team control after a personal assignment.

- **Balanced** fills the lowest stocks relative to capacity, accounting for workers already assigned. Automatic gathering uses explored nodes within 12 tiles of the keep.
- **Construction** favors wood and gold. A managed villager within two tiles when you place a new farm, sawmill, outpost or training hall cuts its first production cycle by 25%.
- **Military** favors food, gold and silver.
- **Expansion** fills available slots at claimed mines within 24 tiles of the keep along safe routes of up to 32 steps, then favors silver and gold.
- **Emergency** recalls automatic workers for repairs and shelter. Use Recall gatherers to include manual gathering jobs.

Repairs interrupt automatic field gathering. A worker checks the keep first, then structures at or below 35% health. Local duties retain the existing repair and production behavior. Direct resource assignments and movement orders take precedence over team priorities.

### V63 · Scout-directed siege columns

From Day 10, scouts can report a concentration of archers, healers, tightly packed soldiers, towers, exposed farms or an unattended keep. Check **K → Scout report** for advice and **M** for the ★ wagon. Intercept the scout before it reports, stop the marked wagon before dusk or defeat the captain to prevent subsequent adapted columns. The sponsoring kingdom can still remember its ordinary specialist preference for two more days.

A successful report replaces the first five positions in each siege column. Watch for flanking raiders, wounds that block soldier healing for three seconds, artillery aimed at groups, tower breakers, farm raiders and a direct assault on the keep. Existing attack warnings and siege range limits still apply. Distant kingdoms stage their wagons for the final 22 steps of the route when the forecast opens.
