# Pinewatch

Pinewatch starts in Vietnamese. Use **EN** in the top right for English or **VI** to switch back. Each browser remembers its own choice, including in multiplayer rooms.

Pinewatch is a cooperative fortress survival game for desktop browsers. Gather supplies by day, build defenses and keep the central house alive at night. Play solo or share a fortress with up to eight players.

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

## V29 · Enemy kingdoms

Use **M** to trace colored lines from discovered settlements to their occupied mines. Open **K** to check defenders, territory and siege warnings. Goblins move faster and steal gold that can be recovered on defeat. Orcs break walls, undead revive once, demons burn buildings and the Ice Clan slows troops and heroes.

Starting on day 2, guarded settlements send expeditions to seize mines. Defeat the occupying guards to liberate a site. From day 4, expeditions can also target your mining buildings. A staffed enemy settlement with a mine can become a castle from day 7. Each mine strengthens new troops and increases siege pressure every fourth night. Destroy watchposts to stop relief troops, then defeat the defenders and destroy the settlement to free its mines.

## Upgrades and mining

Click a building to compare its current stats with the next level, see the team balance and check missing resources. Every two completed research projects (**U**) advance the age. Frontier, Bronze, Iron and Imperial allow levels 2, 3, 5 and 7 respectively. The Blacksmith stops at level 4. At level 5, choose a permanent Fire, Ice, Lightning, Marksman or Cannon path for each regular or variant archer tower.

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

Rooms use WebSockets with an HTTP event-stream fallback. A static host alone supports solo play. Online play requires the Node server. Rooms live in memory and disappear on server restart. A disconnected player has 30 seconds to reconnect in the same tab. Normal solo runs autosave in browser storage.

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

Follow the winding dirt roads from the four gates. Stone bridges and the wooden crossings already on the map are permanent. For a shortcut, choose **B → Economy → Bridge** and click a river near your hero or outpost. You need 30 wood and a clear landing on both sides. Enemies can destroy these bridges. Units on a collapsing bridge move to a bank.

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

Each player earns a point at team levels 2, 5 and 8 and for each captured banner, up to 12 points. Open **H → Hero talents** to spend points. Each talent has three ranks. Endurance adds one second of active time per rank. Focus reduces cooldown by one second per rank and stacks with Moonstone. Mastery adapts to the selected class. Refund all points for free at the keep when your skill is ready.

## Project layout

- `game.js` contains the simulation, calendar, developer settings and save logic.
- `client.js`, `index.html`, `art.js` and `night.js` handle controls, UI, rendering and lighting.
- `server.js` and `sync.js` handle rooms and synchronization.
- `assets.js` lists files served to browsers. Add new browser assets here so the build includes them.
- `build.js` creates the runnable distribution. `game.test.js` covers simulation behavior.

## Late-game balance

From night 9, scouts report a second attack on the raid panel and map. Defeat the captain in the first **28 seconds** to halve the reinforcements, rounded down. On every fifth night they take the flank. Otherwise they follow the main attack. Press **M** to check the direction and **G** to rally. Custom nights shorter than 48 seconds skip this attack.

Enemy health growth slows after day 8. The day-based melee damage bonus caps at 15. Larger parties gradually get fewer random attackers per additional player. After night 8 the last eight seconds of each night stop spawning scattered attackers. Existing enemies remain dangerous after dawn.

Run `npm run balance` to compare seeded solo, four-player and eight-player defenses. Each single-night scenario starts on night 101. The three-night scenario runs from night 99 through the end of night 101, with a farm, lodge, sawmill, workshop and chapel. The table counts destroyed structures under `lost`.

The benchmark uses stationary heroes with automatic attacks. Upgraded teams rally once each night. The `upgrades` column indicates how many upgrades were applied to the keep and starting towers. Higher settings also improve hero gear and add archers. At four upgrades the perimeter is reinforced. Setup grants simulate prior progress. The simulation gives no extra supplies during combat. These comparisons test combat and attrition, not the time needed to earn each upgrade.

## Fortress council and world events

Press **K** to see the active event, vote, review team bonuses and scout the next boss. The game keeps running while the council is open.

- **Every three days** an event runs until the next dawn. Watch for a blood moon, meteor shower, merchant, refugees, wolves, wildfire, bandits or fallen soldiers. Any living player can pay for the merchant, refugees or firefighting once from shared supplies.
- **Every five days** choose among three randomly drawn upgrades. Cards range from Common to Mythic. Voting closes once everyone votes or after 60 seconds, whichever comes first. Shorter daylight periods shorten the vote. Plurality wins and ties favor the leftmost tied card, including when nobody votes. Solo choices apply immediately. Damage reduction caps at 35% per category and other bonuses at 60%. Supplies replace exhausted cards.
- **From night 2** the scout report identifies the faction 30 seconds before nightfall. The seven factions unlock progressively. Marked escorts have faction abilities. Use watchtowers against tunneling miners and keep ranged defenders near the keep for flyers.

Bosses arrive 18 seconds after dark. Bear Kings still appear on ordinary odd nights. A surviving boss prevents a second one from spawning. Each first victory gives the whole team a 5 percentage point bonus up to the category cap. All unlocks reset on a new match.

| Night | Boss | Counterplay and special unlocks |
| --- | --- | --- |
| 5 | Bear King | Dash out of the slam, then punish the recovery after rockfall. |
| 10 | Goblin Warlord | Slow summons. Unlock the Hawkeye Lodge at Keep level 2. |
| 15 | Spider Queen | Leave web circles before they slow the group. |
| 20 | Necromancer | Eliminate the summoner before nearby enemies rise as shades. |
| 30 | Cinder Dragon | Protect the inner fortress from flight and fire. Unlock the Ember Tower at Keep level 3. |
| 50 | Mountain Titan | Repair clustered walls after impacts. |
| 75 | Shadow Emperor | Defeat the hero doubles. Equip the Veil of dusk with H near the keep. |
| 100 | World Devourer | Adapt to summons, webs and fire as its health falls. |

After night 100, every fifth night cycles through the bosses with a random Haste, Armored or Fury modifier.

For a quick preview, open **F2**, choose day 15 with daylight and 25 seconds left, and apply. Open **K** for a vote, an event and the raid forecast. The Spider Queen follows 18 seconds into the night if no other boss is alive. Use an upgraded fortress for late-night tests.

## Wildlife and gathering

- **Hens** roam the courtyard. Click one within two tiles to collect two food. Each hen lays another egg after 60 seconds of game time.
- **Rabbits and deer** roam the wilderness and flee when heroes approach. Click a rabbit for four food or a deer for eight. Range is 1.5 tiles in melee mode and six in ranged mode. Walls block collection. Wildlife returns after two minutes and is ignored by auto-attacks.
- Food goes into shared storage. If there is only partial space, you receive only what fits. Full storage leaves the animal or egg available.
- **L → Workforce** assigns villagers to wood, gold, silver, water or food. Select villagers and right-click a resource to prioritize that spot. Workers gather from separate explored nodes and credit the team directly. They take twice the hero gathering time.
- Gatherers avoid visible danger, return when stores fill and start heading home 20 seconds before nightfall on the default clock. They resume at dawn. **Recall gatherers** keeps them home until **Resume daytime gathering** is selected. Manual orders replace automatic jobs. Choose **Local duties** to allow normal repairs and nearby production help.

The browser renders moving grass, trees, water, chimney smoke, insects and passing birds in `nature.js`. Wildlife positions and food rewards are simulated in `game.js`. The operating system's reduced-motion preference limits ambient animation.
