// Neon Drift: Apex Circuit — 30 Curated Campaign Stages & Racing Worlds Specification
// Automated Track Validator, Road Corridor Clearance Rules & Hand-Crafted Stage Layouts

export const RACING_WORLDS = [
  {
    id: 'tokyo',
    name: 'Tokyo Midnight Apex',
    environment: 'Night Metropolis',
    skyColor: 0x0c172d,
    fogColor: 0x0e1b36,
    fogDensity: 0.0035,
    roadColor: '#20293a',
    curbColor1: 0xef4444,
    curbColor2: 0xf8fafc,
    sunColor: '#a5c9ff',
    ambientColor: '#1e293b',
    neonColor: '#00f0ff',
    neonPalette: [0x00f0ff, 0xff0055, 0x38bdf8, 0xf59e0b, 0xa855f7],
    buildingDensity: 1.0,
    hasTunnels: true,
    hasStreetlights: true,
    sceneryType: 'skyscrapers'
  },
  {
    id: 'cyber',
    name: 'Cyber Neon Highway',
    environment: 'Synthwave Skyline',
    skyColor: 0x1a0933,
    fogColor: 0x240d42,
    fogDensity: 0.0038,
    roadColor: '#241b35',
    curbColor1: 0xec4899,
    curbColor2: 0x06b6d4,
    sunColor: '#e879f9',
    ambientColor: '#2e1065',
    neonColor: '#ec4899',
    neonPalette: [0xec4899, 0x06b6d4, 0x8b5cf6, 0x10b981],
    buildingDensity: 0.85,
    hasTunnels: true,
    hasStreetlights: true,
    sceneryType: 'cyber_towers'
  },
  {
    id: 'industrial',
    name: 'Industrial Docklands',
    environment: 'Harbor Shipping Port',
    skyColor: 0x0a121c,
    fogColor: 0x0f1c2b,
    fogDensity: 0.0042,
    roadColor: '#1a222d',
    curbColor1: 0xf59e0b,
    curbColor2: 0x334155,
    sunColor: '#93c5fd',
    ambientColor: '#1e293b',
    neonColor: '#f59e0b',
    neonPalette: [0xf59e0b, 0x78b8ff, 0xef4444],
    buildingDensity: 0.65,
    hasTunnels: false,
    hasStreetlights: true,
    sceneryType: 'warehouses'
  },
  {
    id: 'canyon',
    name: 'Red Rock Canyon Pass',
    environment: 'Desert Mountain Gorge',
    skyColor: 0x2b1014,
    fogColor: 0x3d171d,
    fogDensity: 0.0040,
    roadColor: '#281d1e',
    curbColor1: 0xef4444,
    curbColor2: 0xfed7aa,
    sunColor: '#fdba74',
    ambientColor: '#431407',
    neonColor: '#f97316',
    neonPalette: [0xf97316, 0xfacc15, 0xef4444],
    buildingDensity: 0.45,
    hasTunnels: true,
    hasStreetlights: false,
    sceneryType: 'cliffs'
  },
  {
    id: 'alpine',
    name: 'Alpine Frost Skyway',
    environment: 'Snow Peak Viaduct',
    skyColor: 0x0a1e36,
    fogColor: 0x122b4a,
    fogDensity: 0.0045,
    roadColor: '#1b2a3d',
    curbColor1: 0x38bdf8,
    curbColor2: 0xffffff,
    sunColor: '#bae6fd',
    ambientColor: '#0c4a6e',
    neonColor: '#38bdf8',
    neonPalette: [0x38bdf8, 0xa5f3fc, 0x67e8f9],
    buildingDensity: 0.5,
    hasTunnels: true,
    hasStreetlights: true,
    sceneryType: 'mountain_viaduct'
  },
  {
    id: 'volcano',
    name: 'Volcanic Apex Championship',
    environment: 'Lava Caldera Circuit',
    skyColor: 0x240808,
    fogColor: 0x380e0e,
    fogDensity: 0.0048,
    roadColor: '#241515',
    curbColor1: 0xea580c,
    curbColor2: 0xfef08a,
    sunColor: '#fda4af',
    ambientColor: '#450a0a',
    neonColor: '#e11d48',
    neonPalette: [0xe11d48, 0xf97316, 0xfacc15],
    buildingDensity: 0.75,
    hasTunnels: true,
    hasStreetlights: true,
    sceneryType: 'championship_stadium'
  }
];

