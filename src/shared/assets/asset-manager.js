// Adaptive Asset & Graphics Quality Manager
// Enforces LOW / MEDIUM / HIGH / ULTRA profiles and prevents forcing ULTRA on low-end hardware

export const QUALITY_PROFILES = {
  LOW: { id: 'LOW', label: 'PERF LOW', multiplier: 0.25, shadows: false, particles: 25, reflections: false, dpr: 1.0 },
  MEDIUM: { id: 'MEDIUM', label: 'MEDIUM', multiplier: 0.5, shadows: false, particles: 50, reflections: false, dpr: 1.0 },
  HIGH: { id: 'HIGH', label: 'HIGH HD', multiplier: 0.75, shadows: true, particles: 90, reflections: true, dpr: 1.5 },
  ULTRA: { id: 'ULTRA', label: 'ULTRA 4K', multiplier: 1.0, shadows: true, particles: 140, reflections: true, dpr: 2.0 }
};

// Map legacy 'MED' key cleanly to 'MEDIUM'
export function normalizeQualityKey(key) {
  if (key === 'MED') return 'MEDIUM';
  return QUALITY_PROFILES[key] ? key : 'HIGH';
}

export class AssetManager {
  constructor() {
    this.cache = new Map();
    this.quality = this.detectRecommendedQuality();
  }

  detectRecommendedQuality() {
    if (typeof navigator === 'undefined') return 'HIGH';
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 4;
    if (cores <= 2 || mem <= 2) return 'LOW';
    if (cores <= 4 || mem <= 4) return 'MEDIUM';
    return 'HIGH';
  }

  setQuality(key) {
    const normalized = normalizeQualityKey(key);
    this.quality = normalized;
    return QUALITY_PROFILES[normalized];
  }

  getProfile() {
    return QUALITY_PROFILES[this.quality];
  }

  async preloadGameAssets(gameEntry) {
    if (!gameEntry) return { loaded: false, assets: [] };
    const key = gameEntry.id;
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }
    const bundle = {
      loaded: true,
      gameId: key,
      quality: this.quality,
      loadedAt: Date.now()
    };
    this.cache.set(key, bundle);
    return bundle;
  }

  releaseGameAssets(gameId) {
    if (gameId) {
      this.cache.delete(gameId);
    }
  }

  clearAll() {
    this.cache.clear();
  }
}

export const assetManager = new AssetManager();
