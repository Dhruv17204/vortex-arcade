// Vortex Arcade - Cinematic AAA Edition Game Catalog & 10 Universes
import { ArtworkEngine } from './artwork-engine.js';
import { CharacterRenderer } from './character-renderer.js';
import { NeonDrift } from './games/neon-drift.js';
import { SupercarRush } from './games/supercar-rush.js';
import { ImpossibleTrack } from './games/impossible-track.js';
import { JungleRunner } from './games/jungle-runner.js';
import { ZombieSurvival } from './games/zombie-survival.js';
import { SpaceBlaster } from './games/space-blaster.js';
import { BubbleShooter } from './games/bubble-shooter.js';
import { WaterSort } from './games/water-sort.js';
import { FootballStars } from './games/football-stars.js';
import { CricketSuperSix } from './games/cricket-super-six.js';
import { SkyJump } from './games/sky-jump.js';
import { RestaurantTycoon } from './games/restaurant-tycoon.js';
import { CityBuilderMini } from './games/city-builder-mini.js';
import { TowerDefenseKingdom } from './games/tower-defense-kingdom.js';
import { MonsterMergeArmy } from './games/monster-merge-army.js';
import { ChessOnline } from './games/chess-online.js';
import { BouncyRoyaleArena } from './games/bouncy-royale-arena.js';
import { FruitSlice } from './games/fruit-slice.js';
import { HelixDrop } from './games/helix-drop.js';
import { PianoTiles } from './games/piano-tiles.js';
import { KingdomOfEmberfall } from './games/kingdom-of-emberfall.js';
import { PrismBlocks } from './games/prism-blocks.js';
import { StarfallCommand } from './games/starfall-command.js';
import { JungleDashLegends } from './games/jungle-dash-legends.js';
import { ElementalDefense } from './games/elemental-defense.js';
import { VortexPartyRoyale } from './games/vortex-party-royale.js';
import { MotoTrials } from './games/moto-trials.js';
import { ShadowbladeChronicles } from './games/shadowblade-chronicles.js';
import { LostIslandExpedition } from './games/lost-island-expedition.js';
import { GravitySwitch } from './games/gravity-switch.js';
import { CrystalMatch } from './games/crystal-match.js';
import { StreetBasketballKings } from './games/street-basketball-kings.js';
import { TennisGrandRally } from './games/tennis-grand-rally.js';
import { NeonStrikeForce } from './games/neon-strike-force.js';
import { ArcticSurvivalUnit } from './games/arctic-survival-unit.js';
import { RoboJumpCity } from './games/robo-jump-city.js';
import { LavaLeap } from './games/lava-leap.js';
import { AirportManager } from './games/airport-manager.js';
import { DreamHotelEmpire } from './games/dream-hotel-empire.js';
import { FortressOfDawn } from './games/fortress-of-dawn.js';
import { GalacticCommander } from './games/galactic-commander.js';
import { MiniFootballRivals } from './games/mini-football-rivals.js';
import { RallyStorm } from './games/rally-storm.js';
import { DragonboundLegacy } from './games/dragonbound-legacy.js';
import { NumberForge } from './games/number-forge.js';
import { VolleyballBeachMasters } from './games/volleyball-beach-masters.js';
import { SniperAssassin } from './games/sniper-assassin.js';
import { CloudKingdomRunner } from './games/cloud-kingdom-runner.js';
import { FarmsteadValley } from './games/farmstead-valley.js';
import { ChessBlitz } from './games/chess-blitz.js';
import { KartClashOnline } from './games/kart-clash-online.js';
import { StackTowerRush } from './games/stack-tower-rush.js';
import { MidnightHighway } from './games/midnight-highway.js';
import { CrystalCaverns } from './games/crystal-caverns.js';
import { MirrorMaze } from './games/mirror-maze.js';
import { TableTennisTurbo } from './games/table-tennis-turbo.js';
import { AlienSwarmDefense } from './games/alien-swarm-defense.js';
import { NeonParkour } from './games/neon-parkour.js';
import { SupermarketEmpire } from './games/supermarket-empire.js';
import { EmpireOfIslands } from './games/empire-of-islands.js';
import { BattleBlocks } from './games/battle-blocks.js';
import { CoinCatcher } from './games/coin-catcher.js';
import { DriftDistrict } from './games/drift-district.js';
import { PiratesLastHorizon } from './games/pirates-last-horizon.js';
import { CircuitMaster } from './games/circuit-master.js';
import { BadmintonBlitz } from './games/badminton-blitz.js';
import { RobotWarzone } from './games/robot-warzone.js';
import { ForestSpriteQuest } from './games/forest-sprite-quest.js';
import { SpaceColonyArchitect } from './games/space-colony-architect.js';
import { CastleSiegeArchitect } from './games/castle-siege-architect.js';
import { BubbleBattleClub } from './games/bubble-battle-club.js';
import { ColorSwitchGalaxy } from './games/color-switch-galaxy.js';
import { DesertVelocity } from './games/desert-velocity.js';
import { SkyKingdoms } from './games/sky-kingdoms.js';
import { ColorFlow } from './games/color-flow.js';
import { RugbyClash } from './games/rugby-clash.js';
import { JungleRecon } from './games/jungle-recon.js';
import { PirateJumpAdventure } from './games/pirate-jump-adventure.js';
import { CarWorkshopTycoon } from './games/car-workshop-tycoon.js';
import { DesertKingdomWars } from './games/desert-kingdom-wars.js';
import { PixelPaintParty } from './games/pixel-paint-party.js';
import { EndlessSkateDash } from './games/endless-skate-dash.js';
import { FormulaApex } from './games/formula-apex.js';
import { TheLastGuardian } from './games/the-last-guardian.js';
import { OrbitalPuzzle } from './games/orbital-puzzle.js';
import { IceHockeyRush } from './games/ice-hockey-rush.js';
import { DeepSeaSurvival } from './games/deep-sea-survival.js';
import { IceboundEscape } from './games/icebound-escape.js';
import { ZooLifeManager } from './games/zoo-life-manager.js';
import { RobotTowerDefense } from './games/robot-tower-defense.js';
import { TreasureHuntSquad } from './games/treasure-hunt-squad.js';
import { MagnetMaster } from './games/magnet-master.js';
import { CyberKartLegends } from './games/cyber-kart-legends.js';
import { DesertPharaoh } from './games/desert-pharaoh.js';
import { ShapeArchitect } from './games/shape-architect.js';
import { GolfLegends } from './games/golf-legends.js';
import { LastShelter } from './games/last-shelter.js';
import { RocketBootsHero } from './games/rocket-boots-hero.js';
import { ThemeParkCreator } from './games/theme-park-creator.js';
import { VikingFrontier } from './games/viking-frontier.js';
import { ArenaDodgeMasters } from './games/arena-dodge-masters.js';
import { FireworkFestival } from './games/firework-festival.js';
import { MonsterTruckMayhem } from './games/monster-truck-mayhem.js';
import { IronwoodRangers } from './games/ironwood-rangers.js';
import { MagneticLogic } from './games/magnetic-logic.js';
import { MiniGolfAdventure } from './games/mini-golf-adventure.js';
import { PhantomOps } from './games/phantom-ops.js';
import { ShadowRunner } from './games/shadow-runner.js';
import { HospitalDirector } from './games/hospital-director.js';
import { CrystalKingdomTactics } from './games/crystal-kingdom-tactics.js';
import { RocketBallLeague } from './games/rocket-ball-league.js';
import { BalloonPopWorld } from './games/balloon-pop-world.js';
import { SnowlineRally } from './games/snowline-rally.js';
import { MoonlightSamurai } from './games/moonlight-samurai.js';
import { TheHiddenKey } from './games/the-hidden-key.js';
import { BoxingChampions } from './games/boxing-champions.js';
import { MutantFrontier } from './games/mutant-frontier.js';
import { CrystalCavernDash } from './games/crystal-cavern-dash.js';
import { RailwayNetworkBuilder } from './games/railway-network-builder.js';
import { PirateFleetCommand } from './games/pirate-fleet-command.js';
import { MiniGolfRivals } from './games/mini-golf-rivals.js';
import { JellyJump } from './games/jelly-jump.js';
import { StreetBikeChampionship } from './games/street-bike-championship.js';
import { LostCivilization } from './games/lost-civilization.js';
import { ClockworkPuzzlebox } from './games/clockwork-puzzlebox.js';
import { MartialArtsTournament } from './games/martial-arts-tournament.js';
import { TowerSniper } from './games/tower-sniper.js';
import { MiniKnightQuest } from './games/mini-knight-quest.js';
import { PortAuthorityTycoon } from './games/port-authority-tycoon.js';
import { CyberGridDefense } from './games/cyber-grid-defense.js';
import { TowerBuildersParty } from './games/tower-builders-party.js';
import { LightRunner } from './games/light-runner.js';
import { TurboTaxiCity } from './games/turbo-taxi-city.js';
import { StormbreakerIsland } from './games/stormbreaker-island.js';
import { WordExpedition } from './games/word-expedition.js';
import { SkateparkLegends } from './games/skatepark-legends.js';
import { MechAssaultArena } from './games/mech-assault-arena.js';
import { SpaceHopper } from './games/space-hopper.js';
import { CoffeeHouseStory } from './games/coffee-house-story.js';
import { AncientRomeStrategy } from './games/ancient-rome-strategy.js';
import { SurvivalIslandCrew } from './games/survival-island-crew.js';
import { CandyConveyor } from './games/candy-conveyor.js';
import { OffroadExpedition } from './games/offroad-expedition.js';
import { ArcaneAcademy } from './games/arcane-academy.js';
import { SudokuGalaxy } from './games/sudoku-galaxy.js';
import { BmxStreetTrials } from './games/bmx-street-trials.js';
import { BiohazardEscape } from './games/biohazard-escape.js';
import { CandyCastleRun } from './games/candy-castle-run.js';
import { FashionStudioManager } from './games/fashion-studio-manager.js';
import { DragonTowerDefense } from './games/dragon-tower-defense.js';
import { RacingDroneRivals } from './games/racing-drone-rivals.js';
import { TinyFishingQuest } from './games/tiny-fishing-quest.js';
import { SkyrailRacers } from './games/skyrail-racers.js';
import { ClockworkKingdom } from './games/clockwork-kingdom.js';
import { PipeflowEngineer } from './games/pipeflow-engineer.js';
import { SnowboardSummit } from './games/snowboard-summit.js';
import { OceanPredator } from './games/ocean-predator.js';
import { RooftopNinjaSprint } from './games/rooftop-ninja-sprint.js';
import { WildlifeSanctuary } from './games/wildlife-sanctuary.js';
import { SpaceColonyWars } from './games/space-colony-wars.js';
import { WordDuelArena } from './games/word-duel-arena.js';
import { PocketBowling } from './games/pocket-bowling.js';
import { CanyonSpeedrun } from './games/canyon-speedrun.js';
import { WildFrontier } from './games/wild-frontier.js';
import { LaserLabyrinth } from './games/laser-labyrinth.js';
import { SkiAlpineChallenge } from './games/ski-alpine-challenge.js';
import { StormbaseDefense } from './games/stormbase-defense.js';
import { DinoValleyRunner } from './games/dino-valley-runner.js';
import { HotelIslandEscape } from './games/hotel-island-escape.js';
import { SamuraiShogunate } from './games/samurai-shogunate.js';
import { RhythmBattleParty } from './games/rhythm-battle-party.js';
import { MiniGolfFlick } from './games/mini-golf-flick.js';
import { OceanDriveGt } from './games/ocean-drive-gt.js';
import { FrostfangValley } from './games/frostfang-valley.js';
import { TangramUniverse } from './games/tangram-universe.js';
import { ArcheryMasters } from './games/archery-masters.js';
import { SpaceMarineOutpost } from './games/space-marine-outpost.js';
import { WindmillVillageDash } from './games/windmill-village-dash.js';
import { LogisticsEmpire } from './games/logistics-empire.js';
import { JungleTribeCommander } from './games/jungle-tribe-commander.js';
import { NinjaTagArena } from './games/ninja-tag-arena.js';
import { DrumBeatHero } from './games/drum-beat-hero.js';
import { NitroPursuit } from './games/nitro-pursuit.js';
import { GhostLantern } from './games/ghost-lantern.js';
import { MemoryGarden } from './games/memory-garden.js';
import { DartsChampionship } from './games/darts-championship.js';
import { ToxicWasteland } from './games/toxic-wasteland.js';
import { RobotFactoryEscape } from './games/robot-factory-escape.js';
import { ConstructionMaster } from './games/construction-master.js';
import { ElementalChess } from './games/elemental-chess.js';
import { PaintballPlayground } from './games/paintball-playground.js';
import { FruitMergeFactory } from './games/fruit-merge-factory.js';