export function getWorldConfig(worldId) {
  return RACING_WORLDS.find(w => w.id === worldId) || RACING_WORLDS[0];
}

// Builds checkpoints, elevation metadata, roadside structures, corner radii and rewards uniformly for any stage
function enrichStageConfig(raw) {
  const world = getWorldConfig(raw.worldId);
  const segs = raw.turnSequence.map((t, idx) => {
    const absC = Math.abs(t.curve || 0);
    const cornerRadius = absC > 0.01 ? Math.round(90 / absC) : null;
    return {
      ...t,
      cornerRadius,
      elevation: t.elevation !== undefined ? t.elevation : (idx % 3 === 1 ? 1.4 : idx % 3 === 2 ? -0.9 : 0)
    };
  });

  const nonZeroRadii = segs.filter(s => s.cornerRadius !== null).map(s => s.cornerRadius);
  const minCornerRadius = nonZeroRadii.length ? Math.min(...nonZeroRadii) : 999;

  // Build progressive checkpoints aligned with stage timing
  const checkpoints = raw.checkpoints || [
    { distance: Math.round(raw.trackLength * 0.34), label: 'CP 1', targetTime: Math.round(raw.timeLimit * 0.34), bonusTime: 5 },
    { distance: Math.round(raw.trackLength * 0.68), label: 'CP 2', targetTime: Math.round(raw.timeLimit * 0.68), bonusTime: 5 }
  ];

  // Elevation profile summary
  const elevationChanges = raw.elevationChanges || {
    maxClimb: Number((1.5 + raw.stage * 0.12).toFixed(1)),
    viaductDrops: Math.max(1, Math.floor(raw.stage / 3)),
    profileType: raw.stage <= 2 ? 'flat_highway' : raw.stage <= 5 ? 'urban_overpass' : `${raw.worldId}_rolling`
  };

  // Roadside classification metadata
  const roadsideStructures = raw.roadsideStructures || {
    guardrails: true,
    concreteWalls: true,
    barrierOffset: 1.0,
    buildingDensity: world.buildingDensity,
    hasTunnels: world.hasTunnels,
    hasStreetlights: world.hasStreetlights
  };

  const obstacles = Array.isArray(raw.obstacles) ? raw.obstacles : [];
  const rewards = raw.rewards || {
    xp: 120 + raw.stage * 35,
    credits: 250 + raw.stage * 75,
    badge: raw.stage % 5 === 0 ? `${world.name} Mastery Crest` : null
  };

  const collisionPenalty = raw.difficulty === 'BEGINNER' ? 0.14 :
    raw.difficulty === 'EASY' ? 0.18 :
    raw.difficulty === 'MEDIUM' ? 0.22 :
    raw.difficulty === 'HARD' ? 0.26 : 0.30;

  return {
    ...raw,
    pathName: raw.pathName || `${world.id}_route_${raw.stage}`,
    cornerRadius: minCornerRadius,
    elevationChanges,
    roadsideStructures,
    obstacles,
    checkpoints,
    rewards,
    collisionPenalty,
    turnSequence: segs
  };
}

