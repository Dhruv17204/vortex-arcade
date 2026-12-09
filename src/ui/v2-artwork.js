// Game-Specific Illustrated Thumbnail & Hero Artwork Engine — Vortex Arcade 2.0
// Combines studio-lit 3D renders for flagship slots with multi-layered, lighting-rich procedural covers for all 200 games.

const IMAGE_CACHE = new Map();

function loadUiImage(src, onLoad) {
  if (typeof Image === 'undefined') return null;
  let entry = IMAGE_CACHE.get(src);
  if (!entry) {
    const img = new Image();
    entry = { img, loaded: false, failed: false, waiters: [] };
    img.onload = () => {
      entry.loaded = true;
      const ws = entry.waiters.splice(0);
      ws.forEach((fn) => { try { fn(img); } catch {} });
    };
    img.onerror = () => { entry.failed = true; entry.waiters.length = 0; };
    img.src = src;
    IMAGE_CACHE.set(src, entry);
  }
  if (entry.loaded) return entry.img;
  if (!entry.failed && onLoad) entry.waiters.push(onLoad);
  return null;
}

function drawImageCover(ctx, img, w, h) {
  const ir = img.width / img.height;
  const cr = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (ir > cr) {
    sw = img.height * cr;
    sx = (img.width - sw) * 0.5;
  } else {
    sh = img.width / cr;
    sy = (img.height - sh) * 0.5;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

export function getFeaturedArtworkUrl(game) {
  if (!game) return null;
  const id = String(game.id || '').toUpperCase();
  const title = String(game.title || '').toLowerCase();
  if (id === 'PLA-001') return './assets/ui/daily-sky-isles.jpg';
  if (id === 'NEON-DRIFT' || id === 'RAC-001' || title.includes('neon drift')) return './assets/ui/trending-neon-drift.jpg';
  if (id.includes('KINGDOM') || id === 'ADV-002' || title.includes('kingdom of eldoria')) return './assets/ui/trending-kingdom.jpg';
  if (id.includes('ZOMBIE') || id === 'SUR-002' || title.includes('zombie survival')) return './assets/ui/trending-zombie.jpg';
  if (id.includes('WATER-SORT') || id.includes('PRISM') || id === 'PUZ-007' || title.includes('prism') || title.includes('water sort')) return './assets/ui/trending-prism.jpg';
  if (id.includes('FOOTBALL') || id === 'SPO-001' || title.includes('football stars')) return './assets/ui/trending-football.jpg';
  if (id.includes('SKY-JUMP') || title.includes('sky jump')) return './assets/ui/trending-skyjump.jpg';
  return null;
}

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(seed) {
  let s = seed || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function normalizeGenreKey(genre = '') {
  const g = genre.toLowerCase();
  if (g.includes('rac')) return 'racing';
  if (g.includes('adv') || g.includes('action')) return 'adventure';
  if (g.includes('puz')) return 'puzzle';
  if (g.includes('spo')) return 'sports';
  if (g.includes('sur') || g.includes('shoot')) return 'survival';
  if (g.includes('pla')) return 'platformer';
  if (g.includes('sim')) return 'simulation';
  if (g.includes('str')) return 'strategy';
  if (g.includes('mul')) return 'multiplayer';
  return 'arcade';
}

// Explicit 200-Game [biome, motif, primaryHex, secondaryHex, accentHex] descriptor registry
const EXACT_COVERS = {
  // RACING (RAC-001..020)
  'RAC-001': ['sunset_bridge', 'hypercar', '#06b6d4', '#f43f5e', '#facc15'],
  'RAC-002': ['desert_dunes', 'hypercar', '#f59e0b', '#dc2626', '#fef08a'],
  'RAC-003': ['touge_night', 'drift_car', '#38bdf8', '#f43f5e', '#facc15'],
  'RAC-004': ['countryside_rally', 'rally_car', '#ef4444', '#22c55e', '#fde047'],
  'RAC-005': ['cyber_tunnel', 'hover_pod', '#22d3ee', '#a855f7', '#f472b6'],
  'RAC-006': ['coastal_cliff', 'moto', '#38bdf8', '#fb923c', '#ffffff'],
  'RAC-007': ['quarry_dirt', 'monster_truck', '#f97316', '#334155', '#facc15'],
  'RAC-008': ['space_orbit', 'hover_pod', '#818cf8', '#22d3ee', '#facc15'],
  'RAC-009': ['countryside_rally', 'rally_car', '#facc15', '#15803d', '#ef4444'],
  'RAC-010': ['city_skyline', 'taxi', '#facc15', '#0f172a', '#38bdf8'],
  'RAC-011': ['tropical_archipelago', 'speedboat', '#0ea5e9', '#fb7185', '#fef08a'],
  'RAC-012': ['alpine_snow', 'cargo_truck', '#dc2626', '#e2e8f0', '#f59e0b'],
  'RAC-013': ['touge_night', 'drift_car', '#ec4899', '#38bdf8', '#facc15'],
  'RAC-014': ['sunset_bridge', 'dragster', '#f43f5e', '#facc15', '#38bdf8'],
  'RAC-015': ['city_skyline', 'traffic_lanes', '#38bdf8', '#ef4444', '#facc15'],
  'RAC-016': ['quarry_dirt', 'stunt_ramp', '#fb923c', '#a855f7', '#fde047'],
  'RAC-017': ['floodlit_stadium', 'kart', '#22c55e', '#ef4444', '#facc15'],
  'RAC-018': ['alpine_snow', 'hill_climber', '#f97316', '#4ade80', '#facc15'],
  'RAC-019': ['city_skyline', 'parking_bay', '#38bdf8', '#22c55e', '#f59e0b'],
  'RAC-020': ['cyber_tunnel', 'hypercar', '#38bdf8', '#facc15', '#ef4444'],

  // ADVENTURE (ADV-001..020)
  'ADV-001': ['desert_dunes', 'temple_ruin', '#f59e0b', '#fb923c', '#38bdf8'],
  'ADV-002': ['medieval_valley', 'crown_knight', '#22c55e', '#facc15', '#38bdf8'],
  'ADV-003': ['subterranean_cave', 'knight_shield', '#94a3b8', '#f97316', '#38bdf8'],
  'ADV-004': ['koi_pond', 'submarine', '#0284c7', '#22d3ee', '#facc15'],
  'ADV-005': ['subterranean_cave', 'citadel', '#ef4444', '#f59e0b', '#78350f'],
  'ADV-006': ['alpine_snow', 'viking_axe', '#38bdf8', '#15803d', '#facc15'],
  'ADV-007': ['bistro_kitchen', 'gear_clock', '#d97706', '#facc15', '#38bdf8'],
  'ADV-008': ['medieval_valley', 'forest_spirit', '#16a34a', '#a3e635', '#facc15'],
  'ADV-009': ['subterranean_cave', 'anvil_sword', '#f97316', '#94a3b8', '#ef4444'],
  'ADV-010': ['coastal_cliff', 'pirate_ship', '#0284c7', '#b45309', '#facc15'],
  'ADV-011': ['space_orbit', 'star_temple', '#a855f7', '#38bdf8', '#fde047'],
  'ADV-012': ['desert_dunes', 'caravan', '#f59e0b', '#b45309', '#38bdf8'],
  'ADV-013': ['touge_night', 'lantern', '#facc15', '#f97316', '#475569'],
  'ADV-014': ['sky_islands', 'grapple_spire', '#38bdf8', '#a855f7', '#facc15'],
  'ADV-015': ['koi_pond', 'treasure_chest', '#facc15', '#14b8a6', '#b45309'],
  'ADV-016': ['dojo_hall', 'crossed_blades', '#e2e8f0', '#ef4444', '#facc15'],
  'ADV-017': ['space_orbit', 'meteor_drill', '#f97316', '#38bdf8', '#facc15'],
  'ADV-018': ['subterranean_cave', 'torch_maze', '#f59e0b', '#78716c', '#fde047'],
  'ADV-019': ['sky_islands', 'sky_airship', '#38bdf8', '#b45309', '#facc15'],
  'ADV-020': ['medieval_valley', 'knight_shield', '#38bdf8', '#ef4444', '#facc15'],

  // PUZZLE (PUZ-001..020)
  'PUZ-001': ['space_orbit', 'orrery_gear', '#facc15', '#38bdf8', '#a855f7'],
  'PUZ-002': ['tactical_grid', 'mirror_laser', '#22d3ee', '#f43f5e', '#facc15'],
  'PUZ-003': ['orchard_barn', 'alchemy_leaf', '#22c55e', '#ec4899', '#facc15'],
  'PUZ-004': ['cyber_tunnel', 'circuit_node', '#22d3ee', '#22c55e', '#facc15'],
  'PUZ-005': ['origami_parchment', 'origami_crane', '#f8fafc', '#ef4444', '#f59e0b'],
  'PUZ-006': ['subterranean_cave', 'tectonic_blocks', '#f97316', '#78716c', '#facc15'],
  'PUZ-007': ['tactical_grid', 'prism_spectrum', '#ec4899', '#38bdf8', '#facc15'],
  'PUZ-008': ['space_orbit', 'gravity_cube', '#38bdf8', '#f43f5e', '#facc15'],
  'PUZ-009': ['tactical_grid', 'chess_knight', '#fde68a', '#78350f', '#38bdf8'],
  'PUZ-010': ['medieval_valley', 'aqueduct_water', '#0ea5e9', '#cbd5e1', '#facc15'],
  'PUZ-011': ['bistro_kitchen', 'cipher_lock', '#facc15', '#78350f', '#94a3b8'],
  'PUZ-012': ['tactical_grid', 'domino_chain', '#f8fafc', '#ef4444', '#38bdf8'],
  'PUZ-013': ['tactical_grid', 'hex_cluster', '#a855f7', '#22d3ee', '#facc15'],
  'PUZ-014': ['bistro_kitchen', 'alchemy_vials', '#22c55e', '#ec4899', '#38bdf8'],
  'PUZ-015': ['koi_pond', 'nonogram_grid', '#38bdf8', '#facc15', '#22c55e'],
  'PUZ-016': ['tactical_grid', 'slide_15', '#f97316', '#facc15', '#38bdf8'],
  'PUZ-017': ['orchard_barn', 'flower_pairs', '#fb7185', '#4ade80', '#fde047'],
  'PUZ-018': ['tactical_grid', 'number_tiles', '#22d3ee', '#facc15', '#a855f7'],
  'PUZ-019': ['cyber_tunnel', 'mirror_laser', '#ef4444', '#22d3ee', '#facc15'],
  'PUZ-020': ['origami_parchment', 'letter_tiles', '#facc15', '#b45309', '#38bdf8'],

  // SPORTS (SPO-001..020)
  'SPO-001': ['floodlit_stadium', 'soccer_goal', '#22c55e', '#ffffff', '#facc15'],
  'SPO-002': ['floodlit_stadium', 'cricket_bat', '#16a34a', '#ef4444', '#fde047'],
  'SPO-003': ['floodlit_stadium', 'tennis_court', '#0284c7', '#a3e635', '#ffffff'],
  'SPO-004': ['alpine_snow', 'ski_slalom', '#38bdf8', '#ef4444', '#ffffff'],
  'SPO-005': ['city_skyline', 'basketball_hoop', '#f97316', '#38bdf8', '#facc15'],
  'SPO-006': ['countryside_rally', 'golf_flag', '#22c55e', '#ffffff', '#ef4444'],
  'SPO-007': ['floodlit_stadium', 'boxing_gloves', '#ef4444', '#38bdf8', '#facc15'],
  'SPO-008': ['ice_rink', 'hockey_puck', '#38bdf8', '#ef4444', '#0f172a'],
  'SPO-009': ['tropical_archipelago', 'volleyball_net', '#facc15', '#38bdf8', '#ffffff'],
  'SPO-010': ['touge_night', 'velodrome_bike', '#facc15', '#38bdf8', '#ef4444'],
  'SPO-011': ['koi_pond', 'kayak_paddles', '#f97316', '#38bdf8', '#22c55e'],
  'SPO-012': ['dojo_hall', 'karate_kick', '#f8fafc', '#ef4444', '#facc15'],
  'SPO-013': ['floodlit_stadium', 'soccer_goal', '#facc15', '#22c55e', '#ffffff'],
  'SPO-014': ['arcade_cabinet', 'pingpong_paddle', '#ef4444', '#0284c7', '#ffffff'],
  'SPO-015': ['arcade_cabinet', 'dartboard', '#ef4444', '#22c55e', '#facc15'],
  'SPO-016': ['arcade_cabinet', 'basketball_hoop', '#fb923c', '#ef4444', '#ffffff'],
  'SPO-017': ['arcade_cabinet', 'billiard_balls', '#15803d', '#0f172a', '#facc15'],
  'SPO-018': ['countryside_rally', 'archery_target', '#ef4444', '#38bdf8', '#facc15'],
  'SPO-019': ['arcade_cabinet', 'bowling_pins', '#f8fafc', '#ef4444', '#38bdf8'],
  'SPO-020': ['tropical_archipelago', 'golf_flag', '#4ade80', '#facc15', '#ef4444'],

  // SURVIVAL (SUR-001..020)
  'SUR-001': ['space_orbit', 'mech_sentinel', '#38bdf8', '#ef4444', '#facc15'],
  'SUR-002': ['city_skyline', 'quarantine_flare', '#22c55e', '#ef4444', '#facc15'],
  'SUR-003': ['alpine_snow', 'thermal_beacon', '#38bdf8', '#f97316', '#fde047'],
  'SUR-004': ['desert_dunes', 'turret_rig', '#f59e0b', '#ef4444', '#38bdf8'],
  'SUR-005': ['cyber_tunnel', 'cyber_visor', '#22d3ee', '#ec4899', '#facc15'],
  'SUR-006': ['subterranean_cave', 'drill_rig', '#f59e0b', '#38bdf8', '#ef4444'],
  'SUR-007': ['city_skyline', 'sniper_scope', '#ef4444', '#38bdf8', '#facc15'],
  'SUR-008': ['koi_pond', 'depth_sonar', '#22c55e', '#38bdf8', '#ef4444'],
  'SUR-009': ['desert_dunes', 'armored_convoy', '#f97316', '#78716c', '#facc15'],
  'SUR-010': ['subterranean_cave', 'alien_hive', '#a855f7', '#22c55e', '#ef4444'],
  'SUR-011': ['touge_night', 'spec_ops', '#22c55e', '#38bdf8', '#facc15'],
  'SUR-012': ['space_orbit', 'solar_station', '#f97316', '#facc15', '#38bdf8'],
  'SUR-013': ['space_orbit', 'asteroid_ship', '#38bdf8', '#94a3b8', '#f59e0b'],
  'SUR-014': ['bistro_kitchen', 'bunker_turret', '#22c55e', '#facc15', '#ef4444'],
  'SUR-015': ['fiesta_carnival', 'gallery_ducks', '#facc15', '#ef4444', '#38bdf8'],
  'SUR-016': ['cyber_tunnel', 'pixel_invader', '#22c55e', '#ec4899', '#22d3ee'],
  'SUR-017': ['cyber_tunnel', 'laser_tag', '#ef4444', '#38bdf8', '#facc15'],
  'SUR-018': ['city_skyline', 'zombie_horde', '#4ade80', '#ef4444', '#facc15'],
  'SUR-019': ['sky_islands', 'drone_target', '#ef4444', '#38bdf8', '#facc15'],
  'SUR-020': ['desert_dunes', 'cowboy_ricochet', '#f59e0b', '#ef4444', '#fde047'],

  // PLATFORMER (PLA-001..020)
  'PLA-001': ['sky_islands', 'sky_castle', '#38bdf8', '#4ade80', '#facc15'],
  'PLA-002': ['bistro_kitchen', 'gear_clock', '#f59e0b', '#38bdf8', '#facc15'],
  'PLA-003': ['koi_pond', 'coral_trident', '#22d3ee', '#fb7185', '#facc15'],
  'PLA-004': ['dojo_hall', 'kitsune_mask', '#f97316', '#f8fafc', '#ef4444'],
  'PLA-005': ['cyber_tunnel', 'parkour_runner', '#22d3ee', '#ec4899', '#facc15'],
  'PLA-006': ['medieval_valley', 'stone_golem', '#4ade80', '#94a3b8', '#facc15'],
  'PLA-007': ['alpine_snow', 'jetpack_hero', '#38bdf8', '#f97316', '#fde047'],
  'PLA-008': ['origami_parchment', 'origami_knight', '#fef3c7', '#ef4444', '#38bdf8'],
  'PLA-009': ['space_orbit', 'magnet_boots', '#38bdf8', '#f43f5e', '#facc15'],
  'PLA-010': ['subterranean_cave', 'slime_hero', '#4ade80', '#22d3ee', '#facc15'],
  'PLA-011': ['tactical_grid', 'shadow_twins', '#38bdf8', '#a855f7', '#facc15'],
  'PLA-012': ['subterranean_cave', 'minecart', '#f59e0b', '#38bdf8', '#facc15'],
  'PLA-013': ['city_skyline', 'skater_rail', '#38bdf8', '#ec4899', '#facc15'],
  'PLA-014': ['sky_islands', 'cloud_hopper', '#facc15', '#ffffff', '#38bdf8'],
  'PLA-015': ['subterranean_cave', 'saw_spikes', '#ef4444', '#22d3ee', '#facc15'],
  'PLA-016': ['koi_pond', 'froggy_lily', '#4ade80', '#fb7185', '#facc15'],
  'PLA-017': ['city_skyline', 'pogo_bot', '#38bdf8', '#facc15', '#ef4444'],
  'PLA-018': ['subterranean_cave', 'lava_climb', '#ef4444', '#f97316', '#38bdf8'],
  'PLA-019': ['sky_islands', 'umbrella_glide', '#f43f5e', '#38bdf8', '#facc15'],
  'PLA-020': ['dojo_hall', 'ninja_wall', '#a855f7', '#ef4444', '#f8fafc'],

  // SIMULATION (SIM-001..020)
  'SIM-001': ['city_skyline', 'skyport_city', '#38bdf8', '#22c55e', '#facc15'],
  'SIM-002': ['orchard_barn', 'farm_horizon', '#22c55e', '#facc15', '#f97316'],
  'SIM-003': ['space_orbit', 'orbital_ring', '#38bdf8', '#e2e8f0', '#facc15'],
  'SIM-004': ['countryside_rally', 'steam_train', '#ef4444', '#f59e0b', '#22c55e'],
  'SIM-005': ['bistro_kitchen', 'chef_dishes', '#fb7185', '#22c55e', '#facc15'],
  'SIM-006': ['bistro_kitchen', 'medbay_cross', '#38bdf8', '#ef4444', '#22c55e'],
  'SIM-007': ['fiesta_carnival', 'rollercoaster', '#ec4899', '#38bdf8', '#facc15'],
  'SIM-008': ['tactical_grid', 'atc_radar', '#22c55e', '#38bdf8', '#facc15'],
  'SIM-009': ['orchard_barn', 'biodome_plants', '#4ade80', '#38bdf8', '#facc15'],
  'SIM-010': ['coastal_cliff', 'harbor_crane', '#f97316', '#22c55e', '#38bdf8'],
  'SIM-011': ['bistro_kitchen', 'dev_studio', '#a855f7', '#22c55e', '#facc15'],
  'SIM-012': ['countryside_rally', 'water_bomber', '#ef4444', '#38bdf8', '#22c55e'],
  'SIM-013': ['bistro_kitchen', 'coffee_cup', '#b45309', '#facc15', '#FFF0DC'],
  'SIM-014': ['bistro_kitchen', 'grocery_scanner', '#22c55e', '#38bdf8', '#facc15'],
  'SIM-015': ['dojo_hall', 'sushi_belt', '#fb7185', '#facc15', '#ffffff'],
  'SIM-016': ['city_skyline', 'car_wash', '#38bdf8', '#f472b6', '#ffffff'],
  'SIM-017': ['bistro_kitchen', 'mail_parcels', '#f59e0b', '#38bdf8', '#22c55e'],
  'SIM-018': ['bistro_kitchen', 'pizza_oven', '#f97316', '#ef4444', '#fde047'],
  'SIM-019': ['orchard_barn', 'zoo_lions', '#f59e0b', '#22c55e', '#38bdf8'],
  'SIM-020': ['cyber_tunnel', 'power_grid', '#22c55e', '#facc15', '#38bdf8'],

  // STRATEGY (STR-001..020)
  'STR-001': ['medieval_valley', 'arcane_bastion', '#a855f7', '#38bdf8', '#facc15'],
  'STR-002': ['space_orbit', 'space_fleet', '#38bdf8', '#ef4444', '#facc15'],
  'STR-003': ['medieval_valley', 'hex_banner', '#38bdf8', '#ef4444', '#facc15'],
  'STR-004': ['cyber_tunnel', 'mecha_grid', '#38bdf8', '#ef4444', '#facc15'],
  'STR-005': ['coastal_cliff', 'pirate_ship', '#facc15', '#ef4444', '#0284c7'],
  'STR-006': ['alpine_snow', 'frost_castle', '#38bdf8', '#94a3b8', '#ef4444'],
  'STR-007': ['sky_islands', 'drone_swarm', '#38bdf8', '#ef4444', '#facc15'],
  'STR-008': ['subterranean_cave', 'dungeon_traps', '#a855f7', '#facc15', '#ef4444'],
  'STR-009': ['quarry_dirt', 'trench_artillery', '#78716c', '#f59e0b', '#38bdf8'],
  'STR-010': ['space_orbit', 'spell_orb', '#f97316', '#38bdf8', '#a855f7'],
  'STR-011': ['orchard_barn', 'ant_colony', '#4ade80', '#facc15', '#ef4444'],
  'STR-012': ['sky_islands', 'sky_airship', '#ef4444', '#facc15', '#38bdf8'],
  'STR-013': ['tactical_grid', 'hex_cluster', '#38bdf8', '#f59e0b', '#22c55e'],
  'STR-014': ['cyber_tunnel', 'turret_merge', '#a855f7', '#38bdf8', '#ef4444'],
  'STR-015': ['medieval_valley', 'crown_knight', '#38bdf8', '#ef4444', '#facc15'],
  'STR-016': ['tactical_grid', 'chess_knight', '#facc15', '#ef4444', '#cbd5e1'],
  'STR-017': ['cyber_tunnel', 'firewall_shield', '#22c55e', '#ef4444', '#38bdf8'],
  'STR-018': ['medieval_valley', 'catapult', '#b45309', '#facc15', '#94a3b8'],
  'STR-019': ['coastal_cliff', 'viking_longboat', '#b45309', '#f59e0b', '#38bdf8'],
  'STR-020': ['tactical_grid', 'flip_tiles', '#38bdf8', '#facc15', '#1e293b'],

  // MULTIPLAYER (MUL-001..020)
  'MUL-001': ['medieval_valley', 'crown_duel', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-002': ['floodlit_stadium', 'nitro_soccer', '#38bdf8', '#ef4444', '#facc15'],
  'MUL-003': ['tropical_archipelago', 'bumper_island', '#38bdf8', '#ef4444', '#fde047'],
  'MUL-004': ['fiesta_carnival', 'board_dice', '#a855f7', '#facc15', '#22c55e'],
  'MUL-005': ['cyber_tunnel', 'dodgeball_2p', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-006': ['dojo_hall', 'sumo_giants', '#38bdf8', '#ef4444', '#facc15'],
  'MUL-007': ['quarry_dirt', 'tank_duel', '#38bdf8', '#ef4444', '#facc15'],
  'MUL-008': ['arcade_cabinet', 'air_hockey', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-009': ['floodlit_stadium', 'kart', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-010': ['medieval_valley', 'castle_duel', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-011': ['cyber_tunnel', 'volleyball_net', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-012': ['fiesta_carnival', 'paint_splash', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-013': ['floodlit_stadium', 'tug_of_war', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-014': ['desert_dunes', 'high_noon', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-015': ['arcade_cabinet', 'connect4', '#facc15', '#ef4444', '#2563eb'],
  'MUL-016': ['arcade_cabinet', 'reversi', '#38bdf8', '#f43f5e', '#16a34a'],
  'MUL-017': ['fiesta_carnival', 'slap_hand', '#22c55e', '#ef4444', '#facc15'],
  'MUL-018': ['cyber_tunnel', 'pingpong_paddle', '#38bdf8', '#f43f5e', '#facc15'],
  'MUL-019': ['sky_islands', 'balloon_stomp', '#facc15', '#38bdf8', '#f43f5e'],
  'MUL-020': ['tactical_grid', 'tictactoe', '#38bdf8', '#f43f5e', '#facc15'],

  // CASUAL & ARCADE (CAS-001..020)
  'CAS-001': ['arcade_cabinet', 'pinball', '#38bdf8', '#f43f5e', '#facc15'],
  'CAS-002': ['cyber_tunnel', 'rhythm_notes', '#a855f7', '#38bdf8', '#facc15'],
  'CAS-003': ['sky_islands', 'brick_breaker', '#facc15', '#38bdf8', '#ef4444'],
  'CAS-004': ['dojo_hall', 'katana_sushi', '#fb7185', '#38bdf8', '#ffffff'],
  'CAS-005': ['space_orbit', 'helix_tower', '#38bdf8', '#a855f7', '#facc15'],
  'CAS-006': ['koi_pond', 'bubble_cannon', '#38bdf8', '#facc15', '#22c55e'],
  'CAS-007': ['city_skyline', 'stacker_blocks', '#38bdf8', '#a855f7', '#facc15'],
  'CAS-008': ['space_orbit', 'color_ring', '#38bdf8', '#facc15', '#ec4899'],
  'CAS-009': ['fiesta_carnival', 'pinata', '#f472b6', '#facc15', '#22c55e'],
  'CAS-010': ['cyber_tunnel', 'neon_snake', '#22c55e', '#facc15', '#38bdf8'],
  'CAS-011': ['orchard_barn', 'fruit_crate', '#ef4444', '#facc15', '#4ade80'],
  'CAS-012': ['arcade_cabinet', 'magnet_claw', '#facc15', '#38bdf8', '#ef4444'],
  'CAS-013': ['sky_islands', 'flappy_bird', '#fde047', '#22c55e', '#ffffff'],
  'CAS-014': ['arcade_cabinet', 'piano_keys', '#38bdf8', '#ffffff', '#090d16'],
  'CAS-015': ['dojo_hall', 'knife_wheel', '#b45309', '#e2e8f0', '#ef4444'],
  'CAS-016': ['tactical_grid', 'grid_2048', '#38bdf8', '#facc15', '#ec4899'],
  'CAS-017': ['fiesta_carnival', 'coin_pusher', '#facc15', '#38bdf8', '#94a3b8'],
  'CAS-018': ['orchard_barn', 'gopher', '#facc15', '#22c55e', '#78350f'],
  'CAS-019': ['sky_islands', 'paper_plane', '#f8fafc', '#facc15', '#38bdf8'],
  'CAS-020': ['floodlit_stadium', 'spinning_top', '#38bdf8', '#f43f5e', '#facc15']
};

export function drawDailySkyIslandsCover(ctx, w, h) {
  const img = loadUiImage('./assets/ui/daily-sky-isles.jpg', () => drawDailySkyIslandsCover(ctx, w, h));
  if (img) {
    drawImageCover(ctx, img, w, h);
    return;
  }
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0284c7'); sky.addColorStop(0.55, '#38bdf8'); sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

  const sun = ctx.createRadialGradient(w * 0.5, h * 0.28, 8, w * 0.5, h * 0.28, w * 0.45);
  sun.addColorStop(0, 'rgba(254, 249, 195, 0.85)'); sun.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = sun; ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  [
    [w * 0.14, h * 0.34, 22], [w * 0.21, h * 0.3, 28], [w * 0.28, h * 0.35, 20],
    [w * 0.72, h * 0.3, 24], [w * 0.79, h * 0.26, 30], [w * 0.87, h * 0.32, 22]
  ].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });

  const islands = [
    { cx: w * 0.18, cy: h * 0.72, rx: w * 0.14, ry: h * 0.12 },
    { cx: w * 0.84, cy: h * 0.68, rx: w * 0.13, ry: h * 0.11 },
    { cx: w * 0.51, cy: h * 0.64, rx: w * 0.27, ry: h * 0.17 }
  ];
  islands.forEach((isl, idx) => {
    const rockG = ctx.createLinearGradient(isl.cx - isl.rx, isl.cy, isl.cx + isl.rx, isl.cy + isl.ry * 2.1);
    rockG.addColorStop(0, '#9a5b32'); rockG.addColorStop(1, '#5c2e14');
    ctx.fillStyle = rockG;
    ctx.beginPath();
    ctx.moveTo(isl.cx - isl.rx, isl.cy);
    ctx.quadraticCurveTo(isl.cx - isl.rx * 0.4, isl.cy + isl.ry * 2.1, isl.cx, isl.cy + isl.ry * 2.3);
    ctx.quadraticCurveTo(isl.cx + isl.rx * 0.45, isl.cy + isl.ry * 1.9, isl.cx + isl.rx, isl.cy);
    ctx.closePath(); ctx.fill();

    const turfG = ctx.createLinearGradient(0, isl.cy - isl.ry * 0.5, 0, isl.cy + isl.ry * 0.4);
    turfG.addColorStop(0, '#86efac'); turfG.addColorStop(1, '#16a34a');
    ctx.fillStyle = turfG;
    ctx.beginPath(); ctx.ellipse(isl.cx, isl.cy, isl.rx * 1.03, isl.ry * 0.45, 0, 0, Math.PI * 2); ctx.fill();

    if (idx === 2) {
      const wf = ctx.createLinearGradient(0, isl.cy, 0, h);
      wf.addColorStop(0, 'rgba(224, 242, 254, 0.95)'); wf.addColorStop(1, 'rgba(186, 230, 253, 0.25)');
      ctx.fillStyle = wf; ctx.fillRect(isl.cx - 8, isl.cy + 4, 15, h - isl.cy);
      ctx.fillStyle = '#15803d';
      ctx.beginPath(); ctx.arc(isl.cx - 46, isl.cy - 12, 14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(isl.cx + 46, isl.cy - 10, 12, 0, Math.PI * 2); ctx.fill();
    }
  });

  const cx = w * 0.51; const cy = h * 0.6;
  ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(cx - 34, cy - 30, 68, 32, 3); ctx.fill();
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(cx - 44, cy - 48, 17, 50); ctx.fillRect(cx + 27, cy - 48, 17, 50);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 13, cy - 68, 26, 68);
  ctx.fillStyle = '#38bdf8'; ctx.fillRect(cx - 5, cy - 54, 10, 14);
  ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(cx, cy, 9, Math.PI, 0); ctx.fill();

  [[cx - 35.5, cy - 48, 12, 20], [cx + 35.5, cy - 48, 12, 20], [cx, cy - 68, 17, 26]].forEach(([rx, ry, rw, rh]) => {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.moveTo(rx - rw, ry); ctx.lineTo(rx, ry - rh); ctx.lineTo(rx + rw, ry); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(rx - 1, ry - rh - 10, 2, 10); ctx.fillRect(rx + 1, ry - rh - 10, 8, 5);
  });
}

function drawBiomeBackdrop(ctx, w, h, biome, c1, c2, c3, rand) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (biome === 'sunset_bridge' || biome === 'desert_dunes') {
    sky.addColorStop(0, '#1e1b4b'); sky.addColorStop(0.55, '#b45309'); sky.addColorStop(1, '#451a03');
  } else if (biome === 'touge_night' || biome === 'cyber_tunnel' || biome === 'space_orbit' || biome === 'tactical_grid' || biome === 'arcade_cabinet') {
    sky.addColorStop(0, '#020617'); sky.addColorStop(0.6, '#0f172a'); sky.addColorStop(1, '#1e1b4b');
  } else if (biome === 'alpine_snow' || biome === 'ice_rink' || biome === 'sky_islands') {
    sky.addColorStop(0, '#0369a1'); sky.addColorStop(0.58, '#7dd3fc'); sky.addColorStop(1, '#e0f2fe');
  } else if (biome === 'origami_parchment') {
    sky.addColorStop(0, '#fef3c7'); sky.addColorStop(1, '#e7d2b5');
  } else if (biome === 'orchard_barn' || biome === 'countryside_rally' || biome === 'medieval_valley') {
    sky.addColorStop(0, '#0284c7'); sky.addColorStop(0.56, '#7dd3fc'); sky.addColorStop(1, '#15803d');
  } else if (biome === 'subterranean_cave' || biome === 'quarry_dirt') {
    sky.addColorStop(0, '#1c0f13'); sky.addColorStop(0.58, '#451a03'); sky.addColorStop(1, '#090d16');
  } else if (biome === 'bistro_kitchen' || biome === 'dojo_hall' || biome === 'fiesta_carnival') {
    sky.addColorStop(0, '#27170d'); sky.addColorStop(0.6, '#431407'); sky.addColorStop(1, '#1c1917');
  } else {
    sky.addColorStop(0, '#0f172a'); sky.addColorStop(0.6, '#1e293b'); sky.addColorStop(1, '#090d16');
  }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

  // Atmospheric radial bloom keyed to game palette
  const orb = ctx.createRadialGradient(w * (0.28 + rand() * 0.44), h * 0.32, 6, w * 0.5, h * 0.4, w * 0.58);
  orb.addColorStop(0, c3 + 'aa'); orb.addColorStop(0.45, c1 + '44'); orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb; ctx.fillRect(0, 0, w, h);

  if (biome === 'sunset_bridge') {
    ctx.fillStyle = 'rgba(12, 34, 64, 0.72)'; ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.2); ctx.lineTo(w * 0.3, h * 0.75);
    ctx.moveTo(w * 0.7, h * 0.25); ctx.lineTo(w * 0.7, h * 0.75); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.24); ctx.lineTo(w * (0.12 + i * 0.12), h * 0.68); ctx.stroke();
    }
  } else if (biome === 'space_orbit') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 20; i++) ctx.fillRect(rand() * w, rand() * h * 0.78, 2, 2);
    ctx.strokeStyle = c1 + '99'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(w * 0.78, h * 0.28, 38, 12, -0.3, 0, Math.PI * 2); ctx.stroke();
  } else if (biome === 'floodlit_stadium') {
    ctx.fillStyle = '#15803d'; ctx.fillRect(0, h * 0.56, w, h * 0.44);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.1, h * 0.62, w * 0.8, h * 0.3);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.25)';
    ctx.beginPath(); ctx.moveTo(w * 0.15, h * 0.1); ctx.lineTo(w * 0.05, h * 0.65); ctx.lineTo(w * 0.4, h * 0.65); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w * 0.85, h * 0.1); ctx.lineTo(w * 0.6, h * 0.65); ctx.lineTo(w * 0.95, h * 0.65); ctx.fill();
  } else if (biome === 'origami_parchment') {
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.15)'; ctx.lineWidth = 1;
    for (let y = 20; y < h; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  } else if (biome === 'cyber_tunnel' || biome === 'tactical_grid' || biome === 'arcade_cabinet') {
    ctx.strokeStyle = c1 + '38'; ctx.lineWidth = 1.5;
    for (let x = 0; x <= w; x += 28) { ctx.beginPath(); ctx.moveTo(x, h * 0.55); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = h * 0.55; y <= h; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  } else if (biome === 'koi_pond' || biome === 'tropical_archipelago' || biome === 'coastal_cliff') {
    const sea = ctx.createLinearGradient(0, h * 0.54, 0, h);
    sea.addColorStop(0, '#0284c7'); sea.addColorStop(1, '#064e3b');
    ctx.fillStyle = sea; ctx.fillRect(0, h * 0.54, w, h * 0.46);
  } else if (biome === 'fiesta_carnival') {
    const bCols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = bCols[i % bCols.length];
      ctx.beginPath(); ctx.moveTo(i * (w / 9), 0); ctx.lineTo((i + 0.5) * (w / 9), 22); ctx.lineTo((i + 1) * (w / 9), 0); ctx.fill();
    }
  } else if (biome === 'orchard_barn') {
    ctx.fillStyle = '#15803d'; ctx.fillRect(0, h * 0.6, w, h * 0.4);
    ctx.fillStyle = '#991b1b'; ctx.fillRect(w * 0.08, h * 0.34, 48, 36);
    ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.moveTo(w * 0.06, h * 0.34); ctx.lineTo(w * 0.08 + 24, h * 0.22); ctx.lineTo(w * 0.08 + 52, h * 0.34); ctx.fill();
  } else if (biome === 'city_skyline') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    for (let x = 0; x < w; x += 28) {
      const bh = h * (0.22 + ((x * 17) % 34) / 100);
      ctx.fillRect(x, h - bh, 24, bh);
      ctx.fillStyle = c3 + '55';
      ctx.fillRect(x + 5, h - bh + 8, 5, 5);
      ctx.fillRect(x + 14, h - bh + 16, 5, 5);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    }
  } else if (biome === 'alpine_snow' || biome === 'ice_rink') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w * 0.28, h * 0.42); ctx.lineTo(w * 0.55, h * 0.66); ctx.lineTo(w * 0.82, h * 0.38); ctx.lineTo(w, h * 0.65); ctx.lineTo(w, h); ctx.fill();
  } else if (biome === 'desert_dunes') {
    ctx.fillStyle = '#d97706';
    ctx.beginPath(); ctx.moveTo(0, h); ctx.quadraticCurveTo(w * 0.3, h * 0.52, w * 0.65, h * 0.72); ctx.quadraticCurveTo(w * 0.85, h * 0.58, w, h * 0.75); ctx.lineTo(w, h); ctx.fill();
  } else if (biome === 'bistro_kitchen' || biome === 'dojo_hall') {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, h * 0.72); ctx.lineTo(w, h * 0.72); ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(9, 13, 22, 0.55)';
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.62);
    ctx.lineTo(w * 0.28, h * 0.44); ctx.lineTo(w * 0.54, h * 0.58);
    ctx.lineTo(w * 0.82, h * 0.4); ctx.lineTo(w, h * 0.56); ctx.lineTo(w, h); ctx.fill();
  }
}