export const GAMES = [
  // RACING
  {
    id: 'neon-drift',
    title: 'Neon Drift: Apex Circuit',
    category: 'racing',
    categoryLabel: '🏎️ Apex Drift Racing',
    rating: '4.98',
    plays: '142.5K',
    badge: 'AAA SPOTLIGHT',
    badgeClass: 'gold',
    gridSpan: 'col-8',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: NeonDrift,
    desc: 'Cinematic highway drift racing. Master counter-steering, handbrake apex clipping, and dynamic tire burnout smoke across 30 world stages.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift');
    }
  },
  {
    id: 'supercar-rush',
    title: 'Supercar Rush: Autobahn',
    category: 'racing',
    categoryLabel: '🏎️ Hypercar Rush',
    rating: '4.95',
    plays: '118.2K',
    badge: 'HOT',
    badgeClass: 'hot',
    gridSpan: 'col-4',
    glow: 'rgba(120, 184, 255, 0.4)',
    engine: SupercarRush,
    desc: 'High-speed multi-lane traffic racing. Engage nitro boost, weave through rush hour traffic, and rack up near-miss combos.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'supercar-rush');
    }
  },
  {
    id: 'impossible-track',
    title: 'Impossible Track: Stunt Skyway',
    category: 'racing',
    categoryLabel: '🏎️ Skyway Stunt Coaster',
    rating: '4.92',
    plays: '95.4K',
    badge: 'NEW',
    badgeClass: 'ice',
    gridSpan: 'col-4',
    glow: 'rgba(224, 82, 82, 0.4)',
    engine: ImpossibleTrack,
    desc: 'High-altitude skyway track racing. Navigate 5,000-meter drops, boost ramps, and banking turns without falling into the abyss.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'impossible-track');
    }
  },

  // ACTION & SURVIVAL
  {
    id: 'jungle-runner',
    title: 'Jungle Runner: Aztec Temple',
    category: 'action',
    categoryLabel: '🏃 Aztec Ruins Parkour',
    rating: '4.96',
    plays: '132.8K',
    badge: 'FEATURED',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: JungleRunner,
    desc: 'Ancient temple ruins parkour. Leap over spike traps, slide under giant jungle roots, and recover golden idols across 30 perilous stages.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'jungle-runner');
    }
  },
  {
    id: 'zombie-survival',
    title: 'Zombie Survival: Outbreak',
    category: 'action',
    categoryLabel: '🧟 Barricade Defense',
    rating: '4.97',
    plays: '154.1K',
    badge: 'HOT',
    badgeClass: 'hot',
    gridSpan: 'col-4',
    glow: 'rgba(168, 85, 247, 0.4)',
    engine: ZombieSurvival,
    desc: 'Tactical night barricade defense against relentless zombie hordes. Aim service shotguns, assault rifles, and hold the line across 30 waves.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'zombie-survival');
    }
  },
  {
    id: 'space-blaster',
    title: 'Space Blaster: Dreadnought',
    category: 'action',
    categoryLabel: '🚀 Cosmic Assault',
    rating: '4.93',
    plays: '88.6K',
    badge: 'NEW',
    badgeClass: 'ice',
    gridSpan: 'col-4',
    glow: 'rgba(120, 184, 255, 0.4)',
    engine: SpaceBlaster,
    desc: 'Top-down cosmic starfighter assault. Deploy twin cyan plasma cannons, defensive energy shields, and tactical EMP smart bombs.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'space-blaster');
    }
  },

  // PUZZLE & BRAIN
  {
    id: 'bubble-shooter',
    title: 'Bubble Shooter Deluxe',
    category: 'puzzle',
    categoryLabel: '🔮 Hexagonal Matcher',
    rating: '4.94',
    plays: '109.3K',
    badge: 'POPULAR',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: BubbleShooter,
    desc: 'Precision rotating cannon bubble matching. Aim trajectory bank shots, trigger cascading cluster pops, and clear the descending ceiling.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'bubble-shooter');
    }
  },
  {
    id: 'water-sort',
    title: 'Water Sort: Lab Chemistry',
    category: 'puzzle',
    categoryLabel: '🧪 Color Fluid Sort',
    rating: '4.95',
    plays: '98.7K',
    badge: 'HOT',
    badgeClass: 'ice',
    gridSpan: 'col-4',
    glow: 'rgba(56, 189, 248, 0.4)',
    engine: WaterSort,
    desc: 'Laboratory test-tube fluid color sorting. Pour colorful liquids between test tubes until all colors are purified across 30 chemical stages.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'water-sort');
    }
  },

  // SPORTS & COMPETITION
  {
    id: 'football-stars',
    title: 'Football Stars: Free Kick Pro',
    category: 'sports',
    categoryLabel: '⚽ 3D Championship Shootout',
    rating: '4.98',
    plays: '162.4K',
    badge: 'HOT',
    badgeClass: 'gold',
    gridSpan: 'col-8',
    glow: 'rgba(16, 185, 129, 0.4)',
    engine: FootballStars,
    desc: 'Authentic 3D championship penalty & free kick shootout. Apply ball trajectory swerve, beat the reactive AI goalkeeper, and score in top corners.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'football-stars');
    }
  },
  {
    id: 'cricket-super-six',
    title: 'Cricket Super Six',
    category: 'sports',
    categoryLabel: '🏏 Stadium Batting Simulator',
    rating: '4.97',
    plays: '141.2K',
    badge: 'PREMIERE',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: CricketSuperSix,
    desc: 'Stadium floodlight cricket batting simulator. Time your stroke to perfection and smash towering sixes out of the grandstand in super overs.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'cricket-super-six');
    }
  },

  // PLATFORMER & RUNNER
  {
    id: 'sky-jump',
    title: 'Sky Jump: Cloud Ascent',
    category: 'platformer',
    categoryLabel: '☁️ Vertical Spring Jumper',
    rating: '4.91',
    plays: '84.6K',
    badge: 'POPULAR',
    badgeClass: 'ice',
    gridSpan: 'col-4',
    glow: 'rgba(120, 184, 255, 0.4)',
    engine: SkyJump,
    desc: 'Vertical platforming through the clouds. Leap across bouncy springs, moving platforms, and reach record altitudes across 30 skyway tiers.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jump');
    }
  },

  // SIMULATION & MANAGEMENT
  {
    id: 'restaurant-tycoon',
    title: 'Restaurant Tycoon: Fast Diner',
    category: 'simulation',
    categoryLabel: '🍔 Culinary Diner Tycoon',
    rating: '4.95',
    plays: '112.9K',
    badge: 'HOT',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: RestaurantTycoon,
    desc: 'Fast-paced restaurant diner management. Grill burger patties, assemble orders, pour soda, and satisfy impatient customers to expand your empire.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'restaurant-tycoon');
    }
  },
  {
    id: 'city-builder-mini',
    title: 'City Builder: Metropolis',
    category: 'simulation',
    categoryLabel: '🏙️ Isometric Urban Planning',
    rating: '4.96',
    plays: '124.3K',
    badge: 'FEATURED',
    badgeClass: 'ice',
    gridSpan: 'col-4',
    glow: 'rgba(56, 189, 248, 0.4)',
    engine: CityBuilderMini,
    desc: 'Isometric urban planning simulation. Zone residential neighborhoods, commercial districts, industrial factories, and collect tax revenue.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'city-builder-mini');
    }
  },

  // STRATEGY & TOWER DEFENSE
  {
    id: 'tower-defense-kingdom',
    title: 'Tower Defense: Kingdom Guard',
    category: 'strategy',
    categoryLabel: '🏰 Medieval Lane Defense',
    rating: '4.97',
    plays: '136.7K',
    badge: 'HOT',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: TowerDefenseKingdom,
    desc: 'Strategic medieval lane defense. Deploy Archer Towers, Cannon Blast Towers, and Frost Mages to halt encroaching monster waves.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'tower-defense-kingdom');
    }
  },
  {
    id: 'monster-merge-army',
    title: 'Monster Merge: Tactical Legion',
    category: 'strategy',
    categoryLabel: '⚔️ Tactical Grid Merge',
    rating: '4.94',
    plays: '103.1K',
    badge: 'NEW',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: MonsterMergeArmy,
    desc: 'Tactical grid merge strategy. Merge squires into armored knights and dragon riders, deploy your formations, and conquer enemy waves.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'monster-merge-army');
    }
  },

  // MULTIPLAYER & PARTY
  {
    id: 'chess-online',
    title: 'Chess Online: Grandmaster',
    category: 'multiplayer',
    categoryLabel: '♟️ Staunton Wooden Chess',
    rating: '4.99',
    plays: '175.8K',
    badge: 'MASTERPIECE',
    badgeClass: 'gold',
    gridSpan: 'col-8',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: ChessOnline,
    desc: 'Authentic handcrafted maple and walnut wooden Staunton chess. Supports 2-player local pass-and-play and tactical Grandmaster AI.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'chess-online');
    }
  },
  {
    id: 'bouncy-royale-arena',
    title: 'Bouncy Royale Arena',
    category: 'multiplayer',
    categoryLabel: '🏃 Physics Knockout Race',
    rating: '4.96',
    plays: '148.4K',
    badge: 'HOT',
    badgeClass: 'hot',
    gridSpan: 'col-4',
    glow: 'rgba(224, 82, 82, 0.4)',
    engine: BouncyRoyaleArena,
    desc: 'Physics knockout obstacle course. Dodge giant rotating sweeping beams, spring-leap over hurdles, and outrace rival acrobats to qualify.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'bouncy-royale-arena');
    }
  },

  // CASUAL & ARCADE
  {
    id: 'fruit-slice',
    title: 'Fruit Slice: Blade Master',
    category: 'arcade',
    categoryLabel: '🍉 Kinetic Blade Slicing',
    rating: '4.98',
    plays: '168.9K',
    badge: 'CLASSIC',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: FruitSlice,
    desc: 'Kinetic blade fruit slicing. Swipe mouse or touchscreen with razor-sharp blade trails, slice flying watermelons and kiwis, avoid bombs.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice');
    }
  },
  {
    id: 'helix-drop',
    title: 'Helix Drop 3D',
    category: 'arcade',
    categoryLabel: '🌀 3D Spiral Tower Drop',
    rating: '4.93',
    plays: '104.2K',
    badge: 'POPULAR',
    badgeClass: 'ice',
    gridSpan: 'col-4',
    glow: 'rgba(120, 184, 255, 0.4)',
    engine: HelixDrop,
    desc: '3D rotating spiral helix cylinder drop. Rotate the pillar to drop the bouncing ball through open gaps while avoiding forbidden red hazard zones.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'helix-drop');
    }
  },
  {
    id: 'piano-tiles',
    title: 'Piano Tiles: Virtuoso',
    category: 'arcade',
    categoryLabel: '🎹 High-Speed Rhythm Tapper',
    rating: '4.97',
    plays: '159.3K',
    badge: 'HYPER',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(214, 168, 95, 0.4)',
    engine: PianoTiles,
    desc: 'Musical rhythm tapping on descending black keys. Tap D, F, J, K in sync with acoustic piano melodies under escalating tempos across 30 stages.',
    drawArtwork(ctx, w, h) {
      ArtworkEngine.drawGameCover(ctx, w, h, 'piano-tiles');
    }
  },
  {
    id: 'kingdom-of-emberfall',
    title: 'Kingdom of Emberfall',
    category: 'action',
    categoryLabel: '⚔️ Fantasy Action RPG',
    badge: 'FLAGSHIP',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(245, 158, 11, 0.4)',
    engine: KingdomOfEmberfall,
    desc: 'Explore a fantasy kingdom, defeat ancient creatures and recover magical relics across 30 stages.',
    drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'jungle-runner'); }
  },
  {
    id: 'prism-blocks',
    title: 'Prism Blocks',
    category: 'puzzle',
    categoryLabel: '💎 Tactical Polyomino Puzzle',
    badge: 'FLAGSHIP',
    badgeClass: 'ice',
    gridSpan: 'col-4',
    glow: 'rgba(56, 189, 248, 0.4)',
    engine: PrismBlocks,
    desc: 'Arrange colorful geometric blocks to complete increasingly complex puzzle boards across 30 stages.',
    drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'water-sort'); }
  },
  {
    id: 'starfall-command',
    title: 'Starfall Command',
    category: 'shooting',
    categoryLabel: '🚀 Orbital Colony Defense',
    badge: 'FLAGSHIP',
    badgeClass: 'hot',
    gridSpan: 'col-4',
    glow: 'rgba(56, 189, 248, 0.4)',
    engine: StarfallCommand,
    desc: 'Defend a space colony against alien waves using tactical weapons and upgrade systems across 30 sectors.',
    drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'space-blaster'); }
  },
  {
    id: 'skybound-runner',
    title: 'Skybound Runner',
    category: 'platformer',
    categoryLabel: '☁️ Aerial Sky Platformer',
    badge: 'FLAGSHIP',
    badgeClass: 'ice',
    gridSpan: 'col-4',
    glow: 'rgba(56, 189, 248, 0.4)',
    engine: SkyJump,
    desc: 'Sprint through floating islands with jumping, sliding and aerial movement across 30 altitude stages.',
    drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jump'); }
  },
  {
    id: 'jungle-dash-legends',
    title: 'Jungle Dash Legends',
    category: 'platformer',
    categoryLabel: '🌴 Rainforest Action Platformer',
    badge: 'FLAGSHIP',
    badgeClass: 'gold',
    gridSpan: 'col-4',
    glow: 'rgba(34, 197, 94, 0.4)',
    engine: JungleDashLegends,
    desc: 'Run through dense jungles while avoiding traps and collecting ancient artifacts across 30 stages.',
    drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'jungle-runner'); }
  },
  {
    id: 'elemental-defense',
    title: 'Elemental Defense',
    category: 'strategy',
    categoryLabel: '⚡ Elemental Synergy TD',
    badge: 'FLAGSHIP',
    badgeClass: 'ice',
    gridSpan: 'col-4',
    glow: 'rgba(168, 85, 247, 0.4)',
    engine: ElementalDefense,
    desc: 'Combine elemental towers to stop enemies with different resistances across 30 sanctuary maps.',
    drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'tower-defense-kingdom'); }
  },
  {
    id: 'vortex-party-royale',
    title: 'Vortex Party Royale',
    category: 'multiplayer',
    categoryLabel: '👑 Rotating Party Minigames',
    badge: 'FLAGSHIP',
    badgeClass: 'hot',
    gridSpan: 'col-4',
    glow: 'rgba(244, 114, 182, 0.4)',
    engine: VortexPartyRoyale,
    desc: 'Play rotating party challenges featuring movement, reflex and teamwork games across 30 rounds.',
    drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'bouncy-royale-arena'); }
  },
  { id: 'moto-trials', title: 'Moto X: Thunder Trails', category: 'racing', categoryLabel: '🏍️ Off-Road Trials', badge: 'BATCH 1', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.4)', engine: MotoTrials, desc: 'Ride powerful motorcycles through mountainous terrain, balancing speed and jumps.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'impossible-track'); } },
  { id: 'shadowblade-chronicles', title: 'Shadowblade Chronicles', category: 'action', categoryLabel: '🥷 Stealth Action', badge: 'BATCH 1', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: ShadowbladeChronicles, desc: 'Complete stealth missions across moonlit courtyards avoiding sentry cones.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'jungle-runner'); } },
  { id: 'lost-island-expedition', title: 'Lost Island Expedition', category: 'action', categoryLabel: '🏝️ Island Adventure', badge: 'BATCH 1', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: LostIslandExpedition, desc: 'Explore an uncharted tropical island with wildlife, compass shards, and ruins.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'jungle-runner'); } },
  { id: 'gravity-switch', title: 'Gravity Switch', category: 'puzzle', categoryLabel: '🧲 Physics Puzzle', badge: 'BATCH 1', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: GravitySwitch, desc: 'Rotate gravity to guide a core sphere through obstacle puzzles.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'water-sort'); } },
  { id: 'crystal-match', title: 'Crystal Match', category: 'puzzle', categoryLabel: '💎 Match-3 Vault', badge: 'BATCH 1', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(168, 85, 247, 0.4)', engine: CrystalMatch, desc: 'Match magical crystals while activating chain reactions across 30 stages.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'water-sort'); } },
  { id: 'street-basketball-kings', title: 'Street Basketball Kings', category: 'sports', categoryLabel: '🏀 Urban Streetball', badge: 'BATCH 1', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(249, 115, 22, 0.4)', engine: StreetBasketballKings, desc: 'Compete on urban courts with dribbling and timed jump shots.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'football-stars'); } },
  { id: 'tennis-grand-rally', title: 'Tennis Grand Rally', category: 'sports', categoryLabel: '🎾 Grand Slam Tennis', badge: 'BATCH 1', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: TennisGrandRally, desc: 'Play competitive singles matches across clay, grass and hard courts.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cricket-super-six'); } },
  { id: 'neon-strike-force', title: 'Neon Strike Force', category: 'shooting', categoryLabel: '🎯 Tactical Shooter', badge: 'BATCH 1', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: NeonStrikeForce, desc: 'Complete futuristic tactical missions across urban cyber plazas.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'space-blaster'); } },
  { id: 'arctic-survival-unit', title: 'Arctic Survival Unit', category: 'shooting', categoryLabel: '❄️ Tundra Survival', badge: 'BATCH 1', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: ArcticSurvivalUnit, desc: 'Survive freezing wilderness with campfires, timber gathering and wildlife defense.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'zombie-survival'); } },
  { id: 'robo-jump-city', title: 'Robo Jump City', category: 'platformer', categoryLabel: '🤖 Skyline Platformer', badge: 'BATCH 1', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(96, 165, 250, 0.4)', engine: RoboJumpCity, desc: 'Guide a small robot across futuristic skyline platforms with precision jumping.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jump'); } },
  { id: 'lava-leap', title: 'Lava Leap', category: 'platformer', categoryLabel: '🌋 Volcanic Ascent', badge: 'BATCH 1', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(249, 115, 22, 0.4)', engine: LavaLeap, desc: 'Escape rising lava through vertical volcanic ledges across 30 stages.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jump'); } },
  { id: 'airport-manager', title: 'Airport Manager', category: 'simulation', categoryLabel: '✈️ Airfield Operations', badge: 'BATCH 1', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: AirportManager, desc: 'Operate terminals, manage aircraft gates and clear departures.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'city-builder-mini'); } },
  { id: 'dream-hotel-empire', title: 'Dream Hotel Empire', category: 'simulation', categoryLabel: '🏨 Resort Tycoon', badge: 'BATCH 1', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.4)', engine: DreamHotelEmpire, desc: 'Manage resort suites, guest check-ins and housekeeping across 30 seasons.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'restaurant-tycoon'); } },
  { id: 'fortress-of-dawn', title: 'Fortress of Dawn', category: 'strategy', categoryLabel: '🏰 Bastion Siege TD', badge: 'BATCH 1', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.4)', engine: FortressOfDawn, desc: 'Construct ballista turrets and protect a settlement against coordinated sieges.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'tower-defense-kingdom'); } },
  { id: 'galactic-commander', title: 'Galactic Commander', category: 'strategy', categoryLabel: '🛸 Fleet Tactics', badge: 'BATCH 1', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: GalacticCommander, desc: 'Lead a space fleet through strategic battles and planetary missions.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'space-blaster'); } },
  { id: 'mini-football-rivals', title: 'Mini Football Rivals', category: 'multiplayer', categoryLabel: '⚽ Mini-Pitch Duels', badge: 'BATCH 1', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: MiniFootballRivals, desc: 'Compete in fast-paced mini-pitch football matches against rival AI.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'football-stars'); } },
  { id: 'rally-storm', title: 'Rally Storm', category: 'racing', categoryLabel: '🏎️ Dirt Rally', badge: 'BATCH 2A', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.4)', engine: RallyStorm, desc: 'Race rally cars across muddy forests and alpine dirt stages.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'supercar-rush'); } },
  { id: 'dragonbound-legacy', title: 'Dragonbound Legacy', category: 'action', categoryLabel: '🐉 Dragon Action', badge: 'BATCH 2A', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.4)', engine: DragonboundLegacy, desc: 'Fly a young dragon over highland peaks and battle mythical beasts.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'jungle-runner'); } },
  { id: 'number-forge', title: 'Number Forge', category: 'puzzle', categoryLabel: '🔢 Tile Forge', badge: 'BATCH 2A', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: NumberForge, desc: 'Combine numerical tiles to reach target values using strategic moves.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'water-sort'); } },
  { id: 'volleyball-beach-masters', title: 'Volleyball Beach Masters', category: 'sports', categoryLabel: '🏐 Beach Volleyball', badge: 'BATCH 2A', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.4)', engine: VolleyballBeachMasters, desc: 'Compete in beach volleyball with jumping spikes and serves.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'football-stars'); } },
  { id: 'desert-sniper-mission', title: 'Desert Sniper Mission', category: 'shooting', categoryLabel: '🎯 Precision Sniper', badge: 'BATCH 2A', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.4)', engine: SniperAssassin, desc: 'Complete precision shooting missions across desert outposts.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'zombie-survival'); } },
  { id: 'cloud-kingdom-runner', title: 'Cloud Kingdom Runner', category: 'platformer', categoryLabel: '☁️ Sky Platformer', badge: 'BATCH 2A', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: CloudKingdomRunner, desc: 'Explore colorful cloud platforms with floating islands.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jump'); } },
  { id: 'farmstead-valley', title: 'Farmstead Valley', category: 'simulation', categoryLabel: '🌾 Valley Farm Sim', badge: 'BATCH 2A', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: FarmsteadValley, desc: 'Grow crops and manage an agricultural valley estate.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'restaurant-tycoon'); } },
  { id: 'mini-chess-arena', title: 'Mini Chess Arena', category: 'strategy', categoryLabel: '♟️ Tactical Chess', badge: 'BATCH 2A', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(148, 163, 184, 0.4)', engine: ChessBlitz, desc: 'Play tactical chess against adaptive opponents.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'chess-online'); } },
  { id: 'kart-clash-online', title: 'Kart Clash Online', category: 'multiplayer', categoryLabel: '🏎️ Kart Arena (AI)', badge: 'BATCH 2A', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: KartClashOnline, desc: 'Race compact karts across tracks with item boosts.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'bouncy-royale-arena'); } },
  { id: 'stack-tower-rush', title: 'Stack Tower Rush', category: 'arcade', categoryLabel: '🏗️ Tower Stacker', badge: 'BATCH 2A', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(244, 114, 182, 0.4)', engine: StackTowerRush, desc: 'Build the tallest possible tower by accurately stacking moving blocks.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'helix-drop'); } },
  { id: 'midnight-highway', title: 'Midnight Highway', category: 'racing', categoryLabel: '🌙 Night Escape', badge: 'BATCH 2B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: MidnightHighway, desc: 'Escape the city at night while avoiding traffic and roadblocks.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'supercar-rush'); } },
  { id: 'crystal-caverns', title: 'Crystal Caverns', category: 'action', categoryLabel: '💎 Cavern Action', badge: 'BATCH 2B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(168, 85, 247, 0.4)', engine: CrystalCaverns, desc: 'Discover underground worlds filled with glowing crystals and golems.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'jungle-runner'); } },
  { id: 'mirror-maze', title: 'Mirror Maze', category: 'puzzle', categoryLabel: '🔦 Laser Optics', badge: 'BATCH 2B', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.4)', engine: MirrorMaze, desc: 'Direct light beams through rotating mirrors to activate mechanisms.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'water-sort'); } },
  { id: 'table-tennis-turbo', title: 'Table Tennis Turbo', category: 'sports', categoryLabel: '🏓 Spin Ping-Pong', badge: 'BATCH 2B', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: TableTennisTurbo, desc: 'Play fast table-tennis matches with spin and reflex challenges.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cricket-super-six'); } },
  { id: 'alien-swarm-defense', title: 'Alien Swarm Defense', category: 'shooting', categoryLabel: '👾 Swarm Defense', badge: 'BATCH 2B', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: AlienSwarmDefense, desc: 'Defend research facilities against waves of hostile alien creatures.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'space-blaster'); } },
  { id: 'neon-parkour', title: 'Neon Parkour', category: 'platformer', categoryLabel: '🏃 Skyline Parkour', badge: 'BATCH 2B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: NeonParkour, desc: 'Complete futuristic rooftop parkour courses with wall jumps.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jump'); } },
  { id: 'supermarket-empire', title: 'Supermarket Empire', category: 'simulation', categoryLabel: '🛒 Store Tycoon', badge: 'BATCH 2B', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: SupermarketEmpire, desc: 'Build a supermarket, organize inventory and manage customer demand.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'restaurant-tycoon'); } },
  { id: 'empire-of-islands', title: 'Empire of Islands', category: 'strategy', categoryLabel: '🏝️ Island Strategy', badge: 'BATCH 2B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(14, 165, 233, 0.4)', engine: EmpireOfIslands, desc: 'Expand an island civilization through resources and naval tactics.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'tower-defense-kingdom'); } },
  { id: 'battle-blocks', title: 'Battle Blocks', category: 'multiplayer', categoryLabel: '🟦 Territory Arena (AI)', badge: 'BATCH 2B', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: BattleBlocks, desc: 'Compete in block-building and territory-control challenges.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'bouncy-royale-arena'); } },
  { id: 'coin-catcher', title: 'Coin Catcher', category: 'arcade', categoryLabel: '🪙 Arcade Catcher', badge: 'BATCH 2B', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.4)', engine: CoinCatcher, desc: 'Collect falling coins while avoiding bombs and increasing difficulty.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'drift-district', title: 'Drift District', category: 'racing', categoryLabel: '🏎️ Street Drift', badge: 'BATCH 2C', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.4)', engine: DriftDistrict, desc: 'Compete in underground drifting events across city streets.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'pirates-last-horizon', title: "Pirate's Last Horizon", category: 'action', categoryLabel: '🏴‍☠️ Naval Adventure', badge: 'BATCH 2C', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(14, 165, 233, 0.4)', engine: PiratesLastHorizon, desc: 'Sail an original pirate vessel between islands and fight rival crews.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'jungle-runner'); } },
  { id: 'circuit-master', title: 'Circuit Master', category: 'puzzle', categoryLabel: '⚡ Circuit Logic', badge: 'BATCH 2C', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: CircuitMaster, desc: 'Connect electrical components to power complex circuit boards.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'water-sort'); } },
  { id: 'badminton-blitz', title: 'Badminton Blitz', category: 'sports', categoryLabel: '🏸 Shuttlecock Rally', badge: 'BATCH 2C', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: BadmintonBlitz, desc: 'Compete in singles matches with responsive shuttlecock physics.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cricket-super-six'); } },
  { id: 'robot-warzone', title: 'Robot Warzone', category: 'shooting', categoryLabel: '🤖 Mech Arena', badge: 'BATCH 2C', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.4)', engine: RobotWarzone, desc: 'Pilot a combat robot through arenas with enemy machines.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'space-blaster'); } },
  { id: 'forest-sprite-quest', title: 'Forest Sprite Quest', category: 'platformer', categoryLabel: '🌿 Woodland Jump', badge: 'BATCH 2C', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: ForestSpriteQuest, desc: 'Guide a tiny forest spirit through magical platforming levels.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jump'); } },
  { id: 'space-colony-architect', title: 'Space Colony Architect', category: 'simulation', categoryLabel: '🚀 Colony Builder', badge: 'BATCH 2C', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: SpaceColonyArchitect, desc: 'Establish a colony on an alien planet with habitat domes and solar.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'city-builder-mini'); } },
  { id: 'castle-siege-architect', title: 'Castle Siege Architect', category: 'strategy', categoryLabel: '🏰 Castle Defense', badge: 'BATCH 2C', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.4)', engine: CastleSiegeArchitect, desc: 'Build defensive walls and deploy archers to protect your castle.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'tower-defense-kingdom'); } },
  { id: 'bubble-battle-club', title: 'Bubble Battle Club', category: 'multiplayer', categoryLabel: '🫧 Bubble Duel (AI)', badge: 'BATCH 2C', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: BubbleBattleClub, desc: 'Challenge players in competitive bubble-shooting arenas.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'bubble-shooter'); } },
  { id: 'color-switch-galaxy', title: 'Color Switch Galaxy', category: 'arcade', categoryLabel: '🌈 Color Ring Pulse', badge: 'BATCH 2C', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(168, 85, 247, 0.4)', engine: ColorSwitchGalaxy, desc: 'Guide an orb through obstacles that match its current color.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'helix-drop'); } },
  { id: 'desert-velocity', title: 'Desert Velocity', category: 'racing', categoryLabel: '🏜️ Dune Buggy', badge: 'BATCH 2D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.4)', engine: DesertVelocity, desc: 'Race dune buggies across canyons and desert circuits.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'supercar-rush'); } },
  { id: 'sky-kingdoms', title: 'Sky Kingdoms', category: 'action', categoryLabel: '☁️ Sky Exploration', badge: 'BATCH 2D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: SkyKingdoms, desc: 'Explore floating islands and activate ancient sky runes.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jump'); } },
  { id: 'color-flow', title: 'Color Flow', category: 'puzzle', categoryLabel: '🔗 Path Logic', badge: 'BATCH 2D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: ColorFlow, desc: 'Connect matching colored points without crossing paths.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'water-sort'); } },
  { id: 'rugby-clash', title: 'Rugby Clash', category: 'sports', categoryLabel: '🏉 Try-Line Sprint', badge: 'BATCH 2D', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: RugbyClash, desc: 'Lead a rugby runner past defenders to the try line.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'football-stars'); } },
  { id: 'jungle-recon', title: 'Jungle Recon', category: 'shooting', categoryLabel: '🌿 Recon Shooter', badge: 'BATCH 2D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.4)', engine: JungleRecon, desc: 'Explore hostile jungle maps and recover intel.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'jungle-runner'); } },
  { id: 'pirate-jump-adventure', title: 'Pirate Jump Adventure', category: 'platformer', categoryLabel: '🏴‍☠️ Rigging Jump', badge: 'BATCH 2D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(14, 165, 233, 0.4)', engine: PirateJumpAdventure, desc: 'Navigate pirate ship decks and island platforms.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jump'); } },
  { id: 'car-workshop-tycoon', title: 'Car Workshop Tycoon', category: 'simulation', categoryLabel: '🔧 Auto Garage', badge: 'BATCH 2D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: CarWorkshopTycoon, desc: 'Operate an automobile repair shop and service bays.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'city-builder-mini'); } },
  { id: 'desert-kingdom-wars', title: 'Desert Kingdom Wars', category: 'strategy', categoryLabel: '🏜️ Oasis Defense', badge: 'BATCH 2D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.4)', engine: DesertKingdomWars, desc: 'Defend desert settlements and trade routes from raiders.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'tower-defense-kingdom'); } },
  { id: 'pixel-paint-party', title: 'Pixel Paint Party', category: 'multiplayer', categoryLabel: '🎨 Pixel Canvas', badge: 'BATCH 2D', badgeClass: 'hot', gridSpan: 'col-4', glow: 'rgba(168, 85, 247, 0.4)', engine: PixelPaintParty, desc: 'Paint matching pixel artwork in fast pattern rounds.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'bouncy-royale-arena'); } },
  { id: 'endless-skate-dash', title: 'Endless Skate Dash', category: 'arcade', categoryLabel: '🛹 Urban Skate', badge: 'BATCH 2D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.4)', engine: EndlessSkateDash, desc: 'Skate through an urban promenade ollieing over obstacles.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'formula-apex', title: 'Formula Apex', category: 'racing', categoryLabel: '🏎️ Grand Prix', badge: 'BATCH 2E', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.45)', engine: FormulaApex, desc: 'High-downforce F1 grand prix racing with slipstream & apex braking.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'the-last-guardian', title: 'The Last Guardian', category: 'adventure', categoryLabel: '🛡️ Ancient Bastion', badge: 'BATCH 2E', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(16, 185, 129, 0.45)', engine: TheLastGuardian, desc: 'Defend the ancient relic and clear corruption waves.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'orbital-puzzle', title: 'Orbital Puzzle', category: 'puzzle', categoryLabel: '🪐 Orbital Mechanics', badge: 'BATCH 2E', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: OrbitalPuzzle, desc: 'Align rotating orbital rings and phase-lock the cosmic core.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'ice-hockey-rush', title: 'Ice Hockey Rush', category: 'sports', categoryLabel: '🏒 Rink Clash', badge: 'BATCH 2E', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(96, 165, 250, 0.45)', engine: IceHockeyRush, desc: 'Fast-paced rink skating, body checks, and slapshot goals.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'deep-sea-survival', title: 'Deep Sea Survival', category: 'action', categoryLabel: '🌊 Abyssal Diver', badge: 'BATCH 2E', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(6, 182, 212, 0.45)', engine: DeepSeaSurvival, desc: 'Pilot an abyssal bathysphere, gather oxygen pods, and fight leviathans.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'icebound-escape', title: 'Icebound Escape', category: 'platformer', categoryLabel: '❄️ Glacial Escape', badge: 'BATCH 2E', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(125, 211, 252, 0.45)', engine: IceboundEscape, desc: 'Scale crumbling glacial cliffs before the rising avalanche.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'zoo-life-manager', title: 'Zoo Life Manager', category: 'simulation', categoryLabel: '🦁 Sanctuary Sim', badge: 'BATCH 2E', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(74, 222, 128, 0.45)', engine: ZooLifeManager, desc: 'Build habitats, feed wildlife, and grow sanctuary happiness.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'robot-tower-defense', title: 'Robot Tower Defense', category: 'strategy', categoryLabel: '🤖 Mecha Defense', badge: 'BATCH 2E', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(167, 139, 250, 0.45)', engine: RobotTowerDefense, desc: 'Deploy laser, cryo, and mortar turrets against rogue bot waves.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'treasure-hunt-squad', title: 'Treasure Hunt Squad', category: 'multiplayer', categoryLabel: '💎 Relic Raid', badge: 'BATCH 2E', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: TreasureHuntSquad, desc: 'Outrace rival treasure hunters to claim golden relics.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'magnet-master', title: 'Magnet Master', category: 'arcade', categoryLabel: '🧲 Polarity Arcade', badge: 'BATCH 2E', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: MagnetMaster, desc: 'Flip magnetic polarity to attract gold cores and repel hazard mines.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'cyber-kart-legends', title: 'Cyber Kart Legends', category: 'racing', categoryLabel: '🏎️ Neon Kart', badge: 'BATCH 3A', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(34, 211, 238, 0.45)', engine: CyberKartLegends, desc: 'Neon kart racing with plasma boost pads and rival overtakes.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'desert-pharaoh', title: 'Desert Pharaoh', category: 'adventure', categoryLabel: '🏺 Pyramid Tomb', badge: 'BATCH 3A', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: DesertPharaoh, desc: 'Explore pyramid chambers, gather sun ankhs, and repel scarabs.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'shape-architect', title: 'Shape Architect', category: 'puzzle', categoryLabel: '📐 Blueprint Puzzle', badge: 'BATCH 3A', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: ShapeArchitect, desc: 'Rotate and lock geometric blueprint shapes into target slots.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'golf-legends', title: 'Golf Legends', category: 'sports', categoryLabel: '⛳ Fairway Pro', badge: 'BATCH 3A', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(16, 185, 129, 0.45)', engine: GolfLegends, desc: 'Control aim and power to sink drives past sand bunkers.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'last-shelter', title: 'Last Shelter', category: 'action', categoryLabel: '🔫 Bunker Defense', badge: 'BATCH 3A', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.45)', engine: LastShelter, desc: 'Rotate your bunker turret 360 degrees against incoming waves.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'rocket-boots-hero', title: 'Rocket Boots Hero', category: 'platformer', categoryLabel: '🚀 Sky Jetpack', badge: 'BATCH 3A', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(249, 115, 22, 0.45)', engine: RocketBootsHero, desc: 'Thrust across floating platforms while managing jetpack fuel.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'theme-park-creator', title: 'Theme Park Creator', category: 'simulation', categoryLabel: '🎡 Park Tycoon', badge: 'BATCH 3A', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(244, 114, 182, 0.45)', engine: ThemeParkCreator, desc: 'Build coasters and Ferris wheels to boost park happiness.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'viking-frontier', title: 'Viking Frontier', category: 'strategy', categoryLabel: '🛡️ Nordic Defense', badge: 'BATCH 3A', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: VikingFrontier, desc: 'Construct watchtowers and repel incoming longship raiders.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'arena-dodge-masters', title: 'Arena Dodge Masters', category: 'multiplayer', categoryLabel: '🏐 Party Dodgeball', badge: 'BATCH 3A', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: ArenaDodgeMasters, desc: 'Evade incoming throws and knock out arena dodgeball rivals.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'firework-festival', title: 'Firework Festival', category: 'arcade', categoryLabel: '🎆 Sky Rhythm', badge: 'BATCH 3A', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: FireworkFestival, desc: 'Detonate ascending festival rockets in the sky combo zone.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'monster-truck-mayhem', title: 'Monster Truck Mayhem', category: 'racing', categoryLabel: '🚙 Off-Road Crush', badge: 'BATCH 3B', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.45)', engine: MonsterTruckMayhem, desc: 'Crush scrap wrecks and launch off nitro dirt ramps.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'ironwood-rangers', title: 'Ironwood Rangers', category: 'adventure', categoryLabel: '🏹 Forest Patrol', badge: 'BATCH 3B', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.45)', engine: IronwoodRangers, desc: 'Defend timber outposts from shadow beasts with bow volleys.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'magnetic-logic', title: 'Magnetic Logic', category: 'puzzle', categoryLabel: '🧲 Polarity Puzzle', badge: 'BATCH 3B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: MagneticLogic, desc: 'Flip N/S magnetic polarity to guide metal cores onto pads.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'mini-golf-adventure', title: 'Mini Golf Adventure', category: 'sports', categoryLabel: '⛳ Trick Putt', badge: 'BATCH 3B', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(16, 185, 129, 0.45)', engine: MiniGolfAdventure, desc: 'Bank putts past moving bumper walls across 30 trick holes.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'phantom-ops', title: 'Phantom Ops', category: 'action', categoryLabel: '🎯 Stealth Sniper', badge: 'BATCH 3B', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.45)', engine: PhantomOps, desc: 'Eliminate patrolling security drones with suppressed precision.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'shadow-runner', title: 'Shadow Runner', category: 'platformer', categoryLabel: '🌑 Rooftop Dash', badge: 'BATCH 3B', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: ShadowRunner, desc: 'Vault laser barriers at high speed across neon rooftops.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'hospital-director', title: 'Hospital Director', category: 'simulation', categoryLabel: '🏥 Med Tycoon', badge: 'BATCH 3B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: HospitalDirector, desc: 'Expand triage bays and treat incoming patients efficiently.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'crystal-kingdom-tactics', title: 'Crystal Kingdom Tactics', category: 'strategy', categoryLabel: '💎 Arcane Defense', badge: 'BATCH 3B', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(167, 139, 250, 0.45)', engine: CrystalKingdomTactics, desc: 'Summon crystal mages to defend your arcane citadel.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'rocket-ball-league', title: 'Rocket Ball League', category: 'multiplayer', categoryLabel: '⚽ Car Soccer', badge: 'BATCH 3B', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: RocketBallLeague, desc: 'Boost your turbo car to smash goals past the AI keeper.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'balloon-pop-world', title: 'Balloon Pop World', category: 'arcade', categoryLabel: '🎈 Combo Pop', badge: 'BATCH 3B', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: BalloonPopWorld, desc: 'Pop ascending multi-color balloons for high-score combos.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'snowline-rally', title: 'Snowline Rally', category: 'racing', categoryLabel: '❄️ Alpine Drift', badge: 'BATCH 3C', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: SnowlineRally, desc: 'Carve icy alpine hairpins and dodge snowbound boulders.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'moonlight-samurai', title: 'Moonlight Samurai', category: 'adventure', categoryLabel: '⚔️ Ronin Duel', badge: 'BATCH 3C', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(167, 139, 250, 0.45)', engine: MoonlightSamurai, desc: 'Dash under moonlight and cleave shadow ronin with katana slashes.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'the-hidden-key', title: 'The Hidden Key', category: 'puzzle', categoryLabel: '🗝️ Vault Escape', badge: 'BATCH 3C', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: TheHiddenKey, desc: 'Navigate stone vault chambers, claim the hidden key, and escape.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'boxing-champions', title: 'Boxing Champions', category: 'sports', categoryLabel: '🥊 Ring Bout', badge: 'BATCH 3C', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.45)', engine: BoxingChampions, desc: 'Time footwork, guard blocks, and power hooks to KO challengers.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'mutant-frontier', title: 'Mutant Frontier', category: 'action', categoryLabel: '☢️ Wasteland', badge: 'BATCH 3C', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(163, 230, 53, 0.45)', engine: MutantFrontier, desc: 'Blast mutant swarms across toxic wasteland outposts.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'crystal-cavern-dash', title: 'Crystal Cavern Dash', category: 'platformer', categoryLabel: '💎 Minecart Dash', badge: 'BATCH 3C', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: CrystalCavernDash, desc: 'Jump minecart rails over cavern spikes while grabbing gems.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'railway-network-builder', title: 'Railway Network Builder', category: 'simulation', categoryLabel: '🚆 Rail Tycoon', badge: 'BATCH 3C', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: RailwayNetworkBuilder, desc: 'Link stations and dispatch express cargo trains for profit.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'pirate-fleet-command', title: 'Pirate Fleet Command', category: 'strategy', categoryLabel: '🏴‍☠️ Naval Defense', badge: 'BATCH 3C', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: PirateFleetCommand, desc: 'Deploy harbor gunboats and fire broadside volleys at armadas.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'mini-golf-rivals', title: 'Mini Golf Rivals', category: 'multiplayer', categoryLabel: '⛳ Rival Putt', badge: 'BATCH 3C', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(16, 185, 129, 0.45)', engine: MiniGolfRivals, desc: 'Outscore rival golfers with precision putting across 30 holes.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'jelly-jump', title: 'Jelly Jump', category: 'arcade', categoryLabel: '🟣 Bounce Arcade', badge: 'BATCH 3C', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(244, 114, 182, 0.45)', engine: JellyJump, desc: 'Bounce upward across rising jelly platforms for high scores.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'street-bike-championship', title: 'Street Bike Championship', category: 'racing', categoryLabel: '🏍️ Superbike GP', badge: 'BATCH 3D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: StreetBikeChampionship, desc: 'Lane-split highway traffic on a superbike with wheelie boost.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'lost-civilization', title: 'Lost Civilization', category: 'adventure', categoryLabel: '🏛️ Ruin Explorer', badge: 'BATCH 3D', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(16, 185, 129, 0.45)', engine: LostCivilization, desc: 'Collect ancient tablets while evading temple ruin guardians.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'clockwork-puzzlebox', title: 'Clockwork Puzzlebox', category: 'puzzle', categoryLabel: '⚙️ Gear Logic', badge: 'BATCH 3D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: ClockworkPuzzlebox, desc: 'Align interlocking brass clockwork gears to unlock the vault.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'martial-arts-tournament', title: 'Martial Arts Tournament', category: 'sports', categoryLabel: '🥋 Dojo Duel', badge: 'BATCH 3D', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.45)', engine: MartialArtsTournament, desc: 'Time flying kicks and counter blocks in 30 dojo rounds.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'tower-sniper', title: 'Tower Sniper', category: 'action', categoryLabel: '🔭 Overwatch', badge: 'BATCH 3D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: TowerSniper, desc: 'Pick off advancing raider squads from your watchtower scope.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'mini-knight-quest', title: 'Mini Knight Quest', category: 'platformer', categoryLabel: '🛡️ Castle Hop', badge: 'BATCH 3D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: MiniKnightQuest, desc: 'Leap across battlements collecting royal crowns and stomping slimes.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'port-authority-tycoon', title: 'Port Authority Tycoon', category: 'simulation', categoryLabel: '🚢 Harbor Sim', badge: 'BATCH 3D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: PortAuthorityTycoon, desc: 'Construct cargo cranes and manage freighter unloading trade.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'cyber-grid-defense', title: 'Cyber Grid Defense', category: 'strategy', categoryLabel: '🌐 Firewall TD', badge: 'BATCH 3D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(34, 211, 238, 0.45)', engine: CyberGridDefense, desc: 'Deploy firewall nodes along data lanes to purge malware waves.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'tower-builders-party', title: 'Tower Builders Party', category: 'multiplayer', categoryLabel: '🏗️ Stack Party', badge: 'BATCH 3D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: TowerBuildersParty, desc: 'Drop swaying tower blocks with precision timing to build higher.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'light-runner', title: 'Light Runner', category: 'arcade', categoryLabel: '⚡ Neon Lanes', badge: 'BATCH 3D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(34, 211, 238, 0.45)', engine: LightRunner, desc: 'Switch neon light lanes at high speed to dodge energy barriers.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'turbo-taxi-city', title: 'Turbo Taxi City', category: 'racing', categoryLabel: '🚕 City Cab', badge: 'BATCH 3E', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: TurboTaxiCity, desc: 'Pick up city fares and deliver them through busy intersections.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'stormbreaker-island', title: 'Stormbreaker Island', category: 'adventure', categoryLabel: '⚡ Tempest Cove', badge: 'BATCH 3E', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: StormbreakerIsland, desc: 'Gather storm shards across tempest coves while dodging lightning.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'word-expedition', title: 'Word Expedition', category: 'puzzle', categoryLabel: '🔤 Rune Cipher', badge: 'BATCH 3E', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(16, 185, 129, 0.45)', engine: WordExpedition, desc: 'Decode expedition words by claiming ancient letter runes in order.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'skatepark-legends', title: 'Skatepark Legends', category: 'sports', categoryLabel: '🛹 Vert & Rail', badge: 'BATCH 3E', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: SkateparkLegends, desc: 'Land kickflips and grind park rails for combo trick scores.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'mech-assault-arena', title: 'Mech Assault Arena', category: 'action', categoryLabel: '🤖 Heavy Mech', badge: 'BATCH 3E', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: MechAssaultArena, desc: 'Pilot a heavy mech firing twin cannons at rogue drone swarms.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'space-hopper', title: 'Space Hopper', category: 'platformer', categoryLabel: '🪐 Moon Hop', badge: 'BATCH 3E', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(167, 139, 250, 0.45)', engine: SpaceHopper, desc: 'Hop across low-gravity asteroid platforms collecting star cores.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'coffee-house-story', title: 'Coffee House Story', category: 'simulation', categoryLabel: '☕ Cafe Tycoon', badge: 'BATCH 3E', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: CoffeeHouseStory, desc: 'Expand espresso counters and serve lattes to eager cafe guests.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'ancient-rome-strategy', title: 'Ancient Rome Strategy', category: 'strategy', categoryLabel: '🏛️ Legion Defense', badge: 'BATCH 3E', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: AncientRomeStrategy, desc: 'Deploy ballista towers and defend the Roman castrum.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'survival-island-crew', title: 'Survival Island Crew', category: 'multiplayer', categoryLabel: '🔥 Campfire Co-op', badge: 'BATCH 3E', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(249, 115, 22, 0.45)', engine: SurvivalIslandCrew, desc: 'Gather timber logs and keep the survival campfire burning.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'candy-conveyor', title: 'Candy Conveyor', category: 'arcade', categoryLabel: '🍬 Sweet Sorter', badge: 'BATCH 3E', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(244, 114, 182, 0.45)', engine: CandyConveyor, desc: 'Sort moving factory candies into bins for rapid combo points.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'offroad-expedition', title: 'Offroad Expedition', category: 'racing', categoryLabel: '🚙 4x4 Trail', badge: 'BATCH 4A', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(249, 115, 22, 0.45)', engine: OffroadExpedition, desc: 'Navigate rugged boulder trails and claim off-road checkpoints.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'arcane-academy', title: 'Arcane Academy', category: 'adventure', categoryLabel: '🪄 Spell Duel', badge: 'BATCH 4A', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(167, 139, 250, 0.45)', engine: ArcaneAcademy, desc: 'Cast arcane bolt volleys to clear rogue academy golems.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'sudoku-galaxy', title: 'Sudoku Galaxy', category: 'puzzle', categoryLabel: '🔢 Cosmic Logic', badge: 'BATCH 4A', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: SudokuGalaxy, desc: 'Fill missing stellar digits across cosmic logic grids.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'bmx-street-trials', title: 'BMX Street Trials', category: 'sports', categoryLabel: '🚲 Urban Stunts', badge: 'BATCH 4A', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: BmxStreetTrials, desc: 'Launch off street ramps and land bunnyhop trick combos.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'biohazard-escape', title: 'Biohazard Escape', category: 'action', categoryLabel: '☣️ Lab Survival', badge: 'BATCH 4A', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(74, 222, 128, 0.45)', engine: BiohazardEscape, desc: 'Blast containment spores in a high-alert quarantine lab.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'candy-castle-run', title: 'Candy Castle Run', category: 'platformer', categoryLabel: '🍭 Sugar Dash', badge: 'BATCH 4A', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(244, 114, 182, 0.45)', engine: CandyCastleRun, desc: 'Leap over frosting spikes and gather golden gumdrops.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'fashion-studio-manager', title: 'Fashion Studio Manager', category: 'simulation', categoryLabel: '👗 Atelier Sim', badge: 'BATCH 4A', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(236, 72, 153, 0.45)', engine: FashionStudioManager, desc: 'Expand styling stations and produce runway fashion shows.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'dragon-tower-defense', title: 'Dragon Tower Defense', category: 'strategy', categoryLabel: '🐉 Wyrm Keep', badge: 'BATCH 4A', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(249, 115, 22, 0.45)', engine: DragonTowerDefense, desc: 'Construct dragon-fire spires to defend your mountain keep.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'racing-drone-rivals', title: 'Racing Drone Rivals', category: 'multiplayer', categoryLabel: '🛸 FPV Duel', badge: 'BATCH 4A', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: RacingDroneRivals, desc: 'Fly through neon FPV checkpoint gates at turbo speed.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'tiny-fishing-quest', title: 'Tiny Fishing Quest', category: 'arcade', categoryLabel: '🎣 Reef Catch', badge: 'BATCH 4A', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: TinyFishingQuest, desc: 'Cast your line deep and snag rare reef fish for points.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'skyrail-racers', title: 'Skyrail Racers', category: 'racing', categoryLabel: '🚄 Maglev Rail', badge: 'BATCH 4B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: SkyrailRacers, desc: 'Switch elevated maglev rails at supersonic speeds.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'clockwork-kingdom', title: 'Clockwork Kingdom', category: 'adventure', categoryLabel: '⚙️ Automaton', badge: 'BATCH 4B', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: ClockworkKingdom, desc: 'Slash rogue steam-bots inside grand gearwork halls.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'pipeflow-engineer', title: 'Pipeflow Engineer', category: 'puzzle', categoryLabel: '🔧 Pipe Logic', badge: 'BATCH 4B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: PipeflowEngineer, desc: 'Rotate interlocking pressure pipes to align the flow.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'snowboard-summit', title: 'Snowboard Summit', category: 'sports', categoryLabel: '🏂 Alpine Slalom', badge: 'BATCH 4B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(125, 211, 252, 0.45)', engine: SnowboardSummit, desc: 'Carve slalom gates and launch off alpine kickers.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'ocean-predator', title: 'Ocean Predator', category: 'action', categoryLabel: '🌊 Sub Hunter', badge: 'BATCH 4B', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(6, 182, 212, 0.45)', engine: OceanPredator, desc: 'Fire abyssal torpedoes at patrolling submarine targets.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'rooftop-ninja-sprint', title: 'Rooftop Ninja Sprint', category: 'platformer', categoryLabel: '🥷 Night Dash', badge: 'BATCH 4B', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: RooftopNinjaSprint, desc: 'Leap across midnight rooftops collecting glowing lanterns.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'wildlife-sanctuary', title: 'Wildlife Sanctuary', category: 'simulation', categoryLabel: '🦒 Reserve Sim', badge: 'BATCH 4B', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.45)', engine: WildlifeSanctuary, desc: 'Expand protected savanna reserves and care for wildlife.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'space-colony-wars', title: 'Space Colony Wars', category: 'strategy', categoryLabel: '🛰️ Orbital TD', badge: 'BATCH 4B', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(167, 139, 250, 0.45)', engine: SpaceColonyWars, desc: 'Deploy laser batteries to defend your orbital dome.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'word-duel-arena', title: 'Word Duel Arena', category: 'multiplayer', categoryLabel: '🔤 Word Party', badge: 'BATCH 4B', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(16, 185, 129, 0.45)', engine: WordDuelArena, desc: 'Claim rapid-fire letter tiles ahead of arena rivals.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'pocket-bowling', title: 'Pocket Bowling', category: 'arcade', categoryLabel: '🎳 Strike Lane', badge: 'BATCH 4B', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: PocketBowling, desc: 'Line up your pocket shot and bowl 10-pin strikes.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'canyon-speedrun', title: 'Canyon Speedrun', category: 'racing', categoryLabel: '🏜️ Gorge Nitro', badge: 'BATCH 4C', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(251, 146, 60, 0.45)', engine: CanyonSpeedrun, desc: 'Thread red-rock canyon highways at high speed.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'wild-frontier', title: 'Wild Frontier', category: 'adventure', categoryLabel: '🤠 Mesa Showdown', badge: 'BATCH 4C', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: WildFrontier, desc: 'Clear outlaw raiders across frontier canyon mesas.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'laser-labyrinth', title: 'Laser Labyrinth', category: 'puzzle', categoryLabel: '🔦 Prism Optics', badge: 'BATCH 4C', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: LaserLabyrinth, desc: 'Rotate mirror prisms to align laser beams into receivers.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'ski-alpine-challenge', title: 'Ski Alpine Challenge', category: 'sports', categoryLabel: '⛷️ Alpine Slalom', badge: 'BATCH 4C', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: SkiAlpineChallenge, desc: 'Carve downhill slalom gates at breakneck speed.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'stormbase-defense', title: 'Stormbase Defense', category: 'action', categoryLabel: '🚀 Anti-Air', badge: 'BATCH 4C', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: StormbaseDefense, desc: 'Intercept incoming drop-pod waves with AA cannons.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'dino-valley-runner', title: 'Dino Valley Runner', category: 'platformer', categoryLabel: '🦖 Amber Dash', badge: 'BATCH 4C', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(74, 222, 128, 0.45)', engine: DinoValleyRunner, desc: 'Leap over prehistoric lava vents and gather amber gems.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'hotel-island-escape', title: 'Hotel Island Escape', category: 'simulation', categoryLabel: '🏝️ Resort Sim', badge: 'BATCH 4C', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: HotelIslandEscape, desc: 'Build beachfront cabanas and grow your tropical resort.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'samurai-shogunate', title: 'Samurai Shogunate', category: 'strategy', categoryLabel: '🏯 Castle TD', badge: 'BATCH 4C', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.45)', engine: SamuraiShogunate, desc: 'Deploy archer towers to defend Kyoto castle gates.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'rhythm-battle-party', title: 'Rhythm Battle Party', category: 'multiplayer', categoryLabel: '🎵 Beat Clash', badge: 'BATCH 4C', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(244, 114, 182, 0.45)', engine: RhythmBattleParty, desc: 'Hit descending beat notes in sync to outscore party rivals.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'mini-golf-flick', title: 'Mini Golf Flick', category: 'arcade', categoryLabel: '⛳ Flick Putt', badge: 'BATCH 4C', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(16, 185, 129, 0.45)', engine: MiniGolfFlick, desc: 'Aim angle and flick power to sink putts across 30 holes.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'ocean-drive-gt', title: 'Ocean Drive GT', category: 'racing', categoryLabel: '🏎️ Coastal GT', badge: 'BATCH 4D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: OceanDriveGt, desc: 'Race coastal GT highways weaving through oceanfront traffic.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'frostfang-valley', title: 'Frostfang Valley', category: 'adventure', categoryLabel: '❄️ Glacial Quest', badge: 'BATCH 4D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(125, 211, 252, 0.45)', engine: FrostfangValley, desc: 'Gather frost shards across frozen valleys while evading wolves.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'tangram-universe', title: 'Tangram Universe', category: 'puzzle', categoryLabel: '🔺 Cosmic Tangram', badge: 'BATCH 4D', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(167, 139, 250, 0.45)', engine: TangramUniverse, desc: 'Rotate and lock geometric tangram tiles into star blueprints.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'archery-masters', title: 'Archery Masters', category: 'sports', categoryLabel: '🏹 Bow Range', badge: 'BATCH 4D', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(16, 185, 129, 0.45)', engine: ArcheryMasters, desc: 'Time bow elevation to strike moving bullseye targets.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'space-marine-outpost', title: 'Space Marine Outpost', category: 'action', categoryLabel: '🔫 Lunar Siege', badge: 'BATCH 4D', badgeClass: 'ice', gridSpan: 'col-4', glow: 'rgba(56, 189, 248, 0.45)', engine: SpaceMarineOutpost, desc: 'Hold the lunar perimeter with rapid pulse-rifle bursts.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'windmill-village-dash', title: 'Windmill Village Dash', category: 'platformer', categoryLabel: '🌾 Meadow Dash', badge: 'BATCH 4D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: WindmillVillageDash, desc: 'Leap over meadow fences and gather golden wheat sheaves.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'logistics-empire', title: 'Logistics Empire', category: 'simulation', categoryLabel: '🚚 Freight Sim', badge: 'BATCH 4D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.45)', engine: LogisticsEmpire, desc: 'Build freight depots and dispatch cargo fleets for profit.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'jungle-tribe-commander', title: 'Jungle Tribe Commander', category: 'strategy', categoryLabel: '🌴 Totem TD', badge: 'BATCH 4D', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(34, 197, 94, 0.45)', engine: JungleTribeCommander, desc: 'Place blowdart totems to defend your jungle village.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'ninja-tag-arena', title: 'Ninja Tag Arena', category: 'multiplayer', categoryLabel: '🥷 Shinobi Tag', badge: 'BATCH 4D', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: NinjaTagArena, desc: 'Dash across the arena to tag evasive shinobi rivals.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'drum-beat-hero', title: 'Drum Beat Hero', category: 'arcade', categoryLabel: '🥁 Rhythm Beat', badge: 'BATCH 4D', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: DrumBeatHero, desc: 'Strike descending drum beats in sync for combo multipliers.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } },
  { id: 'nitro-pursuit', title: 'Nitro Pursuit', category: 'racing', categoryLabel: '🚓 Interceptor', badge: 'BATCH 4E', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: NitroPursuit, desc: 'Weave through expressway traffic in high-speed nitro pursuit.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'neon-drift'); } },
  { id: 'ghost-lantern', title: 'Ghost Lantern', category: 'adventure', categoryLabel: '🏮 Manor Pulse', badge: 'BATCH 4E', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(168, 85, 247, 0.45)', engine: GhostLantern, desc: 'Illuminate spirit wisps and repel haunted manor phantoms.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'memory-garden', title: 'Memory Garden', category: 'puzzle', categoryLabel: '🌿 Botanical Pair', badge: 'BATCH 4E', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(52, 211, 153, 0.45)', engine: MemoryGarden, desc: 'Uncover and match paired botanical tiles in sequence.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'quantum-match'); } },
  { id: 'darts-championship', title: 'Darts Championship', category: 'sports', categoryLabel: '🎯 Bullseye Pro', badge: 'BATCH 4E', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(239, 68, 68, 0.45)', engine: DartsChampionship, desc: 'Time your dart throws at the 3-ring championship board.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'cyber-strike'); } },
  { id: 'toxic-wasteland', title: 'Toxic Wasteland', category: 'action', categoryLabel: '☢️ Rover Combat', badge: 'BATCH 4E', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(163, 230, 53, 0.45)', engine: ToxicWasteland, desc: 'Pilot a wasteland rover blasting toxic rad-hound packs.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'star-vanguard'); } },
  { id: 'robot-factory-escape', title: 'Robot Factory Escape', category: 'platformer', categoryLabel: '🤖 Piston Dash', badge: 'BATCH 4E', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(250, 204, 21, 0.45)', engine: RobotFactoryEscape, desc: 'Leap over assembly-line crusher pistons and grab power cells.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'sky-jumper'); } },
  { id: 'construction-master', title: 'Construction Master', category: 'simulation', categoryLabel: '🏗️ Skyline Sim', badge: 'BATCH 4E', badgeClass: 'gold', gridSpan: 'col-4', glow: 'rgba(245, 158, 11, 0.45)', engine: ConstructionMaster, desc: 'Erect city skyscrapers to fulfill urban skyline contracts.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'voxel-quest'); } },
  { id: 'elemental-chess', title: 'Elemental Chess', category: 'strategy', categoryLabel: '♟️ Arcane Grid', badge: 'BATCH 4E', badgeClass: 'violet', gridSpan: 'col-4', glow: 'rgba(167, 139, 250, 0.45)', engine: ElementalChess, desc: 'Deploy elemental guardians to protect your king from siege.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'nebula-command'); } },
  { id: 'paintball-playground', title: 'Paintball Playground', category: 'multiplayer', categoryLabel: '🎨 Splat Arena', badge: 'BATCH 4E', badgeClass: 'crimson', gridSpan: 'col-4', glow: 'rgba(244, 63, 94, 0.45)', engine: PaintballPlayground, desc: 'Tag evasive arena rivals in fast paintball skirmishes.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fall-guys'); } },
  { id: 'fruit-merge-factory', title: 'Fruit Merge Factory', category: 'arcade', categoryLabel: '🍉 Conveyor Merge', badge: 'BATCH 4E', badgeClass: 'emerald', gridSpan: 'col-4', glow: 'rgba(74, 222, 128, 0.45)', engine: FruitMergeFactory, desc: 'Merge moving factory fruit orbs for rapid combo points.', drawArtwork(ctx, w, h) { ArtworkEngine.drawGameCover(ctx, w, h, 'fruit-slice'); } }
];