// Hand-crafted first 10 stages (Tokyo & Cyber worlds)
const BASE_STAGES = [
  {
    stage: 1,
    name: 'Tokyo Warmup',
    worldId: 'tokyo',
    difficulty: 'BEGINNER',
    trackLength: 1200,
    roadWidth: 17.5,
    maxSpeedCap: 195,
    targetScore: 900,
    timeLimit: 50,
    description: 'Wide 4-lane Tokyo Shuto straightaways with two gentle sweepers. Built for learning throttle, steering, a simple drift, and clean checkpoint runs.',
    expectedChallenges: 'Long straightaways, 2 gentle corners, minimal distant traffic, generous road width (17.5m)',
    objective: {
      title: 'Reach Finish < 45s & Practice 1 Drift',
      type: 'finish',
      targetDrift: 150,
      targetApex: 1,
      targetTime: 45
    },
    traffic: { enabled: true, count: 1, speed: 68 },
    obstacles: [],
    checkpoints: [
      { distance: 420, label: 'CHECKPOINT 1: SHUTO STRAIGHT', targetTime: 20, bonusTime: 8 },
      { distance: 820, label: 'CHECKPOINT 2: HARBOR SWEEPER', targetTime: 36, bonusTime: 8 }
    ],
    safeClearance: 14.0,
    turnSequence: [
      { length: 340, curve: 0.0, elevation: 0.0, label: 'Main Shuto Straightaway' },
      { length: 180, curve: -0.22, elevation: 0.4, label: 'Gentle Left Sweeper', hasApex: true },
      { length: 220, curve: 0.0, elevation: 0.0, label: 'Mid-Course Expressway Sprint' },
      { length: 180, curve: 0.22, elevation: -0.4, label: 'Gentle Right Arc', hasApex: true },
      { length: 280, curve: 0.0, elevation: 0.0, label: 'Checkered Flag Straight' }
    ]
  },
  {
    stage: 2,
    name: 'Shinjuku Expressway',
    worldId: 'tokyo',
    difficulty: 'BEGINNER',
    trackLength: 1400,
    roadWidth: 16.5,
    maxSpeedCap: 198,
    targetScore: 1350,
    timeLimit: 52,
    description: 'Wide Tokyo bypass with smooth, flowing curves. Practice carrying speed through progressive sweepers.',
    expectedChallenges: 'Sweeping expressway bends, subtle viaduct elevation, gentle speed maintenance',
    objective: {
      title: 'Maintain 140+ KM/H & Clip 1 Apex',
      type: 'speed',
      target: 140,
      targetDrift: 400,
      targetApex: 1,
      targetTime: 48
    },
    traffic: { enabled: true, count: 1, speed: 72 },
    obstacles: [],
    safeClearance: 12.0,
    turnSequence: [
      { length: 260, curve: 0.0, label: 'Expressway Entry' },
      { length: 220, curve: -0.32, label: 'Shinjuku Curve', hasApex: true },
      { length: 280, curve: 0.0, label: 'Overpass Viaduct' },
      { length: 240, curve: 0.35, label: 'Skyscraper Sweeper', hasApex: true },
      { length: 400, curve: 0.0, label: 'Neon Sprint' }
    ]
  },
  {
    stage: 3,
    name: 'Akihabara S-Curves',
    worldId: 'tokyo',
    difficulty: 'EASY',
    trackLength: 1650,
    roadWidth: 15.5,
    maxSpeedCap: 202,
    targetScore: 1800,
    timeLimit: 55,
    description: 'Rhythmic S-curve sequence through the neon district with light multi-lane traffic.',
    expectedChallenges: 'Linked left-right S-curves, light traffic overtakes, moderate apex clipping',
    objective: {
      title: 'Clip 2 Apex Corners & 800 Drift Pts',
      type: 'apex',
      target: 2,
      targetDrift: 800,
      targetApex: 2,
      targetTime: 50
    },
    traffic: { enabled: true, count: 2, speed: 75 },
    obstacles: [
      { distance: 610, laneU: 0.64, width: 2.2, type: 'concrete_barrier', label: 'Chicane Outer Block' }
    ],
    safeClearance: 10.0,
    turnSequence: [
      { length: 240, curve: 0.0, label: 'District Entry' },
      { length: 220, curve: -0.42, label: 'Left Chicane Entry', hasApex: true },
      { length: 160, curve: 0.0, label: 'Transition Chute' },
      { length: 220, curve: 0.45, label: 'Right Electric Arc', hasApex: true },
      { length: 280, curve: -0.38, label: 'Bypass Curve', hasApex: true },
      { length: 530, curve: 0.0, label: 'Terminal Straight' }
    ]
  },
  {
    stage: 4,
    name: 'Rainbow Bridge Viaduct',
    worldId: 'tokyo',
    difficulty: 'EASY',
    trackLength: 1900,
    roadWidth: 14.8,
    maxSpeedCap: 205,
    targetScore: 2300,
    timeLimit: 58,
    description: 'Elevated suspension bridge crossing with high-speed ocean sweepers and illuminated tunnel entry.',
    expectedChallenges: 'Long sweeping bridge curves, 3 traffic vehicles, 1,500 drift points target',
    objective: {
      title: 'Score 1,500 Drift Points',
      type: 'drift',
      target: 1500,
      targetDrift: 1500,
      targetApex: 2,
      targetTime: 52
    },
    traffic: { enabled: true, count: 3, speed: 80 },
    obstacles: [
      { distance: 800, laneU: -0.62, width: 2.2, type: 'concrete_barrier', label: 'Deck Maintenance Barrier' }
    ],
    safeClearance: 9.0,
    turnSequence: [
      { length: 300, curve: 0.0, label: 'Bridge Approach' },
      { length: 280, curve: 0.52, label: 'Bay Sweeper', hasApex: true },
      { length: 240, curve: 0.0, label: 'Suspension Deck' },
      { length: 260, curve: -0.55, label: 'Tower Turn', hasApex: true },
      { length: 220, curve: 0.0, label: 'Tunnel Entry Chute' },
      { length: 250, curve: 0.48, label: 'Sub-Bay Arc', hasApex: true },
      { length: 350, curve: 0.0, label: 'Mainland Sprint' }
    ]
  },
  {
    stage: 5,
    name: 'Tokyo Apex Challenge',
    worldId: 'tokyo',
    difficulty: 'MEDIUM',
    trackLength: 2250,
    roadWidth: 13.0,
    maxSpeedCap: 210,
    targetScore: 3200,
    timeLimit: 55,
    description: 'Technical Tokyo circuit with narrow 13.0m lanes, 4 designated apex zones, consecutive S-chicane & hairpin combinations, concrete chicane barriers, and a clean-corner challenge.',
    expectedChallenges: '4 Designated Apex Zones, Technical Drift Challenge (2,500+ pts), 2 Consecutive Corner Combos, Concrete Chicane Obstacles, Narrow 13.0m Lanes, Clean-Corner Objective',
    objective: {
      title: '4 Apex Zones • 2,500 Drift • <55s • Clean Run',
      type: 'technical_challenge',
      targetDrift: 2500,
      targetApex: 4,
      targetTime: 55,
      cleanRunRequired: true
    },
    traffic: { enabled: true, count: 4, speed: 85 },
    obstacles: [
      { distance: 470, laneU: -0.62, width: 2.3, type: 'concrete_barrier', label: 'Chute Outer Concrete Wall' },
      { distance: 1310, laneU: 0.62, width: 2.3, type: 'concrete_barrier', label: 'Tunnel Exit Chicane Block' },
      { distance: 1840, laneU: -0.58, width: 2.3, type: 'concrete_barrier', label: 'Grandstand Chicane Barrier' }
    ],
    checkpoints: [
      { distance: 560, label: 'CP 1: SHIBUYA EXIT', targetTime: 16, bonusTime: 4 },
      { distance: 1220, label: 'CP 2: S-CHICANE COMPLETE', targetTime: 32, bonusTime: 4 },
      { distance: 1740, label: 'CP 3: FINAL DRIFT EXIT', targetTime: 44, bonusTime: 3 }
    ],
    safeClearance: 8.5,
    turnSequence: [
      { length: 220, curve: 0.0, elevation: 0.0, label: 'Technical Entry Straight' },
      { length: 200, curve: -0.75, elevation: 1.2, label: 'APEX 1: Shibuya Hairpin', hasApex: true },
      { length: 150, curve: 0.0, elevation: 0.5, label: 'Acceleration Chute' },
      { length: 220, curve: 0.68, elevation: -0.8, label: 'APEX 2: Roppongi Sweeper', hasApex: true },
      { length: 180, curve: -0.80, elevation: 0.6, label: 'APEX 3: S-Chicane Inward', hasApex: true },
      { length: 180, curve: 0.80, elevation: -0.6, label: 'APEX 4: S-Chicane Outward', hasApex: true },
      { length: 260, curve: 0.0, elevation: 0.0, label: 'Neon Tunnel Drift Section' },
      { length: 220, curve: 0.72, elevation: 0.8, label: 'Final 90° Drift Hairpin', hasApex: true },
      { length: 620, curve: 0.0, elevation: 0.0, label: 'Checkered Grandstand Sprint' }
    ]
  },
  {
    stage: 6,
    name: 'Synthwave Boulevard',
    worldId: 'cyber',
    difficulty: 'EASY',
    trackLength: 2000,
    roadWidth: 15.5,
    maxSpeedCap: 212,
    targetScore: 2600,
    timeLimit: 58,
    description: 'Wide cybernetic grid boulevard with neon-lit overpasses and rhythmic mid-speed bends.',
    expectedChallenges: 'High-speed synthwave straights, multi-lane cyber traffic, twin apex corners',
    objective: { title: 'Complete under 54s', type: 'time_trial', target: 54, targetDrift: 1200, targetApex: 2, targetTime: 54 },
    traffic: { enabled: true, count: 3, speed: 90 },
    obstacles: [{ distance: 700, laneU: 0.62, width: 2.2, type: 'concrete_barrier', label: 'Grid Barrier' }],
    safeClearance: 9.5,
    turnSequence: [
      { length: 320, curve: 0.0, label: 'Grid Boulevard' },
      { length: 240, curve: 0.45, label: 'Cyan Arc', hasApex: true },
      { length: 260, curve: 0.0, label: 'Overpass' },
      { length: 240, curve: -0.48, label: 'Magenta Arc', hasApex: true },
      { length: 940, curve: 0.0, label: 'Neon Terminal' }
    ]
  },
  {
    stage: 7,
    name: 'Digital Overpass',
    worldId: 'cyber',
    difficulty: 'MEDIUM',
    trackLength: 2200,
    roadWidth: 14.5,
    maxSpeedCap: 215,
    targetScore: 3100,
    timeLimit: 60,
    description: 'Elevated multi-tier highway overpass with double apex transitions.',
    expectedChallenges: 'Triple apex turns, elevated deck drops, concrete deck dividers',
    objective: { title: 'Clip 3 Apexes', type: 'apex', target: 3, targetDrift: 2000, targetApex: 3, targetTime: 56 },
    traffic: { enabled: true, count: 4, speed: 92 },
    obstacles: [{ distance: 1280, laneU: -0.60, width: 2.3, type: 'concrete_barrier', label: 'Overpass Barrier' }],
    safeClearance: 8.5,
    turnSequence: [
      { length: 260, curve: 0.0, label: 'Tier Entry' },
      { length: 220, curve: -0.62, label: 'Upper Tier Sweeper', hasApex: true },
      { length: 200, curve: 0.0, label: 'Sky Bridge' },
      { length: 240, curve: 0.65, label: 'Spiral Ramp', hasApex: true },
      { length: 220, curve: -0.58, label: 'Descent Arc', hasApex: true },
      { length: 1060, curve: 0.0, label: 'Hyper Sprint' }
    ]
  },
  {
    stage: 8,
    name: 'Matrix Viaduct',
    worldId: 'cyber',
    difficulty: 'MEDIUM',
    trackLength: 2400,
    roadWidth: 14.0,
    maxSpeedCap: 218,
    targetScore: 3600,
    timeLimit: 62,
    description: 'Technical high-speed viaduct with alternating fast left and right corners.',
    expectedChallenges: 'Sustained 2,800+ drift score, dense fast traffic, narrow concrete shoulders',
    objective: { title: 'Bank 2,800 Drift Score', type: 'drift', target: 2800, targetDrift: 2800, targetApex: 3, targetTime: 58 },
    traffic: { enabled: true, count: 5, speed: 95 },
    obstacles: [
      { distance: 620, laneU: 0.60, width: 2.3, type: 'concrete_barrier', label: 'Connector Block' },
      { distance: 1380, laneU: -0.60, width: 2.3, type: 'concrete_barrier', label: 'Viaduct Block' }
    ],
    safeClearance: 8.0,
    turnSequence: [
      { length: 280, curve: 0.0, label: 'Main Grid' },
      { length: 240, curve: 0.68, label: 'Matrix Curve 1', hasApex: true },
      { length: 180, curve: 0.0, label: 'Connector' },
      { length: 240, curve: -0.72, label: 'Matrix Curve 2', hasApex: true },
      { length: 260, curve: 0.62, label: 'Matrix Curve 3', hasApex: true },
      { length: 1200, curve: 0.0, label: 'Final Run' }
    ]
  },
  {
    stage: 9,
    name: 'Vector Loop Sprints',
    worldId: 'cyber',
    difficulty: 'MEDIUM',
    trackLength: 2600,
    roadWidth: 13.8,
    maxSpeedCap: 220,
    targetScore: 4100,
    timeLimit: 65,
    description: 'Long high-speed loop featuring aggressive banking and technical braking zones.',
    expectedChallenges: '4 apex turns, high-speed braking transitions, concrete lane obstacles',
    objective: { title: 'Speed Run under 60s', type: 'time_trial', target: 60, targetDrift: 3000, targetApex: 4, targetTime: 60 },
    traffic: { enabled: true, count: 5, speed: 98 },
    obstacles: [
      { distance: 640, laneU: -0.60, width: 2.3, type: 'concrete_barrier', label: 'Bridge Divider' },
      { distance: 1080, laneU: 0.60, width: 2.3, type: 'concrete_barrier', label: 'Chute Divider' }
    ],
    safeClearance: 8.0,
    turnSequence: [
      { length: 300, curve: 0.0, label: 'Straight Launch' },
      { length: 240, curve: -0.74, label: 'Vector Turn 1', hasApex: true },
      { length: 200, curve: 0.0, label: 'Bridge' },
      { length: 240, curve: 0.74, label: 'Vector Turn 2', hasApex: true },
      { length: 200, curve: 0.0, label: 'Chute' },
      { length: 240, curve: -0.68, label: 'Vector Turn 3', hasApex: true },
      { length: 240, curve: 0.68, label: 'Vector Turn 4', hasApex: true },
      { length: 940, curve: 0.0, label: 'Loop Finish' }
    ]
  },
  {
    stage: 10,
    name: 'Cyber Nexus Grand Prix',
    worldId: 'cyber',
    difficulty: 'HARD',
    trackLength: 2850,
    roadWidth: 13.0,
    maxSpeedCap: 225,
    targetScore: 4800,
    timeLimit: 68,
    description: 'Championship cyber final. 5 technical apex corners with high-speed multi-lane traffic.',
    expectedChallenges: '5 apex zones, 4,000+ drift score, chicane reversals, 6 traffic cars',
    objective: { title: 'Master 5 Apex Zones & 4,000 Drift', type: 'technical_challenge', targetDrift: 4000, targetApex: 5, targetTime: 64, cleanRunRequired: true },
    traffic: { enabled: true, count: 6, speed: 100 },
    obstacles: [
      { distance: 590, laneU: -0.62, width: 2.4, type: 'concrete_barrier', label: 'Nexus Chute Barrier' },
      { distance: 1220, laneU: 0.62, width: 2.4, type: 'concrete_barrier', label: 'Tunnel Barrier' },
      { distance: 1960, laneU: -0.58, width: 2.4, type: 'concrete_barrier', label: 'Podium Approach Barrier' }
    ],
    safeClearance: 7.5,
    turnSequence: [
      { length: 260, curve: 0.0, label: 'Nexus Start' },
      { length: 240, curve: -0.78, label: 'Nexus Hairpin', hasApex: true },
      { length: 180, curve: 0.0, label: 'Chute' },
      { length: 220, curve: 0.75, label: 'Chicane Entry', hasApex: true },
      { length: 220, curve: -0.75, label: 'Chicane Exit', hasApex: true },
      { length: 200, curve: 0.0, label: 'Tunnel' },
      { length: 210, curve: 0.72, label: 'Sector 4 Turn', hasApex: true },
      { length: 210, curve: -0.68, label: 'Final Hairpin Arc', hasApex: true },
      { length: 1110, curve: 0.0, label: 'Grand Podium' }
    ]
  }
];

