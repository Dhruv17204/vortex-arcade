import catalogue200 from '../../GAME_CATALOGUE_200.json' with { type: 'json' };

const V2_LOADERS = {
  'RAC-001': () => import('../games-v2/rac-001.js'),
  'RAC-002': () => import('../games-v2/rac-002.js'),
  'RAC-003': () => import('../games-v2/rac-003.js'),
  'RAC-004': () => import('../games-v2/rac-004.js'),
  'RAC-005': () => import('../games-v2/rac-005.js'),
  'RAC-006': () => import('../games-v2/rac-006.js'),
  'RAC-007': () => import('../games-v2/rac-007.js'),
  'RAC-008': () => import('../games-v2/rac-008.js'),
  'RAC-009': () => import('../games-v2/rac-009.js'),
  'RAC-010': () => import('../games-v2/rac-010.js'),
  'RAC-011': () => import('../games-v2/rac-011.js'),
  'RAC-012': () => import('../games-v2/rac-012.js'),
  'RAC-013': () => import('../games-v2/rac-013.js'),
  'RAC-014': () => import('../games-v2/rac-014.js'),
  'RAC-015': () => import('../games-v2/rac-015.js'),
  'RAC-016': () => import('../games-v2/rac-016.js'),
  'RAC-017': () => import('../games-v2/rac-017.js'),
  'RAC-018': () => import('../games-v2/rac-018.js'),
  'RAC-019': () => import('../games-v2/rac-019.js'),
  'RAC-020': () => import('../games-v2/rac-020.js'),
  'ADV-001': () => import('../games-v2/adv-001.js'),
  'ADV-002': () => import('../games-v2/adv-002.js'),
  'ADV-003': () => import('../games-v2/adv-003.js'),
  'ADV-004': () => import('../games-v2/adv-004.js'),
  'ADV-005': () => import('../games-v2/adv-005.js'),
  'ADV-006': () => import('../games-v2/adv-006.js'),
  'ADV-007': () => import('../games-v2/adv-007.js'),
  'ADV-008': () => import('../games-v2/adv-008.js'),
  'ADV-009': () => import('../games-v2/adv-009.js'),
  'ADV-010': () => import('../games-v2/adv-010.js'),
  'ADV-011': () => import('../games-v2/adv-011.js'),
  'ADV-012': () => import('../games-v2/adv-012.js'),
  'ADV-013': () => import('../games-v2/adv-013.js'),
  'ADV-014': () => import('../games-v2/adv-014.js'),
  'ADV-015': () => import('../games-v2/adv-015.js'),
  'ADV-016': () => import('../games-v2/adv-016.js'),
  'ADV-017': () => import('../games-v2/adv-017.js'),
  'ADV-018': () => import('../games-v2/adv-018.js'),
  'ADV-019': () => import('../games-v2/adv-019.js'),
  'ADV-020': () => import('../games-v2/adv-020.js'),
  'PUZ-001': () => import('../games-v2/puz-001.js'),
  'PUZ-002': () => import('../games-v2/puz-002.js'),
  'PUZ-003': () => import('../games-v2/puz-003.js'),
  'PUZ-004': () => import('../games-v2/puz-004.js'),
  'PUZ-005': () => import('../games-v2/puz-005.js'),
  'PUZ-006': () => import('../games-v2/puz-006.js'),
  'PUZ-007': () => import('../games-v2/puz-007.js'),
  'PUZ-008': () => import('../games-v2/puz-008.js'),
  'PUZ-009': () => import('../games-v2/puz-009.js'),
  'PUZ-010': () => import('../games-v2/puz-010.js'),
  'PUZ-011': () => import('../games-v2/puz-011.js'),
  'PUZ-012': () => import('../games-v2/puz-012.js'),
  'PUZ-013': () => import('../games-v2/puz-013.js'),
  'PUZ-014': () => import('../games-v2/puz-014.js'),
  'PUZ-015': () => import('../games-v2/puz-015.js'),
  'PUZ-016': () => import('../games-v2/puz-016.js'),
  'PUZ-017': () => import('../games-v2/puz-017.js'),
  'PUZ-018': () => import('../games-v2/puz-018.js'),
  'PUZ-019': () => import('../games-v2/puz-019.js'),
  'PUZ-020': () => import('../games-v2/puz-020.js'),
  'SPO-001': () => import('../games-v2/spo-001.js'),
  'SPO-002': () => import('../games-v2/spo-002.js'),
  'SPO-003': () => import('../games-v2/spo-003.js'),
  'SPO-004': () => import('../games-v2/spo-004.js'),
  'SPO-005': () => import('../games-v2/spo-005.js'),
  'SPO-006': () => import('../games-v2/spo-006.js'),
  'SPO-007': () => import('../games-v2/spo-007.js'),
  'SPO-008': () => import('../games-v2/spo-008.js'),
  'SPO-009': () => import('../games-v2/spo-009.js'),
  'SPO-010': () => import('../games-v2/spo-010.js'),
  'SPO-011': () => import('../games-v2/spo-011.js'),
  'SPO-012': () => import('../games-v2/spo-012.js'),
  'SPO-013': () => import('../games-v2/spo-013.js'),
  'SPO-014': () => import('../games-v2/spo-014.js'),
  'SPO-015': () => import('../games-v2/spo-015.js'),
  'SPO-016': () => import('../games-v2/spo-016.js'),
  'SPO-017': () => import('../games-v2/spo-017.js'),
  'SPO-018': () => import('../games-v2/spo-018.js'),
  'SPO-019': () => import('../games-v2/spo-019.js'),
  'SPO-020': () => import('../games-v2/spo-020.js'),
  'SUR-001': () => import('../games-v2/sur-001.js'),
  'SUR-002': () => import('../games-v2/sur-002.js'),
  'SUR-003': () => import('../games-v2/sur-003.js'),
  'SUR-004': () => import('../games-v2/sur-004.js'),
  'SUR-005': () => import('../games-v2/sur-005.js'),
  'SUR-006': () => import('../games-v2/sur-006.js'),
  'SUR-007': () => import('../games-v2/sur-007.js'),
  'SUR-008': () => import('../games-v2/sur-008.js'),
  'SUR-009': () => import('../games-v2/sur-009.js'),
  'SUR-010': () => import('../games-v2/sur-010.js'),
  'SUR-011': () => import('../games-v2/sur-011.js'),
  'SUR-012': () => import('../games-v2/sur-012.js'),
  'SUR-013': () => import('../games-v2/sur-013.js'),
  'SUR-014': () => import('../games-v2/sur-014.js'),
  'SUR-015': () => import('../games-v2/sur-015.js'),
  'SUR-016': () => import('../games-v2/sur-016.js'),
  'SUR-017': () => import('../games-v2/sur-017.js'),
  'SUR-018': () => import('../games-v2/sur-018.js'),
  'SUR-019': () => import('../games-v2/sur-019.js'),
  'SUR-020': () => import('../games-v2/sur-020.js'),
  'PLA-001': () => import('../games-v2/pla-001.js'),
  'PLA-002': () => import('../games-v2/pla-002.js'),
  'PLA-003': () => import('../games-v2/pla-003.js'),
  'PLA-004': () => import('../games-v2/pla-004.js'),
  'PLA-005': () => import('../games-v2/pla-005.js'),
  'PLA-006': () => import('../games-v2/pla-006.js'),
  'PLA-007': () => import('../games-v2/pla-007.js'),
  'PLA-008': () => import('../games-v2/pla-008.js'),
  'PLA-009': () => import('../games-v2/pla-009.js'),
  'PLA-010': () => import('../games-v2/pla-010.js'),
  'PLA-011': () => import('../games-v2/pla-011.js'),
  'PLA-012': () => import('../games-v2/pla-012.js'),
  'PLA-013': () => import('../games-v2/pla-013.js'),
  'PLA-014': () => import('../games-v2/pla-014.js'),
  'PLA-015': () => import('../games-v2/pla-015.js'),
  'PLA-016': () => import('../games-v2/pla-016.js'),
  'PLA-017': () => import('../games-v2/pla-017.js'),
  'PLA-018': () => import('../games-v2/pla-018.js'),
  'PLA-019': () => import('../games-v2/pla-019.js'),
  'PLA-020': () => import('../games-v2/pla-020.js'),
  'SIM-001': () => import('../games-v2/sim-001.js'),
  'SIM-002': () => import('../games-v2/sim-002.js'),
  'SIM-003': () => import('../games-v2/sim-003.js'),
  'SIM-004': () => import('../games-v2/sim-004.js'),
  'SIM-005': () => import('../games-v2/sim-005.js'),
  'SIM-006': () => import('../games-v2/sim-006.js'),
  'SIM-007': () => import('../games-v2/sim-007.js'),
  'SIM-008': () => import('../games-v2/sim-008.js'),
  'SIM-009': () => import('../games-v2/sim-009.js'),
  'SIM-010': () => import('../games-v2/sim-010.js'),
  'SIM-011': () => import('../games-v2/sim-011.js'),
  'SIM-012': () => import('../games-v2/sim-012.js'),
  'SIM-013': () => import('../games-v2/sim-013.js'),
  'SIM-014': () => import('../games-v2/sim-014.js'),
  'SIM-015': () => import('../games-v2/sim-015.js'),
  'SIM-016': () => import('../games-v2/sim-016.js'),
  'SIM-017': () => import('../games-v2/sim-017.js'),
  'SIM-018': () => import('../games-v2/sim-018.js'),
  'SIM-019': () => import('../games-v2/sim-019.js'),
  'SIM-020': () => import('../games-v2/sim-020.js')
};

const GAMES_200 = Array.isArray(catalogue200)
  ? catalogue200
  : (catalogue200.games || Object.values(catalogue200).flat());

export function getV2Games() {
  return GAMES_200;
}

export function getV2GameById(id) {
  return GAMES_200.find((g) => g.id === id) || null;
}

export function isV2Implemented(id) {
  return Boolean(V2_LOADERS[id]);
}

export async function loadV2EngineClass(id) {
  const loader = V2_LOADERS[id];
  if (!loader) {
    throw new Error(`Vortex 2.0 game "${id}" is not implemented yet.`);
  }
  const mod = await loader();
  const EngineClass = mod.default || Object.values(mod).find((v) => typeof v === 'function');
  if (!EngineClass) {
    throw new Error(`Vortex 2.0 module for "${id}" did not export a valid engine class.`);
  }
  return EngineClass;
}
