// Universal 30-Level Progression & Persistence System
export class LevelSystem {
  constructor(gameId, totalLevels = 30) {
    this.gameId = gameId;
    this.totalLevels = totalLevels;
    this.currentLevel = 1;
    this.unlockedLevels = this.loadProgress();
  }

  loadProgress() {
    try {
      const data = JSON.parse(localStorage.getItem(`vortex_levels_${this.gameId}`) || '{}');
      return {
        highestUnlocked: data.highestUnlocked || 1,
        stars: data.stars || {} // { levelNum: 1..3 }
      };
    } catch {
      return { highestUnlocked: 1, stars: {} };
    }
  }

  saveProgress(levelNum, stars = 3) {
    this.unlockedLevels.highestUnlocked = Math.max(
      this.unlockedLevels.highestUnlocked,
      Math.min(this.totalLevels, levelNum + 1)
    );
    this.unlockedLevels.stars[levelNum] = Math.max(
      this.unlockedLevels.stars[levelNum] || 0,
      stars
    );

    localStorage.setItem(
      `vortex_levels_${this.gameId}`,
      JSON.stringify(this.unlockedLevels)
    );
  }

  isUnlocked(levelNum) {
    return levelNum <= this.unlockedLevels.highestUnlocked;
  }

  getStars(levelNum) {
    return this.unlockedLevels.stars[levelNum] || 0;
  }

  // Generates 30 distinct level profiles with different biomes, speed multipliers, and objective targets
  static generateLevelProfiles(gameCategory) {
    const biomes = [
      { name: 'Suburban Outskirts', bg: '#1e293b', floor: '#334155', weather: 'clear' },
      { name: 'Downtown Metropolis', bg: '#0f172a', floor: '#1e293b', weather: 'neon_night' },
      { name: 'Industrial Docklands', bg: '#1c1917', floor: '#292524', weather: 'rain' },
      { name: 'Red Rock Canyon', bg: '#451a03', floor: '#78350f', weather: 'dust_storm' },
      { name: 'Alpine Frost Valley', bg: '#082f49', floor: '#0c4a6e', weather: 'snow' },
      { name: 'Volcanic Caldera', bg: '#3b0764', floor: '#581c87', weather: 'ember' }
    ];

    const profiles = [];
    for (let i = 1; i <= 30; i++) {
      const biome = biomes[Math.floor((i - 1) / 5) % biomes.length];
      const tier = Math.ceil(i / 5);
      profiles.push({
        level: i,
        name: `Stage ${i}: ${biome.name}`,
        biome: biome.name,
        bgTheme: biome.bg,
        floorTheme: biome.floor,
        weather: biome.weather,
        difficultyTier: tier,
        speedMultiplier: 1.0 + (i - 1) * 0.04,
        targetScore: 500 * i,
        obstacleDensity: Math.min(0.9, 0.3 + (i - 1) * 0.02),
        enemyHpScale: 1.0 + (i - 1) * 0.08
      });
    }
    return profiles;
  }
}