function generateRemainingStages() {
  const list = [];
  const worldMapping = [
    {
      start: 11, end: 15, world: 'industrial',
      diff: ['MEDIUM', 'MEDIUM', 'HARD', 'HARD', 'HARD'],
      names: ['Harbor Freight Run', 'Gantry Crane Chicane', 'Drydock Hairpins', 'Container Alley Sprint', 'Industrial Docklands Climax']
    },
    {
      start: 16, end: 20, world: 'canyon',
      diff: ['HARD', 'HARD', 'HARD', 'EXPERT', 'EXPERT'],
      names: ['Mesa Switchback', 'Scorpion Gorge', 'Sandstone Sweepers', 'Sunburst Canyon Drop', 'Red Rock Canyon Pass Climax']
    },
    {
      start: 21, end: 25, world: 'alpine',
      diff: ['HARD', 'HARD', 'EXPERT', 'EXPERT', 'MASTER'],
      names: ['Glacier Viaduct', 'Frostbite S-Curves', 'Avalanche Tunnel', 'Summit Ridge Run', 'Alpine Frost Skyway Climax']
    },
    {
      start: 26, end: 30, world: 'volcano',
      diff: ['EXPERT', 'EXPERT', 'MASTER', 'MASTER', 'CHAMPION'],
      names: ['Magma Rim Circuit', 'Obsidian Hairpins', 'Caldera Fire Sprint', 'Inferno Technical Loop', 'Volcanic Apex Championship Climax']
    }
  ];

  worldMapping.forEach(group => {
    for (let st = group.start; st <= group.end; st++) {
      const idx = st - group.start;
      const diff = group.diff[idx];
      const world = getWorldConfig(group.world);
      const length = 2800 + (st - 10) * 160;
      const roadWidth = Number(Math.max(11.8, 14.5 - (st - 10) * 0.12).toFixed(1));
      const isBossStage = st % 5 === 0;
      const turnSequence = generateTurnSequence(st, length, isBossStage);

      // Place concrete obstacles ONLY on straight chutes safely clear of start/finish and apexes
      const obstacles = [];
      let dCursor = 0;
      turnSequence.forEach((seg, sIdx) => {
        if (seg.curve === 0 && sIdx > 0 && sIdx < turnSequence.length - 1 && obstacles.length < (isBossStage ? 4 : 2)) {
          const obsDist = Math.round(dCursor + seg.length * 0.5);
          obstacles.push({
            distance: obsDist,
            laneU: (sIdx % 2 === 0 ? 1 : -1) * 0.58,
            width: 2.3,
            type: 'concrete_barrier',
            label: `${world.id.toUpperCase()} Chicane Block`
          });
        }
        dCursor += seg.length;
      });

      list.push({
        stage: st,
        name: group.names[idx],
        worldId: group.world,
        difficulty: diff,
        trackLength: length,
        roadWidth,
        maxSpeedCap: 215 + st * 1.5,
        targetScore: 4000 + (st - 10) * 450,
        timeLimit: Math.round(length / 38),
        description: `High-stakes ${diff.toLowerCase()} circuit through ${world.name}. Tight lanes (${roadWidth}m), concrete barriers, and demanding apex targets.`,
        expectedChallenges: `${isBossStage ? 5 : 4} Apex Corners, Concrete Chicane Barriers, Dense Traffic (${Math.min(8, 3 + Math.floor(st / 4))} cars), ${roadWidth}m Narrow Width`,
        objective: {
          title: isBossStage ? `Master 5 Apexes & ${2200 + st * 100} Drift` : `Clear ${group.names[idx]} (${diff})`,
          type: isBossStage ? 'technical_challenge' : 'finish',
          targetDrift: 2000 + st * 100,
          targetApex: isBossStage ? 5 : 3,
          targetTime: Math.round(length / 42),
          cleanRunRequired: isBossStage
        },
        traffic: { enabled: true, count: Math.min(8, 3 + Math.floor(st / 4)), speed: 90 + st },
        obstacles,
        safeClearance: Number(Math.max(6.5, 9.0 - (st - 10) * 0.1).toFixed(2)),
        turnSequence
      });
    }
  });

  return list;
}