// 10 Universes with 50 Distinct Game Concepts
export const UNIVERSES = [
  {
    id: 'racing',
    name: 'Racing & Driving',
    eyebrow: 'UNIVERSE 01 • HIGH OCTANE SPEED',
    desc: 'From neon asphalt highway apex drifts to skyway stunt coasters and hypercar slipstream drag racing.',
    featuredGameId: 'neon-drift',
    concepts: [
      { name: 'Neon Drift', desc: 'Highway apex drift with tire smoke physics.', implemented: true, gameId: 'neon-drift' },
      { name: 'Supercar Rush', desc: 'Autobahn multi-lane traffic dodging with nitro boost.', implemented: true, gameId: 'supercar-rush' },
      { name: 'Impossible Track', desc: '5,000-meter altitude skyway stunt coaster loops.', implemented: true, gameId: 'impossible-track' },
      { name: 'Rally Horizon Dirt', desc: 'Mud and gravel stage rally with dynamic weather.', implemented: false },
      { name: 'Formula Apex GP', desc: 'Grand Prix open-wheel championship tyre management.', implemented: false }
    ]
  },
  {
    id: 'action',
    name: 'Action & Adventure',
    eyebrow: 'UNIVERSE 02 • VISCERAL SURVIVAL',
    desc: 'Brave ancient Aztec temple death-traps, defend urban barricades against undead hordes, and pilot cosmic starfighters.',
    featuredGameId: 'jungle-runner',
    concepts: [
      { name: 'Jungle Runner', desc: 'Aztec ruins parkour dodging rolling boulders.', implemented: true, gameId: 'jungle-runner' },
      { name: 'Zombie Survival', desc: 'Barricade defense against night undead hordes.', implemented: true, gameId: 'zombie-survival' },
      { name: 'Space Blaster', desc: 'Cosmic dreadnought starfighter assault with EMPs.', implemented: true, gameId: 'space-blaster' },
      { name: 'Dungeon Rogue Knight', desc: 'Isometric hack and slash through crypt labyrinths.', implemented: false },
      { name: 'Samurai Shadow Blade', desc: 'Precision parry and katana duel in feudal Japan.', implemented: false }
    ]
  },
  {
    id: 'puzzle',
    name: 'Puzzle & Brain',
    eyebrow: 'UNIVERSE 03 • COGNITIVE LOGIC',
    desc: 'Engage logical deductions from chemical liquid color sorting to trajectory bubble matching and sliding spatial challenges.',
    featuredGameId: 'bubble-shooter',
    concepts: [
      { name: 'Bubble Shooter', desc: 'Rotating cannon cluster matcher with ricochet banks.', implemented: true, gameId: 'bubble-shooter' },
      { name: 'Water Sort', desc: 'Chemical test-tube fluid color purification.', implemented: true, gameId: 'water-sort' },
      { name: 'Vortex 2048', desc: 'Sliding kinetic number puzzle with multipliers.', implemented: false },
      { name: 'Quantum Laser Grid', desc: 'Mirror reflection and prism color beam alignment.', implemented: false },
      { name: 'Cryptic Codebreaker', desc: 'Mastermind cipher deductive puzzle.', implemented: false }
    ]
  },
  {
    id: 'sports',
    name: 'Sports & Competition',
    eyebrow: 'UNIVERSE 04 • ARENA CHAMPIONSHIPS',
    desc: 'Feel stadium floodlights, bend 3D soccer free kicks around defensive walls, and smash towering sixes out of the ground.',
    featuredGameId: 'football-stars',
    concepts: [
      { name: 'Football Stars', desc: '3D soccer free kick shootout with curve aerodynamics.', implemented: true, gameId: 'football-stars' },
      { name: 'Cricket Super Six', desc: 'Stadium batting simulator hitting maximum sixes.', implemented: true, gameId: 'cricket-super-six' },
      { name: 'Hoops Pro Basketball', desc: 'Hardwood parquet parabolic 3-point swish.', implemented: false },
      { name: 'Grand Slam Tennis', desc: 'Grass court ace serves and topspin volleys.', implemented: false },
      { name: 'Speedway Ice Hockey', desc: 'Slapshot physics and goaltender stick saves.', implemented: false }
    ]
  },
  {
    id: 'shooting',
    name: 'Shooting & Survival',
    eyebrow: 'UNIVERSE 05 • TACTICAL MILITARY BALLISTICS',
    desc: 'Calculate wind drift on urban skyscraper rooftops, suppress automated drone incursions, and survive hostage extraction zones.',
    featuredGameId: 'space-blaster',
    concepts: [
      { name: 'Space Blaster', desc: 'Cosmic assault against alien dreadnoughts.', implemented: true, gameId: 'space-blaster' },
      { name: 'Sniper Assassin Rooftop', desc: 'Optical scope stealth elimination of syndicate targets.', implemented: false },
      { name: 'Special Ops Breach', desc: 'Close quarters CQB door breach and flashbangs.', implemented: false },
      { name: 'Desert Tank Commander', desc: 'Heavy armored tank warfare in dune valleys.', implemented: false },
      { name: 'Drone Recon Infiltration', desc: 'Thermal camera UAV surveillance and airstrikes.', implemented: false }
    ]
  },
  {
    id: 'platformer',
    name: 'Platformer & Runner',
    eyebrow: 'UNIVERSE 06 • VERTICAL & LINEAR AGILITY',
    desc: 'Defy gravity on bouncy trampolines, scale skyscraper heights, and sprint across railway tracks dodging oncoming trains.',
    featuredGameId: 'sky-jump',
    concepts: [
      { name: 'Sky Jump', desc: 'Vertical spring platformer through cloud altitudes.', implemented: true, gameId: 'sky-jump' },
      { name: 'Subway Runner 3D', desc: '3-lane railway track parkour dodging trains.', implemented: false },
      { name: 'Neon Dash Runner', desc: 'High-octane geometric obstacle vaulting.', implemented: false },
      { name: 'Cyber Grapple Hook', desc: 'Momentum swinging through neo-Tokyo skylines.', implemented: false },
      { name: 'Gravity Flip Inversion', desc: 'Ceiling and floor inversion platforming.', implemented: false }
    ]
  },
  {
    id: 'simulation',
    name: 'Simulation & Management',
    eyebrow: 'UNIVERSE 07 • TYCOONS & URBAN EMPIRES',
    desc: 'From fast-paced culinary burger kitchen orders to isometric city grid zoning, power grids, and tax collections.',
    featuredGameId: 'restaurant-tycoon',
    concepts: [
      { name: 'Restaurant Tycoon', desc: 'Fast diner cooking burgers and serving hungry queues.', implemented: true, gameId: 'restaurant-tycoon' },
      { name: 'City Builder Mini', desc: 'Isometric urban zoning, utilities, and tax income.', implemented: true, gameId: 'city-builder-mini' },
      { name: 'Theme Park Architect', desc: 'Rollercoaster physics and visitor satisfaction.', implemented: false },
      { name: 'Air Traffic Controller', desc: 'Runway scheduling avoiding mid-air collisions.', implemented: false },
      { name: 'Farm Valley Harvest', desc: 'Crop rotation, livestock, and market trade.', implemented: false }
    ]
  },
  {
    id: 'strategy',
    name: 'Strategy & Tower Defense',
    eyebrow: 'UNIVERSE 08 • TACTICAL WARFARE & COMBAT',
    desc: 'Construct Archer and Cannon defense towers along winding kingdom roads and merge warrior ranks into unstoppable dragon legions.',
    featuredGameId: 'tower-defense-kingdom',
    concepts: [
      { name: 'Tower Defense Kingdom', desc: 'Winding path defense with Archer and Cannon towers.', implemented: true, gameId: 'tower-defense-kingdom' },
      { name: 'Monster Merge Army', desc: 'Tactical grid unit merge and automated lane combat.', implemented: true, gameId: 'monster-merge-army' },
      { name: 'Kingdom Conquest RTS', desc: 'Resource harvesting and fortress castle sieges.', implemented: false },
      { name: 'Galactic Fleet Admiral', desc: 'Hexagonal space fleet positioning and warp jumps.', implemented: false },
      { name: 'Warlord Card Battle', desc: 'Turn-based deckbuilding combat with spell synergies.', implemented: false }
    ]
  },
  {
    id: 'multiplayer',
    name: 'Multiplayer & Party',
    eyebrow: 'UNIVERSE 09 • REAL-TIME PVP & LOCAL DUELS',
    desc: 'Battle friends in handcrafted wooden Staunton chess or survive knockout obstacle sweepers in wild bean party arenas.',
    featuredGameId: 'chess-online',
    concepts: [
      { name: 'Chess Online', desc: 'Staunton wooden chess with 2P local pass and play.', implemented: true, gameId: 'chess-online' },
      { name: 'Bouncy Royale Arena', desc: 'Physics knockout obstacle course dodging sweepers.', implemented: true, gameId: 'bouncy-royale-arena' },
      { name: 'Duel Tanks 2P', desc: 'Local split keyboard tank battle with ricochets.', implemented: false },
      { name: 'Party Bomb Tag', desc: 'High-speed hot potato bomb passing in bounce arena.', implemented: false },
      { name: 'Micro Kart Battles', desc: 'Split-screen bumper cart item showdown.', implemented: false }
    ]
  },
  {
    id: 'arcade',
    name: 'Casual & Arcade',
    eyebrow: 'UNIVERSE 10 • KINETIC TWITCH MASTERY',
    desc: 'Slice flying fruits with swift razor blade streaks, drop through rotating 3D helix towers, and tap descending piano keys in rhythm.',
    featuredGameId: 'fruit-slice',
    concepts: [
      { name: 'Fruit Slice', desc: 'Kinetic blade swiping slicing juicy fruit combos.', implemented: true, gameId: 'fruit-slice' },
      { name: 'Helix Drop', desc: 'Rotating 3D spiral helix tower bouncing drop.', implemented: true, gameId: 'helix-drop' },
      { name: 'Piano Tiles', desc: 'High-speed musical rhythm tapping on descending keys.', implemented: true, gameId: 'piano-tiles' },
      { name: 'Retro Snake Arcade', desc: 'Classic kinetic apple collection and speed wraps.', implemented: false },
      { name: 'Hyper Brick Breaker', desc: 'Paddle spin deflection with laser multiballs.', implemented: false }
    ]
  }
];