function drawMotifHero(ctx, w, h, motif, c1, c2, c3, rand) {
  const cx = w * 0.5;
  const cy = h * 0.56;

  // Racing & Vehicles
  if (['hypercar', 'drift_car', 'rally_car', 'taxi', 'dragster', 'hover_pod', 'kart', 'cargo_truck', 'monster_truck', 'hill_climber'].includes(motif)) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.moveTo(w * 0.4, h * 0.52); ctx.lineTo(w * 0.6, h * 0.52); ctx.lineTo(w * 0.94, h); ctx.lineTo(w * 0.06, h); ctx.fill();
    ctx.strokeStyle = c3; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.54); ctx.lineTo(w * 0.5, h); ctx.stroke(); ctx.setLineDash([]);
    const bw = motif === 'monster_truck' ? w * 0.36 : w * 0.38;
    const bh = motif === 'monster_truck' || motif === 'cargo_truck' ? h * 0.24 : h * 0.16;
    const carG = ctx.createLinearGradient(cx - bw / 2, cy - bh * 0.3, cx + bw / 2, cy + bh);
    carG.addColorStop(0, c1); carG.addColorStop(1, c2);
    ctx.fillStyle = carG; ctx.beginPath(); ctx.roundRect(cx - bw / 2, cy + 4, bw, bh, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(cx - bw * 0.44, cy + 5, bw * 0.88, 3);
    ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.roundRect(cx - bw * 0.3, cy - bh * 0.38, bw * 0.6, bh * 0.56, 7); ctx.fill();
    ctx.fillStyle = 'rgba(56,189,248,0.35)'; ctx.beginPath(); ctx.roundRect(cx - bw * 0.25, cy - bh * 0.32, bw * 0.5, bh * 0.22, 4); ctx.fill();
    // Spoiler & glowing tail lights
    ctx.fillStyle = '#0f172a'; ctx.fillRect(cx - bw * 0.38, cy - bh * 0.15, bw * 0.76, 4);
    ctx.fillStyle = c3; ctx.fillRect(cx - bw * 0.46, cy + bh * 0.45, 16, 6); ctx.fillRect(cx + bw * 0.46 - 16, cy + bh * 0.45, 16, 6);
    if (motif === 'monster_truck' || motif === 'hill_climber') {
      ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.arc(cx - bw * 0.32, cy + bh + 4, 14, 0, Math.PI * 2); ctx.arc(cx + bw * 0.32, cy + bh + 4, 14, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (motif === 'traffic_lanes' || motif === 'parking_bay') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(cx - 56, cy - 42, 112, 84);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(cx - 52, cy - 38, 104, 76);
    ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(cx - 42, cy - 26, 44, 20, 4); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.roundRect(cx + 8, cy - 8, 22, 38, 4); ctx.fill();
    ctx.fillStyle = c3; ctx.beginPath(); ctx.roundRect(cx - 32, cy + 8, 32, 18, 4); ctx.fill();
    return;
  }
  if (motif === 'stunt_ramp') {
    ctx.strokeStyle = c1; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 1.75); ctx.stroke();
    ctx.fillStyle = c3; ctx.beginPath(); ctx.roundRect(cx - 12, cy - 44, 26, 12, 4); ctx.fill();
    return;
  }
  if (motif === 'moto' || motif === 'velodrome_bike') {
    ctx.strokeStyle = c3; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx - 26, cy + 16, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 26, cy + 16, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(cx - 24, cy - 8, 48, 20, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - 2, cy - 18, 10, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'speedboat' || motif === 'pirate_ship' || motif === 'viking_longboat' || motif === 'kayak_paddles' || motif === 'submarine') {
    ctx.fillStyle = motif === 'submarine' ? '#facc15' : c2;
    ctx.beginPath(); ctx.moveTo(cx - 46, cy + 6); ctx.lineTo(cx + 46, cy + 6); ctx.lineTo(cx + 32, cy + 26); ctx.lineTo(cx - 32, cy + 26); ctx.closePath(); ctx.fill();
    if (motif === 'submarine') {
      ctx.fillStyle = '#0ea5e9'; ctx.beginPath(); ctx.arc(cx - 18, cy + 15, 5, 0, Math.PI * 2); ctx.arc(cx, cy + 15, 5, 0, Math.PI * 2); ctx.arc(cx + 18, cy + 15, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy + 6); ctx.lineTo(cx, cy - 18); ctx.lineTo(cx + 12, cy - 18); ctx.stroke();
    } else if (motif === 'pirate_ship' || motif === 'viking_longboat') {
      ctx.fillStyle = '#FFF0DC'; ctx.fillRect(cx - 3, cy - 36, 5, 42);
      ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(cx + 2, cy - 34); ctx.lineTo(cx + 32, cy - 14); ctx.lineTo(cx + 2, cy + 2); ctx.fill();
    }
    return;
  }

  // Simulation Icons (Bespoke recognizable illustrations!)
  if (motif === 'coffee_cup') {
    ctx.fillStyle = '#FFF0DC'; ctx.beginPath(); ctx.roundRect(cx - 26, cy - 12, 48, 42, [4, 4, 18, 18]); ctx.fill();
    ctx.strokeStyle = '#FFF0DC'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx + 24, cy + 6, 11, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.ellipse(cx - 2, cy - 10, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 11, cy - 22); ctx.quadraticCurveTo(cx + i * 11 - 6, cy - 34, cx + i * 11 + 2, cy - 44); ctx.stroke(); }
    return;
  }
  if (motif === 'pizza_oven') {
    ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(cx, cy + 14, 44, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.arc(cx, cy + 14, 24, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx, cy + 22, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc2626'; [[-9, 16], [8, 18], [0, 29], [11, 28]].forEach(([ox, oy]) => { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 4, 0, Math.PI * 2); ctx.fill(); });
    return;
  }
  if (motif === 'sushi_belt' || motif === 'katana_sushi') {
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 14; ctx.beginPath(); ctx.ellipse(cx, cy + 8, 52, 20, 0, 0, Math.PI * 2); ctx.stroke();
    [[-30, 8, '#fb7185'], [0, -8, '#f97316'], [30, 8, '#4ade80']].forEach(([ox, oy, top]) => {
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(cx + ox - 12, cy + oy - 6, 24, 14, 5); ctx.fill();
      ctx.fillStyle = top; ctx.beginPath(); ctx.roundRect(cx + ox - 10, cy + oy - 11, 20, 8, 4); ctx.fill();
    });
    return;
  }
  if (motif === 'chef_dishes') {
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(cx - 14, cy - 22, 14, 0, Math.PI * 2); ctx.arc(cx + 14, cy - 22, 14, 0, Math.PI * 2); ctx.arc(cx, cy - 28, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 18, cy - 18, 36, 24);
    ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(cx, cy + 24, 34, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(cx - 40, cy + 24, 80, 6);
    return;
  }
  if (motif === 'medbay_cross') {
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(cx - 34, cy - 26, 68, 54, 10); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.fillRect(cx - 8, cy - 18, 16, 38); ctx.fillRect(cx - 19, cy - 7, 38, 16);
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 52, cy + 36); ctx.lineTo(cx - 14, cy + 36); ctx.lineTo(cx - 4, cy + 20); ctx.lineTo(cx + 6, cy + 44); ctx.lineTo(cx + 14, cy + 36); ctx.lineTo(cx + 52, cy + 36); ctx.stroke();
    return;
  }
  if (motif === 'atc_radar') {
    ctx.fillStyle = '#022c22'; ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2;
    [14, 26, 38].forEach((r) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); });
    ctx.fillStyle = 'rgba(74,222,128,0.28)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 38, -0.9, -0.2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx + 16, cy - 12, 4, 0, Math.PI * 2); ctx.arc(cx - 20, cy + 14, 3.5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'rollercoaster') {
    ctx.strokeStyle = c1; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx - 58, cy + 26); ctx.bezierCurveTo(cx - 10, cy + 26, cx - 28, cy - 38, cx, cy - 38); ctx.bezierCurveTo(cx + 28, cy - 38, cx + 10, cy + 26, cx + 58, cy + 26); ctx.stroke();
    ctx.fillStyle = c3; ctx.fillRect(cx - 14, cy - 46, 28, 10);
    return;
  }
  if (motif === 'harbor_crane') {
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - 32, cy + 32); ctx.lineTo(cx - 32, cy - 34); ctx.lineTo(cx + 38, cy - 22); ctx.stroke();
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + 20, cy - 24); ctx.lineTo(cx + 20, cy + 2); ctx.stroke();
    ctx.fillStyle = c1; ctx.fillRect(cx + 2, cy + 2, 36, 22);
    return;
  }
  if (motif === 'dev_studio') {
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(cx - 42, cy - 26, 84, 50, 6); ctx.fill();
    ctx.strokeStyle = c1; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(cx - 30, cy - 14, 28, 5);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(cx - 22, cy - 4, 42, 5);
    ctx.fillStyle = '#f472b6'; ctx.fillRect(cx - 30, cy + 6, 36, 5);
    ctx.fillStyle = '#64748b'; ctx.fillRect(cx - 14, cy + 24, 28, 8);
    return;
  }
  if (motif === 'water_bomber') {
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.roundRect(cx - 38, cy - 16, 76, 16, 8); ctx.fill();
    ctx.fillStyle = '#dc2626'; ctx.fillRect(cx - 12, cy - 26, 24, 10);
    ctx.fillStyle = '#38bdf8';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(cx - 20 + i * 8, cy + 12 + (i % 2) * 8, 7, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  if (motif === 'grocery_scanner') {
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(cx - 30, cy - 22, 60, 40);
    ctx.fillStyle = '#0f172a';
    for (let x = -22; x <= 20; x += 7) ctx.fillRect(cx + x, cy - 14, (Math.abs(x) % 2) + 2, 24);
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 42, cy - 2); ctx.lineTo(cx + 42, cy - 2); ctx.stroke();
    return;
  }
  if (motif === 'car_wash') {
    ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(cx - 28, cy + 4, 56, 20, 7); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx - 28, cy - 6, 16, 0, Math.PI * 2); ctx.arc(cx + 28, cy - 6, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; [[-14, -22], [0, -26], [14, -20], [6, -10]].forEach(([ox, oy]) => { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 6, 0, Math.PI * 2); ctx.fill(); });
    return;
  }
  if (motif === 'mail_parcels') {
    ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.roundRect(cx - 34, cy - 18, 68, 44, 5); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.fillRect(cx - 34, cy - 2, 68, 10);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(cx + 12, cy - 12, 16, 10);
    return;
  }
  if (motif === 'zoo_lions') {
    ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(cx, cy, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx - 6, cy - 4, 3, 0, Math.PI * 2); ctx.arc(cx + 6, cy - 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 4, cy + 4); ctx.lineTo(cx + 4, cy + 4); ctx.lineTo(cx, cy + 9); ctx.fill();
    return;
  }
  if (motif === 'power_grid') {
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 24, cy + 30); ctx.lineTo(cx, cy - 30); ctx.lineTo(cx + 24, cy + 30); ctx.moveTo(cx - 32, cy - 10); ctx.lineTo(cx + 32, cy - 10); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(cx + 6, cy - 26); ctx.lineTo(cx - 12, cy + 4); ctx.lineTo(cx + 2, cy + 4); ctx.lineTo(cx - 8, cy + 28); ctx.lineTo(cx + 16, cy - 4); ctx.lineTo(cx + 2, cy - 4); ctx.closePath(); ctx.fill();
    return;
  }
  if (motif === 'farm_horizon') {
    ctx.fillStyle = '#dc2626'; ctx.fillRect(cx - 26, cy - 8, 52, 34);
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3; ctx.strokeRect(cx - 12, cy + 4, 24, 22);
    ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.moveTo(cx - 34, cy - 8); ctx.lineTo(cx, cy - 32); ctx.lineTo(cx + 34, cy - 8); ctx.fill();
    return;
  }
  if (motif === 'steam_train') {
    ctx.fillStyle = '#475569'; ctx.fillRect(0, cy + 22, w, 6);
    ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(cx - 42, cy - 12, 74, 32, 6); ctx.fill();
    ctx.fillStyle = c2; ctx.fillRect(cx + 14, cy - 26, 12, 16);
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(cx - 24, cy + 22, 9, 0, Math.PI * 2); ctx.arc(cx + 12, cy + 22, 9, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // Puzzle / Casual / Strategy / Arcade Specifics
  if (motif === 'pinball') {
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(w * 0.24, h * 0.18, w * 0.52, h * 0.72, 14); ctx.fill();
    ctx.strokeStyle = c1; ctx.lineWidth = 3; ctx.stroke();
    [[-24, -14, c2], [0, -28, c3], [24, -14, c1]].forEach(([ox, oy, col]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 11, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(cx + 6, cy + 12, 8, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'pinata') {
    ctx.strokeStyle = '#FFF0DC'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, cy - 22); ctx.stroke();
    ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(cx - 24, cy - 22, 48, 42, 8); ctx.fill();
    ctx.fillStyle = c2; ctx.fillRect(cx - 24, cy - 6, 48, 8); ctx.fillStyle = c3; ctx.fillRect(cx - 24, cy + 6, 48, 8);
    return;
  }
  if (motif === 'fruit_crate') {
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 5; ctx.strokeRect(w * 0.22, h * 0.36, w * 0.56, h * 0.52);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(cx - 24, cy + 16, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx + 12, cy + 12, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(cx + 36, cy + 20, 14, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'tug_of_war') {
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(w * 0.14, cy + 12); ctx.lineTo(w * 0.86, cy + 12); ctx.stroke();
    ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(w * 0.16, cy - 16, 28, 46, 8); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.roundRect(w * 0.84 - 28, cy - 16, 28, 46, 8); ctx.fill();
    ctx.fillStyle = c3; ctx.fillRect(cx - 4, cy - 4, 8, 28);
    return;
  }
  if (motif === 'froggy_lily') {
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.ellipse(cx, cy + 20, 38, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - 8, cy - 14, 6, 0, Math.PI * 2); ctx.arc(cx + 8, cy - 14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fb7185'; ctx.fillRect(cx, cy - 4, 34, 4);
    return;
  }
  if (motif === 'knife_wheel' || motif === 'dartboard' || motif === 'archery_target' || motif === 'color_ring') {
    [32, 22, 12].forEach((r, idx) => { ctx.fillStyle = [c1, '#f8fafc', c2][idx]; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = c3; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    if (motif === 'knife_wheel') {
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) { const a = i * 1.4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); ctx.lineTo(cx + Math.cos(a) * 46, cy + Math.sin(a) * 46); ctx.stroke(); }
    } else {
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 34, cy - 28); ctx.stroke();
    }
    return;
  }
  if (motif === 'pinball') {
    // Perspective 3D Neon Pinball Playfield
    ctx.fillStyle = '#090d16'; ctx.beginPath();
    ctx.moveTo(cx - 42, cy - 42); ctx.lineTo(cx + 42, cy - 42); ctx.lineTo(cx + 64, cy + 40); ctx.lineTo(cx - 64, cy + 40);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.stroke();
    [[-20, -18, '#f43f5e'], [18, -22, '#facc15'], [0, 2, '#38bdf8']].forEach(([bx, by, col]) => {
      const bg = ctx.createRadialGradient(cx + bx - 3, cy + by - 3, 2, cx + bx, cy + by, 14);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, col); bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx + bx, cy + by, 12, 0, Math.PI * 2); ctx.fill();
    });
    // Flippers & chrome ball streak
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 40, cy + 24); ctx.lineTo(cx - 12, cy + 32); ctx.moveTo(cx + 40, cy + 24); ctx.lineTo(cx + 12, cy + 32); ctx.stroke();
    ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(cx - 10, cy + 16, 7, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'air_hockey') {
    ctx.fillStyle = '#091124'; ctx.beginPath();
    ctx.moveTo(cx - 56, cy - 28); ctx.lineTo(cx + 56, cy - 28); ctx.lineTo(cx + 68, cy + 32); ctx.lineTo(cx - 68, cy + 32);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(244,63,94,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy - 28); ctx.lineTo(cx, cy + 32); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.ellipse(cx - 32, cy + 4, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.ellipse(cx + 34, cy - 2, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.ellipse(cx, cy + 2, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'shadow_twins' || motif === 'ninja_wall') {
    // Split golden sunset vs deep shadow + ninja silhouette
    ctx.fillStyle = '#1e1b4b'; ctx.beginPath(); ctx.moveTo(cx - 64, cy + 34); ctx.lineTo(cx + 64, cy + 34); ctx.lineTo(cx + 48, cy + 12); ctx.lineTo(cx - 48, cy + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.arc(cx, cy - 12, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 18, cy + 20); ctx.lineTo(cx - 8, cy - 2); ctx.lineTo(cx + 8, cy - 2); ctx.lineTo(cx + 22, cy + 20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx + 2, cy - 6, 26, -0.9, 0.7); ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.fillRect(cx - 12, cy - 15, 24, 4);
    return;
  }
  if (motif === 'skyport_city') {
    // Futuristic glass spires + monorail + airship
    [[-34, 48, 18], [-12, 64, 22], [14, 52, 20], [38, 38, 16]].forEach(([ox, bh, bw], idx) => {
      const bg = ctx.createLinearGradient(cx + ox, cy + 32 - bh, cx + ox, cy + 32);
      bg.addColorStop(0, idx % 2 === 0 ? c1 : '#818cf8'); bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(cx + ox - bw / 2, cy + 32 - bh, bw, bh, 4); ctx.fill();
    });
    ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.ellipse(cx + 12, cy - 26, 24, 9, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.fillRect(cx - 56, cy + 16, 112, 4);
    return;
  }
  if (motif === 'crown_duel') {
    // Royal crown + duelists
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(cx - 24, cy - 6); ctx.lineTo(cx - 28, cy - 32); ctx.lineTo(cx - 10, cy - 18); ctx.lineTo(cx, cy - 38); ctx.lineTo(cx + 10, cy - 18); ctx.lineTo(cx + 28, cy - 32); ctx.lineTo(cx + 24, cy - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx - 28, cy + 18, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(cx + 28, cy + 18, 14, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (['grid_2048', 'tictactoe', 'reversi', 'connect4', 'flip_tiles', 'nonogram_grid', 'slide_15', 'number_tiles', 'letter_tiles', 'flower_pairs', 'mecha_grid'].includes(motif)) {
    const tileCols = ['#f97316', '#facc15', '#ec4899', '#38bdf8', '#a855f7', '#22c55e'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const col = tileCols[(r * 3 + c) % tileCols.length];
      const tx = cx - 48 + c * 33, ty = cy - 44 + r * 30;
      const tg = ctx.createLinearGradient(tx, ty, tx, ty + 26);
      tg.addColorStop(0, col); tg.addColorStop(1, '#1e293b');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.roundRect(tx, ty, 29, 26, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
      if (motif === 'letter_tiles' || motif === 'number_tiles' || motif === 'grid_2048' || motif === 'slide_15') {
        ctx.fillStyle = '#ffffff'; ctx.font = '800 11px sans-serif'; ctx.textAlign = 'center';
        const lbl = motif === 'letter_tiles' ? 'VORTEXARC'[r * 3 + c] : String(2 ** (r * 3 + c + 1));
        ctx.fillText(lbl, cx - 33.5 + c * 33, cy - 27 + r * 30);
      }
    }
    return;
  }
  if (motif === 'origami_knight' || motif === 'origami_crane' || motif === 'paper_plane') {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.moveTo(cx + 34, cy - 24); ctx.lineTo(cx - 34, cy - 2); ctx.lineTo(cx - 4, cy + 12); ctx.lineTo(cx + 12, cy + 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(cx + 34, cy - 24); ctx.lineTo(cx - 4, cy + 12); ctx.lineTo(cx + 12, cy + 28); ctx.closePath(); ctx.fill();
    return;
  }
  if (motif === 'flappy_bird') {
    ctx.fillStyle = '#22c55e'; ctx.fillRect(w * 0.72, 0, 26, h * 0.35); ctx.fillRect(w * 0.72, h * 0.65, 26, h * 0.35);
    ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(cx - 16, cy - 4, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.moveTo(cx + 2, cy - 6); ctx.lineTo(cx + 16, cy); ctx.lineTo(cx + 2, cy + 6); ctx.fill();
    return;
  }
  if (motif === 'alchemy_vials' || motif === 'alchemy_leaf' || motif === 'biodome_plants') {
    [[-24, c1], [0, c3], [24, c2]].forEach(([ox, col], idx) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx + ox, cy + 10 - (idx % 2) * 8, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(cx + ox - 4, cy - 16, 8, 16);
    });
    return;
  }
  if (motif === 'prism_spectrum' || motif === 'mirror_laser') {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w * 0.14, cy); ctx.lineTo(cx - 10, cy); ctx.stroke();
    ['#ef4444', '#facc15', '#22c55e', '#38bdf8'].forEach((col, i) => {
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + 10, cy - 4 + i * 3); ctx.lineTo(w * 0.88, cy - 26 + i * 16); ctx.stroke();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx + 28, cy + 22); ctx.lineTo(cx - 28, cy + 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    return;
  }
  if (motif === 'circuit_node' || motif === 'firewall_shield') {
    ctx.strokeStyle = c1; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 52, cy); ctx.lineTo(cx + 52, cy); ctx.moveTo(cx, cy - 36); ctx.lineTo(cx, cy + 36); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(cx - 22, cy - 22, 44, 44, 8); ctx.fill(); ctx.strokeStyle = c3; ctx.stroke();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'piano_keys' || motif === 'rhythm_notes') {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = motif === 'rhythm_notes' ? [c1, c2, c3, '#38bdf8', '#a855f7', '#4ade80'][i] : '#f8fafc';
      ctx.fillRect(cx - 48 + i * 16, cy - 24, 14, 48);
    }
    if (motif === 'piano_keys') {
      ctx.fillStyle = '#0f172a';
      [0, 1, 3, 4].forEach((i) => ctx.fillRect(cx - 38 + i * 16, cy - 24, 9, 28));
    }
    return;
  }
  if (motif === 'brick_breaker') {
    [c1, c2, c3].forEach((col, r) => {
      for (let c = 0; c < 4; c++) { ctx.fillStyle = col; ctx.fillRect(cx - 52 + c * 27, cy - 34 + r * 12, 24, 9); }
    });
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.roundRect(cx - 28, cy + 24, 56, 8, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + 6, cy + 8, 6, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'neon_snake') {
    ctx.strokeStyle = c1; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 44, cy + 16); ctx.lineTo(cx - 12, cy + 16); ctx.lineTo(cx - 12, cy - 16); ctx.lineTo(cx + 28, cy - 16); ctx.stroke();
    ctx.fillStyle = c3; ctx.beginPath(); ctx.arc(cx + 42, cy - 16, 7, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'boxing_gloves' || motif === 'slap_hand' || motif === 'karate_kick') {
    ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(cx - 44, cy - 18, 34, 34, 14); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.roundRect(cx + 10, cy - 18, 34, 34, 14); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(cx, cy - 4, 10, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'bowling_pins' || motif === 'domino_chain' || motif === 'stacker_blocks') {
    [-22, 0, 22].forEach((ox, i) => {
      ctx.fillStyle = motif === 'stacker_blocks' ? [c1, c2, c3][i] : '#f8fafc';
      ctx.beginPath(); ctx.roundRect(cx + ox - 8, cy - 22 + Math.abs(ox) * 0.2, 16, 42, 6); ctx.fill();
      if (motif === 'bowling_pins') { ctx.fillStyle = '#ef4444'; ctx.fillRect(cx + ox - 6, cy - 10 + Math.abs(ox) * 0.2, 12, 4); }
    });
    return;
  }

  if (motif === 'board_dice') {
    [[-20, -10, c1, 5], [16, 8, '#f8fafc', 6]].forEach(([ox, oy, col]) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(cx + ox - 16, cy + oy - 16, 32, 32, 6); ctx.fill();
      ctx.fillStyle = col === c1 ? '#fff' : '#0f172a';
      [[-8, -8], [8, -8], [0, 0], [-8, 8], [8, 8]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(cx + ox + px, cy + oy + py, 2.5, 0, Math.PI * 2); ctx.fill(); });
    });
    return;
  }
  if (motif === 'chess_knight') {
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(cx - 18, cy + 28); ctx.lineTo(cx + 18, cy + 28); ctx.lineTo(cx + 10, cy + 2); ctx.lineTo(cx + 22, cy - 12); ctx.lineTo(cx + 4, cy - 28); ctx.lineTo(cx - 18, cy - 12); ctx.lineTo(cx - 6, cy + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c2; ctx.fillRect(cx - 22, cy + 28, 44, 8);
    return;
  }
  if (motif === 'treasure_chest') {
    ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.roundRect(cx - 32, cy - 4, 64, 34, 6); ctx.fill();
    ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(cx, cy - 4, 32, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.fillRect(cx - 32, cy - 6, 64, 6); ctx.fillRect(cx - 6, cy - 12, 12, 16);
    return;
  }
  if (motif === 'ski_slalom' || motif === 'skater_rail') {
    ctx.strokeStyle = c3; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(w * 0.16, cy + 28); ctx.lineTo(w * 0.84, cy - 12); ctx.stroke();
    ctx.fillStyle = c1; ctx.fillRect(cx - 26, cy - 28, 6, 40); ctx.fillStyle = c2; ctx.fillRect(cx + 20, cy - 36, 6, 40);
    return;
  }
  if (motif === 'tennis_court' || motif === 'volleyball_net' || motif === 'air_hockey') {
    ctx.fillStyle = motif === 'air_hockey' ? '#0f172a' : (motif === 'tennis_court' ? '#15803d' : '#d97706');
    ctx.beginPath(); ctx.roundRect(cx - 50, cy - 26, 100, 56, 6); ctx.fill();
    ctx.strokeStyle = motif === 'air_hockey' ? c1 : '#f8fafc'; ctx.lineWidth = 2; ctx.strokeRect(cx - 46, cy - 22, 92, 48);
    ctx.beginPath(); ctx.moveTo(cx, cy - 22); ctx.lineTo(cx, cy + 26); ctx.stroke();
    ctx.fillStyle = c3; ctx.beginPath(); ctx.arc(cx + 16, cy, 8, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'balloon_stomp' || motif === 'bubble_cannon') {
    [[-22, -8, c1], [6, -20, c3], [22, -2, c2], [-6, 10, '#38bdf8']].forEach(([ox, oy, col]) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(cx + ox - 4, cy + oy - 4, 3.5, 0, Math.PI * 2); ctx.fill();
    });
    return;
  }
  if (motif === 'pixel_invader' || motif === 'gallery_ducks' || motif === 'gopher') {
    ctx.fillStyle = c1;
    const rows = [[0,0,1,0,0,1,0,0],[0,0,0,1,1,0,0,0],[0,1,1,1,1,1,1,0],[1,1,0,1,1,0,1,1],[1,1,1,1,1,1,1,1],[1,0,1,0,0,1,0,1]];
    rows.forEach((r, ry) => r.forEach((v, rx) => { if (v) ctx.fillRect(cx - 32 + rx * 8, cy - 24 + ry * 8, 7, 7); }));
    return;
  }
  if (motif === 'magnet_claw' || motif === 'coin_pusher') {
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy - 42); ctx.lineTo(cx, cy - 16); ctx.moveTo(cx - 22, cy + 4); ctx.lineTo(cx, cy - 16); ctx.lineTo(cx + 22, cy + 4); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx - 12, cy + 18, 10, 0, Math.PI * 2); ctx.arc(cx + 12, cy + 18, 10, 0, Math.PI * 2); ctx.arc(cx, cy + 10, 10, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'helix_tower' || motif === 'tectonic_blocks' || motif === 'aqueduct_water') {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = [c1, c2, c3, '#38bdf8'][i];
      ctx.beginPath(); ctx.roundRect(cx - 40 + (i % 2) * 10, cy - 30 + i * 16, 70, 11, 5); ctx.fill();
    }
    return;
  }
  if (motif === 'paint_splash' || motif === 'lantern' || motif === 'kitsune_mask') {
    ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(cx, cy, 28, 32, 0, 0, Math.PI * 2); ctx.fill();
    if (motif === 'kitsune_mask') {
      ctx.beginPath(); ctx.moveTo(cx - 24, cy - 18); ctx.lineTo(cx - 28, cy - 42); ctx.lineTo(cx - 6, cy - 26); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 24, cy - 18); ctx.lineTo(cx + 28, cy - 42); ctx.lineTo(cx + 6, cy - 26); ctx.fill();
    }
    ctx.fillStyle = c3; ctx.fillRect(cx - 16, cy - 34, 32, 6); ctx.fillRect(cx - 16, cy + 28, 32, 6);
    return;
  }
  if (motif === 'catapult' || motif === 'minecart' || motif === 'armored_convoy' || motif === 'tank_duel' || motif === 'trench_artillery') {
    ctx.fillStyle = c2; ctx.beginPath(); ctx.roundRect(cx - 32, cy - 6, 64, 24, 6); ctx.fill();
    ctx.strokeStyle = c1; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - 4, cy - 6); ctx.lineTo(cx + 34, cy - 28); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx - 18, cy + 20, 10, 0, Math.PI * 2); ctx.arc(cx + 18, cy + 20, 10, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (motif === 'hex_cluster' || motif === 'hex_banner' || motif === 'ant_colony') {
    [[-24, -12, c1], [0, -24, c3], [24, -12, c2], [-12, 12, c2], [12, 12, c1]].forEach(([ox, oy, col]) => {
      ctx.fillStyle = col; ctx.beginPath();
      for (let a = 0; a < 6; a++) { const ang = (a * Math.PI) / 3; const px = cx + ox + Math.cos(ang) * 14, py = cy + oy + Math.sin(ang) * 14; if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.fill();
    });
    return;
  }

  // Unified rich silhouettes for remaining fantasy / combat / sports / sci-fi / casual IDs
  ctx.save(); ctx.translate(cx, cy);
  if (motif.includes('castle') || motif.includes('bastion') || motif.includes('duel') || motif.includes('city') || motif.includes('temple') || motif.includes('citadel') || motif.includes('spire') || motif.includes('bunker')) {
    const t1 = ctx.createLinearGradient(-40, -30, -10, 28); t1.addColorStop(0, c1); t1.addColorStop(1, '#0f172a');
    const t2 = ctx.createLinearGradient(10, -24, 40, 28); t2.addColorStop(0, c2); t2.addColorStop(1, '#0f172a');
    ctx.fillStyle = t1; ctx.beginPath(); ctx.roundRect(-40, -28, 30, 58, 3); ctx.fill();
    ctx.fillStyle = t2; ctx.beginPath(); ctx.roundRect(10, -22, 30, 52, 3); ctx.fill();
    ctx.fillStyle = c3; ctx.beginPath(); ctx.roundRect(-14, -14, 28, 44, 3); ctx.fill();
    // Turret roofs & glowing windows
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.moveTo(-43, -28); ctx.lineTo(-25, -48); ctx.lineTo(-7, -28); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7, -22); ctx.lineTo(25, -42); ctx.lineTo(43, -22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-30, -14, 8, 10); ctx.fillRect(22, -8, 8, 10);
    ctx.beginPath(); ctx.arc(0, 18, 7, Math.PI, 0); ctx.fill(); ctx.fillRect(-7, 18, 14, 12);
  } else if (motif.includes('ball') || motif.includes('soccer') || motif.includes('hoop') || motif.includes('golf') || motif.includes('billiard') || motif.includes('hockey') || motif.includes('cricket') || motif.includes('tennis') || motif.includes('pingpong') || motif.includes('spell_orb')) {
    const bg = ctx.createRadialGradient(-8, -8, 3, 0, 0, 28);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, c1); bg.addColorStop(1, c2);
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = c3; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 26, 0.4, 2.2); ctx.stroke();
  } else if (motif.includes('laser') || motif.includes('space') || motif.includes('fleet') || motif.includes('orbital') || motif.includes('drone') || motif.includes('solar') || motif.includes('asteroid') || motif.includes('airship') || motif.includes('turret')) {
    ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(26, 22); ctx.lineTo(0, 12); ctx.lineTo(-26, 22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = c3; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 1.4); ctx.stroke();
  } else if (motif.includes('sword') || motif.includes('blade') || motif.includes('axe') || motif.includes('shield') || motif.includes('knight') || motif.includes('trident') || motif.includes('viking')) {
    ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(26, -12); ctx.lineTo(20, 18); ctx.lineTo(0, 34); ctx.lineTo(-20, 18); ctx.lineTo(-26, -12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = c3; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-18, -14); ctx.lineTo(18, 16); ctx.stroke();
  } else if (motif.includes('gear') || motif.includes('clock') || motif.includes('orrery') || motif.includes('lock') || motif.includes('sonar') || motif.includes('visor') || motif.includes('scope') || motif.includes('top')) {
    ctx.strokeStyle = c1; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = c3; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.stroke();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    // Character / Monster / Mascot / Action Emblem silhouette
    ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(-20, -26, 40, 44, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-7, -10, 4.5, 0, Math.PI * 2); ctx.arc(7, -10, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c3; ctx.beginPath(); ctx.roundRect(-26, 16, 52, 9, 4); ctx.fill();
  }
  ctx.restore();
}

export function drawV2Cover(ctx, w, h, game) {
  const featuredUrl = getFeaturedArtworkUrl(game);
  if (featuredUrl) {
    const img = loadUiImage(featuredUrl, () => drawV2Cover(ctx, w, h, game));
    if (img) {
      drawImageCover(ctx, img, w, h);
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.25, w * 0.5, h * 0.5, w * 0.78);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(18, 6, 5, 0.32)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      return;
    }
  }
  if (game?.id === 'PLA-001') {
    drawDailySkyIslandsCover(ctx, w, h);
    return;
  }
  const spec = EXACT_COVERS[game?.id];
  const rand = seeded(hashStr(`${game?.id || ''}:${game?.title || ''}`));
  const genreKey = normalizeGenreKey(game?.genre || game?.category || 'arcade');
  const biome = spec ? spec[0] : (genreKey === 'racing' ? 'touge_night' : 'tactical_grid');
  const motif = spec ? spec[1] : genreKey;
  const c1 = spec ? spec[2] : '#38bdf8';
  const c2 = spec ? spec[3] : '#f43f5e';
  const c3 = spec ? spec[4] : '#facc15';
  const cx = w * 0.5;
  const cy = h * 0.56;

  drawBiomeBackdrop(ctx, w, h, biome, c1, c2, c3, rand);

  // Studio volumetric light shafts + horizon atmospheric mist
  ctx.save();
  const beam = ctx.createLinearGradient(w * 0.15, 0, w * 0.72, h * 0.85);
  beam.addColorStop(0, c3 + '33');
  beam.addColorStop(0.55, c1 + '18');
  beam.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(w * 0.1, 0); ctx.lineTo(w * 0.52, 0); ctx.lineTo(w * 0.85, h); ctx.lineTo(w * 0.38, h);
  ctx.closePath(); ctx.fill();

  const mist = ctx.createLinearGradient(0, h * 0.45, 0, h * 0.76);
  mist.addColorStop(0, 'rgba(255,255,255,0)');
  mist.addColorStop(0.5, c1 + '22');
  mist.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, h * 0.45, w, h * 0.32);

  // Soft ground contact shadow under focal hero
  const shadowG = ctx.createRadialGradient(w * 0.5, h * 0.74, 4, w * 0.5, h * 0.74, w * 0.28);
  shadowG.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  shadowG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowG;
  ctx.fillRect(w * 0.2, h * 0.58, w * 0.6, h * 0.32);

  // Crisp focal motif with subtle shadow depth
  ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = Math.max(8, w * 0.035);
  ctx.shadowOffsetY = Math.max(3, h * 0.02);
  if (game?.id && ['RAC-001', 'RAC-002', 'RAC-003', 'RAC-004', 'RAC-005'].includes(game.id)) {
    drawRacingHeroCustom(ctx, w, h, game.id, motif, c1, c2, c3, cx, cy);
  } else {
    drawMotifHero(ctx, w, h, motif, c1, c2, c3, rand);
  }
  ctx.restore();

  // Render Distinct Game Logo / Title Branding Overlay on Thumbnail
  drawGameLogoBranding(ctx, w, h, game);

  // Atmospheric bokeh / spark particles keyed to accent
  for (let i = 0; i < 9; i++) {
    const px = w * (0.08 + rand() * 0.84);
    const py = h * (0.1 + rand() * 0.78);
    const pr = 1.5 + rand() * 3.5;
    ctx.fillStyle = i % 2 === 0 ? c3 + '77' : '#ffffff44';
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  }

  // Cinematic edge vignette + top studio rim highlight
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, w * 0.22, w * 0.5, h * 0.5, w * 0.74);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(10, 4, 4, 0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  const gloss = ctx.createLinearGradient(0, 0, 0, h * 0.28);
  gloss.addColorStop(0, 'rgba(255, 240, 220, 0.16)');
  gloss.addColorStop(1, 'rgba(255, 240, 220, 0)');
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, w, h * 0.28);
}

function drawRacingHeroCustom(ctx, w, h, gameId, motif, c1, c2, c3, cx, cy) {
  ctx.save();
  if (gameId === 'RAC-001') {
    // RAC-001: Velocity: City of Dreams
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.moveTo(w * 0.35, h * 0.55); ctx.lineTo(w * 0.65, h * 0.55); ctx.lineTo(w * 0.92, h * 0.92); ctx.lineTo(w * 0.08, h * 0.92); ctx.fill();
    ctx.strokeStyle = '#06b6d4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, h * 0.92); ctx.stroke();
    const bg = ctx.createLinearGradient(cx - 70, cy - 20, cx + 70, cy + 30);
    bg.addColorStop(0, '#06b6d4'); bg.addColorStop(0.5, c1); bg.addColorStop(1, '#f43f5e');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(cx - 64, cy - 8, 128, 36, 12); ctx.fill();
    ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.roundRect(cx - 36, cy - 26, 72, 22, 8); ctx.fill();
    ctx.fillStyle = 'rgba(6,182,212,0.45)'; ctx.beginPath(); ctx.roundRect(cx - 30, cy - 23, 60, 16, 6); ctx.fill();
    ctx.fillStyle = '#1e293b'; ctx.fillRect(cx - 58, cy - 18, 116, 6);
    ctx.fillStyle = '#facc15'; ctx.fillRect(cx - 62, cy + 18, 14, 5); ctx.fillRect(cx + 48, cy + 18, 14, 5);
  } else if (gameId === 'RAC-002') {
    // RAC-002: Desert Crown: Hyperdrive
    ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.55); ctx.lineTo(w * 0.7, h * 0.55); ctx.lineTo(w * 0.9, h * 0.92); ctx.lineTo(w * 0.1, h * 0.92); ctx.fill();
    const bg = ctx.createLinearGradient(cx - 70, cy - 30, cx + 70, cy + 30);
    bg.addColorStop(0, '#f59e0b'); bg.addColorStop(1, '#dc2626');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(cx - 60, cy - 14, 120, 42, 10); ctx.fill();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4; ctx.strokeRect(cx - 28, cy - 34, 56, 26);
    ctx.fillStyle = '#090d16'; ctx.fillRect(cx - 24, cy - 30, 48, 20);
    ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.arc(cx - 44, cy + 32, 18, 0, Math.PI * 2); ctx.arc(cx + 44, cy + 32, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx - 44, cy + 32, 18, 0, Math.PI * 2); ctx.arc(cx + 44, cy + 32, 18, 0, Math.PI * 2); ctx.stroke();
  } else if (gameId === 'RAC-003') {
    // RAC-003: Touge Legends: Midnight Run
    ctx.fillStyle = '#0369a1'; ctx.beginPath(); ctx.moveTo(w * 0.35, h * 0.55); ctx.lineTo(w * 0.65, h * 0.55); ctx.lineTo(w * 0.9, h * 0.92); ctx.lineTo(w * 0.1, h * 0.92); ctx.fill();
    const bg = ctx.createLinearGradient(cx - 70, cy - 20, cx + 70, cy + 30);
    bg.addColorStop(0, '#38bdf8'); bg.addColorStop(1, '#f43f5e');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(cx - 66, cy - 10, 132, 38, 8); ctx.fill();
    ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.roundRect(cx - 32, cy - 28, 64, 22, 6); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.fillRect(cx - 62, cy - 22, 12, 4); ctx.fillRect(cx - 62, cy - 26, 4, 12); ctx.fillRect(cx + 50, cy - 26, 4, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(cx - 54, cy + 24, 12, 0, Math.PI * 2); ctx.arc(cx - 68, cy + 28, 16, 0, Math.PI * 2); ctx.fill();
  } else if (gameId === 'RAC-004') {
    // RAC-004: Wildlands Rally: Beyond Limits
    ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.moveTo(w * 0.35, h * 0.55); ctx.lineTo(w * 0.65, h * 0.55); ctx.lineTo(w * 0.9, h * 0.92); ctx.lineTo(w * 0.1, h * 0.92); ctx.fill();
    const bg = ctx.createLinearGradient(cx - 65, cy - 25, cx + 65, cy + 30);
    bg.addColorStop(0, '#ef4444'); bg.addColorStop(1, '#22c55e');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(cx - 56, cy - 12, 112, 40, 10); ctx.fill();
    ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.roundRect(cx - 26, cy - 30, 52, 22, 5); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.fillRect(cx - 6, cy - 34, 12, 6);
    ctx.fillStyle = '#111827'; ctx.fillRect(cx - 52, cy + 18, 8, 14); ctx.fillRect(cx + 44, cy + 18, 8, 14);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx - 16, cy - 10, 5, 0, Math.PI * 2); ctx.arc(cx - 6, cy - 10, 5, 0, Math.PI * 2); ctx.arc(cx + 6, cy - 10, 5, 0, Math.PI * 2); ctx.arc(cx + 16, cy - 10, 5, 0, Math.PI * 2); ctx.fill();
  } else if (gameId === 'RAC-005') {
    // RAC-005: Neon Velocity: Hyperloop
    ctx.fillStyle = '#3b0764'; ctx.beginPath(); ctx.moveTo(w * 0.35, h * 0.55); ctx.lineTo(w * 0.65, h * 0.55); ctx.lineTo(w * 0.9, h * 0.92); ctx.lineTo(w * 0.1, h * 0.92); ctx.fill();
    const bg = ctx.createLinearGradient(cx - 70, cy - 20, cx + 70, cy + 25);
    bg.addColorStop(0, '#22d3ee'); bg.addColorStop(0.5, '#a855f7'); bg.addColorStop(1, '#f472b6');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(cx - 68, cy - 6, 136, 32, 14); ctx.fill();
    ctx.fillStyle = 'rgba(34,211,238,0.75)'; ctx.beginPath(); ctx.ellipse(cx, cy - 10, 32, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c084fc'; ctx.beginPath(); ctx.moveTo(cx - 68, cy + 4); ctx.lineTo(cx - 84, cy - 12); ctx.lineTo(cx - 68, cy - 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 68, cy + 4); ctx.lineTo(cx + 84, cy - 12); ctx.lineTo(cx + 68, cy - 4); ctx.fill();
  } else {
    drawMotifHero(ctx, w, h, motif, c1, c2, c3, rand);
  }
  ctx.restore();
}

function drawGameLogoBranding(ctx, w, h, game) {
  if (!game || !game.title) return;
  ctx.save();
  const badgeW = w * 0.86;
  const badgeH = 58;
  const badgeX = (w - badgeW) * 0.5;
  const badgeY = 16;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
  ctx.beginPath(); ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 12); ctx.fill();

  ctx.strokeStyle = 'rgba(255, 201, 74, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFC94A';
  ctx.fillRect(badgeX + 6, badgeY + 6, 4, 4);
  ctx.fillRect(badgeX + badgeW - 10, badgeY + 6, 4, 4);
  ctx.fillRect(badgeX + 6, badgeY + badgeH - 10, 4, 4);
  ctx.fillRect(badgeX + badgeW - 10, badgeY + badgeH - 10, 4, 4);

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.fillStyle = '#E95F4F';
  ctx.beginPath(); ctx.roundRect(badgeX + 12, badgeY + 8, 54, 16, 4); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 9px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.id || 'VORTEX', badgeX + 39, badgeY + 20);

  const titleParts = game.title.split(':');
  const mainTitle = titleParts[0].trim().toUpperCase();
  const subTitle = titleParts[1] ? titleParts[1].trim().toUpperCase() : (game.genre ? game.genre.toUpperCase() : 'ARCADE 3D');

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 14px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 8;
  ctx.fillText(mainTitle, badgeX + 76, badgeY + 24);

  ctx.fillStyle = '#FFC94A';
  ctx.font = '700 10px "Inter", system-ui, sans-serif';
  ctx.fillText(subTitle, badgeX + 76, badgeY + 42);

  ctx.restore();
}

export function drawHeroIllustration(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const img = loadUiImage('./assets/ui/hero-mascot.jpg', () => drawHeroIllustration(canvas));
  ctx.clearRect(0, 0, w, h);
  if (img) {
    drawImageCover(ctx, img, w, h);
    // Soft feathered fade on left edge so the studio render blends seamlessly into the hero gradient
    const leftFade = ctx.createLinearGradient(0, 0, w * 0.22, 0);
    leftFade.addColorStop(0, 'rgba(91, 33, 27, 0.96)');
    leftFade.addColorStop(0.55, 'rgba(91, 33, 27, 0.38)');
    leftFade.addColorStop(1, 'rgba(91, 33, 27, 0)');
    ctx.fillStyle = leftFade;
    ctx.fillRect(0, 0, w * 0.22, h);
    return;
  }
  const halo = ctx.createRadialGradient(w * 0.56, h * 0.48, 18, w * 0.56, h * 0.48, w * 0.5);
  halo.addColorStop(0, 'rgba(255, 179, 109, 0.35)');
  halo.addColorStop(1, 'rgba(53, 23, 20, 0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);
}