function generateTurnSequence(st, totalLength, isBoss) {
  const turns = [];
  let dist = 0;
  turns.push({ length: 280, curve: 0.0, elevation: 0.0, label: 'Starting Straight' });
  dist += 280;

  const cornerCount = isBoss ? 5 : 4;
  const remainingTrack = totalLength - 600;
  const elementCount = 2 * cornerCount - 1;
  const segmentLen = Math.floor(remainingTrack / elementCount);

  for (let t = 0; t < cornerCount; t++) {
    const sign = (t + st) % 2 === 0 ? 1 : -1;
    const intensity = Math.min(0.82, 0.45 + (st * 0.008) + (isBoss ? 0.10 : 0));
    const curveVal = Number((sign * intensity).toFixed(2));

    turns.push({
      length: segmentLen,
      curve: curveVal,
      elevation: (t % 2 === 0 ? 1.5 : -1.2),
      label: `Corner ${t + 1}`,
      hasApex: true
    });
    dist += segmentLen;

    if (t < cornerCount - 1) {
      turns.push({
        length: segmentLen,
        curve: 0.0,
        elevation: 0.0,
        label: `Straight Chute ${t + 1}`,
        hasApex: false
      });
      dist += segmentLen;
    }
  }

  turns.push({ length: totalLength - dist, curve: 0.0, elevation: 0.0, label: 'Finish Line Sprint' });
  return turns;
}

