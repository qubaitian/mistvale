# 雾岭战记 · Mistvale

《雾岭战记》是一款支持单人试玩和局域网联机的 3D 浏览器游戏。  
两个阵营在随机生成的山谷中争夺据点、护送矿车，也可能在半途结盟，共同抵御巨像。  
电脑会自动补齐空位，一个人也能体验 20 对 20 的战斗。  

## 快速启动

先安装 [Node.js](https://nodejs.org/) 22 或更高版本，并准备支持 WebGL 2 的浏览器。  
安装了 [Git](https://git-scm.com/) 的玩家可以在终端依次执行以下命令。  
如果已经下载并解压了源码，在项目目录打开终端，从 `npm ci` 开始即可。  

```sh
git clone https://github.com/qubaitian/mistvale.git
cd mistvale
npm ci
npm start
```

启动后，在浏览器打开 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。  
选择“开始远征”，选好剧本、阵营和英雄后点“进入战场”。  
游玩时请保持终端运行，结束后按 `Ctrl+C` 停止服务。  
下次在项目目录执行 `npm start` 即可重新启动。  

![苍松盟的铁卫和队友护送矿车离开营地](docs/gameplay.png)

### 实时查看和调整伤害

进入战场后按 `B` 或点击右上角的“伤害”打开面板。  
本机启动后，可以[直接用火枪手试伤害](http://127.0.0.1:4173/?damage)。  
单人局可实时修改普攻、技能、怪物伤害及加成和减伤比例。  
修改对本局双方生效，选择“保存到本机”可让后续单人局沿用。  
联机局只读。  
项目默认值在 [core/damage.json](core/damage.json)，计算公式在 [core/damage.js](core/damage.js)。  

### 局域网联机

在同一可信局域网内，由房主在安装好依赖的项目目录运行以下命令。  

```sh
npm run lan
```

所有玩家在浏览器中打开终端显示的同一个 `LAN` 地址，默认端口为 `4174`。  
房主选择“联机对战”，创建房间后把五位房间码告诉队友。  
其他玩家输入房间码，选择阵营和英雄，点击“加入房间”。  
房主可以直接开局，其他玩家也能中途加入。  

### 离线单人游玩

在安装好依赖的项目目录执行以下命令。  

```sh
npm run build
```

构建完成后，直接用浏览器打开 `dist/index.html`。  
这个文件包含单人游戏所需的全部资源，可以复制到其他电脑上离线游玩。  
运行 `npm start` 或 `npm run lan` 时也会自动生成这个文件。  

## 许可证

项目源码采用 [MIT 许可证](LICENSE)。  
标题字体使用 Ma Shan Zheng 的字符子集，遵循 [SIL Open Font License 1.1](assets/OFL.txt)。  
离线版内含项目、字体和 Three.js 的许可声明。  

## Run from source

Use Node.js 22 or later and a browser with WebGL 2.  
Run `npm ci` in the project folder to install dependencies.  
Run `npm start` and open [http://127.0.0.1:4173/](http://127.0.0.1:4173/).  
Use `npm run lan` to host a match on a trusted local network.  
Players open the same LAN address and join with a five-character room code.  
Use `npm run build` to create a standalone game at `dist/index.html`.  

Run `npm test` to check the simulation, models, and server.  
Run `npm run test:browser` to check desktop, touch, and multiplayer controls.  
The browser tests require Chrome or a Chromium installation from `npx playwright install chromium`.  

## Game design

Two factions pursue their goals in a shared world full of PvE adventures.  
Players can disrupt the other faction through combat or by changing the world around them.  
The current scenarios, scores, and time limits are for playtesting.  

## TERM

### Match and players

- A **match** is one session of play in a generated world.  
- A **faction** is a group of players on the same side of a match.  
- A **scenario** is the starting situation and set of possible outcomes for the factions in a match.  
- A **hero** is a character under one player's control.  
- **PvE** is play against creatures and hazards controlled by the game.  
- **PvP** is competition between players on opposing sides.  

### Combat

- **Base damage** is the amount of damage from one attack or skill before modifiers.  
- **Calculated damage** is base damage after bonuses, reductions, and immunity.  
- **Health lost** is the amount of health a hit actually removes.  
- The **damage panel** is an in-game view of damage settings, previews, and the player's recent hits.  

### Quests and cooperation

- A **quest** is a task with a clear condition for success.  
- A **quest type** is a group of quests with the same kind of success condition.  
- A **clue** is a piece of information about a quest, place, or event.  
- A **quest board** is a shared list of a faction's discoveries and requests for help.  
- A **response** is a player's offer to help with a specific quest.  

## Design tree

### Platform and art

- The game runs in a browser.  
- The camera looks down at low-poly 3D miniatures at an angle.  
- Terrain, buildings, and heroes share a consistent scale, materials, and lighting.  
- Players should recognize heroes and their abilities by their shape and movement at play distance.  
- Players should be able to tell themselves, allies, and enemies apart in a crowded battle.  

### Scenarios and the world

- The scenario gives each faction a reason to enter the region.  
- The generated world and player actions shape which events occur.  
- Those events can change the goals of each faction and the possible endings.  
- One faction might need to escape while the other holds a pass.  
- A tower defense scenario can leave long breaks between waves for quests.  
- Another scenario might take place in a contested region with no lanes, waves, or bases to defend.  
- Match length is still open.  
- We will revisit it once we know how each scenario plays.  

### Faction relations

- The game rules determine when two enemy factions become allies.  
- For example, a shared threat can trigger an alliance after a long fight.  
- Players cannot attack allies.  
- While allied, players from both factions can heal each other and share bonuses.  

### Faction outcomes

- The scenario sets the conditions for each faction to win or lose.  
- Some scenarios allow only one faction to win.  
- Others allow both factions to win or both to lose.  

### Personal rewards

- Each player earns separate rewards for personal adventures and contributions to their faction.  
- Players in the same faction can earn different rewards.  
- The same action can count toward both rewards.  
- Major personal adventures should usually benefit the whole faction.  
- A player can earn a large reward for helping their faction even if it loses.  

#### The treasure of the Lost Kingdom

A lone explorer might earn a fortune for finding the treasure of the Lost Kingdom.  
The discovery could also give the explorer's entire faction a powerful bonus during the match.  

#### The late caravan

A scout might find a safe pass in time for a caravan to escape.  
The faction might still lose if the caravan moves too slowly.  
The scout can still earn a large reward for finding the pass.  

### Progress during a match

- Each faction has one shared level.  
- When the faction gains a level, all its heroes gain that level together.  
- Each player chooses their own equipment and talents.  

For example, a scout exploring the forest gains levels alongside teammates fighting monsters.  

### Progress across matches

- Players can permanently unlock more ways to play.  
- Examples include new heroes, skill variants, and starting equipment options.  
- Players with different unlocks should start each match at roughly the same strength.  

### Map and luck

- A set of rules shapes the terrain of each new map.  
- Changes in terrain can make a familiar route unsafe or open a new path.  
- A lucky discovery can decide the outcome of a match.  
- For example, finding an ancient ruin can turn a loss into a win before the other faction can respond.  

### Shared discoveries

- Each faction automatically shares the quests and clues its players discover.  
- Fog of war hides unexplored terrain.  
- When one player explores an area, it appears on the map for everyone in that faction.  

### Quest board

- The in-game quest board shows the quests and clues the faction has discovered.  
- A player can ask for help with a specific quest on the board.  
- Other players in the faction can respond on the same board.  
- The player who asked for help can see who has responded.  
- Solo players can coordinate through the board without forming a party or using chat.  

### Local rules for PvP

- The terrain and local rules determine where enemies can interrupt a quest.  
- Some places can be safe from enemy players.  

For example, the main entrance to a tomb might seal behind the first group to enter.  
Enemies who discover a hidden passage could still reach the group inside.  

### Players and heroes

- A match might have two factions of 20 players each.  
- The factions can have different numbers of players.  
- A quest may draw a few players from one faction and many from the other.  
- Each player controls a hero from above.  
- Each hero has a distinct set of abilities.  
- Players can switch heroes during a match.  
- A fast hero might explore the map or hunt isolated enemies.  
- A ranged hero might rely on allies for protection in a large fight.  

### Quests and resources

- Quests use a small set of quest types.  
- Any hero can discover and complete quests available to their faction.  
- Hero abilities give players different ways to help.  

One mine can offer different quests across matches.  
These three quest types are a starting point.  

| Quest type | Success condition | Example at the mine |
| --- | --- | --- |
| Capture | Gain control of a location | Take the mine entrance |
| Escort | Get a group or a character to a destination safely | Bring the miners to the mine |
| Defend | Protect a target until an event ends | Keep the miners alive while they work |

Gathering timber or iron can give the whole faction a bonus.  

### Death and quest failure

- A player can fail a quest by dying during the attempt.  
- The player keeps their items if the attempt fails.  
- Keep quest rules separate from item rules where possible.  
- Avoid quests that require a player to carry or drop a special item.  

## ADR

### Use miniatures for a generated world

A few clear shapes can show the purpose of a building or the role of a hero.  
Consistent proportions and lighting help scenery fit together across different maps.  
Three.js provides 3D rendering and animation in the browser and saves us from building a WebGL renderer from scratch.  

### Allow live damage changes in solo matches

A solo player can try new damage values during combat.  
In multiplayer the server keeps the same rules for everyone in the room.  
Each hit retains its original calculation for comparison after an edit.  

### Keep the quest board simple

The last step on the quest board is a response to a request for help.  
This gives solo players a way to coordinate without a group leader.  
Players decide how to reach each other.  

### Keep quests open to every hero

Switching heroes lets players adapt as the situation changes.  
Requiring a particular hero for a quest would turn that choice into an obligation.  
A few familiar quest types let players recognize what to do even on a new map.  

### Share levels and reward individual effort

A player exploring the map should still be ready to fight alongside teammates.  
Personal rewards recognize useful work even when the faction loses.  

### Allow a lucky discovery to decide a match

A rare discovery gives a struggling faction a chance to win even when its opponents fight better.  
An unexpected ending can be memorable for both sides.  