// Assemble & validate all 30 stages
export const STAGE_CONFIGS = [...BASE_STAGES, ...generateRemainingStages()].map(enrichStageConfig);

export function getStageConfig(levelNum) {
  const num = Math.max(1, Math.min(30, Number(levelNum) || 1));
  return STAGE_CONFIGS.find(s => s.stage === num) || STAGE_CONFIGS[0];
}

// =========================================================================
// AUTOMATED TRACK VALIDATION SYSTEM (8-Point Integrity Check)
// =========================================================================

export function validateTrack(stageConfig) {
  const issues = [];
  const cfg = stageConfig || STAGE_CONFIGS[0];

  // 1. Road Corridor Clearance & Width Validation
  if (cfg.roadWidth < 10.0 || cfg.roadWidth > 22.0) {
    issues.push(`Road width ${cfg.roadWidth}m out of playable corridor range [10.0, 22.0]`);
  }

  // 2. Building Clearance Buffer Validation
  const minRequiredBuffer = 5.0; // Minimum 5m beyond barriers
  if (cfg.safeClearance < minRequiredBuffer) {
    issues.push(`Safe clearance ${cfg.safeClearance}m violates minimum required buffer of ${minRequiredBuffer}m`);
  }

  // 3. Barrier Placement & Roadside Structure Integrity
  if (!cfg.roadsideStructures || !cfg.roadsideStructures.guardrails) {
    issues.push('Stage missing guardrail barrier placement configuration');
  }

  // 4 & 5. Obstacle Placement & Collision Volume Alignment
  const apexDistances = [];
  let cursor = 0;
  cfg.turnSequence.forEach(t => {
    if (t.hasApex) apexDistances.push(cursor + t.length * 0.5);
    cursor += t.length;
  });

  if (Array.isArray(cfg.obstacles)) {
    cfg.obstacles.forEach((obs, idx) => {
      if (obs.distance < 180) {
        issues.push(`Obstacle ${idx} placed inside spawn protection zone (<180m)`);
      }
      if (obs.distance > cfg.trackLength - 140) {
        issues.push(`Obstacle ${idx} placed too close to finish gantry`);
      }
      const obsHalfRatio = (obs.width / 2) / (cfg.roadWidth / 2);
      if (Math.abs(obs.laneU) + obsHalfRatio > 0.96) {
        issues.push(`Obstacle ${idx} clips outside road barrier corridor`);
      }
      // Verify minimum clear lane width of 4.5m remains around any obstacle
      const clearPassableWidth = cfg.roadWidth - obs.width;
      if (clearPassableWidth < 4.5) {
        issues.push(`Obstacle ${idx} leaves insufficient passable corridor (${clearPassableWidth}m)`);
      }
      // Verify obstacle does not block an apex clipping line
      apexDistances.forEach((ad, aIdx) => {
        if (Math.abs(obs.distance - ad) < 40) {
          issues.push(`Obstacle ${idx} interferes with Apex Zone ${aIdx + 1}`);
        }
      });
    });
  }

  // 6. Turn Sequence Continuity & Smoothness
  let totalCalculatedLength = 0;
  let previousCurve = 0;
  cfg.turnSequence.forEach((turn, idx) => {
    totalCalculatedLength += turn.length;
    const curveDelta = Math.abs(turn.curve - previousCurve);
    if (curveDelta > 1.8) {
      issues.push(`Segment ${idx} (${turn.label}) has severe curvature discontinuity: delta = ${curveDelta}`);
    }
    previousCurve = turn.curve;
  });

  // 7. Safe Vehicle Spawn Position Validation
  if (!cfg.turnSequence[0] || cfg.turnSequence[0].length < 150 || cfg.turnSequence[0].curve !== 0.0) {
    issues.push('Spawn section must be straight with length >= 150m for safe vehicle launch');
  }

  // 8. Finish Line Placement & Track Length Alignment
  if (Math.abs(totalCalculatedLength - cfg.trackLength) > 5) {
    issues.push(`Calculated turn length (${totalCalculatedLength}m) does not match trackLength (${cfg.trackLength}m)`);
  }
  const lastTurn = cfg.turnSequence[cfg.turnSequence.length - 1];
  if (!lastTurn || lastTurn.curve !== 0.0 || lastTurn.length < 150) {
    issues.push('Finish line approach must be straight (>=150m) for clean gantry alignment');
  }

  // Apex Zone Integrity
  const apexTurns = cfg.turnSequence.filter(t => t.hasApex);
  if (cfg.objective.targetApex > 0 && apexTurns.length < cfg.objective.targetApex) {
    issues.push(`Stage requires ${cfg.objective.targetApex} apexes but only ${apexTurns.length} apex turns defined`);
  }

  return {
    valid: issues.length === 0,
    issues,
    stage: cfg.stage,
    name: cfg.name,
    difficulty: cfg.difficulty,
    length: totalCalculatedLength,
    roadWidth: cfg.roadWidth,
    safeClearance: cfg.safeClearance,
    apexCount: apexTurns.length,
    obstacleCount: (cfg.obstacles || []).length,
    checkpointCount: (cfg.checkpoints || []).length
  };
}
