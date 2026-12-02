// Centralized 500-Game Registry Service
// Single source of truth backed by GAME_REGISTRY.json

import registryData from '../../GAME_REGISTRY.json' with { type: 'json' };

export const VALID_STATUSES = ['PLANNED', 'IN DEVELOPMENT', 'PLAYABLE', 'PUBLISHED', 'DISABLED'];

export class GameRegistry {
  constructor(data = registryData) {
    this.platform = data.platform || 'Vortex Arcade';
    this.version = data.version || '2.0.0-FOUNDATION';
    this.genres = data.genres || [];
    this.games = (data.games || []).map(g => ({ ...g }));
  }

  getAllGames() {
    return this.games;
  }

  getGenres() {
    return this.genres;
  }

  getGameById(id) {
    return this.games.find(g => g.id === id || g.legacyId === id) || null;
  }

  isLaunchable(game) {
    return Boolean(game && (game.status === 'PUBLISHED' || game.status === 'PLAYABLE'));
  }

  getPlayableGames() {
    return this.games.filter(g => this.isLaunchable(g));
  }

  getGamesByGenre(genreId) {
    return this.games.filter(g => g.genre === genreId);
  }

  getStatusSummary() {
    const counts = { PUBLISHED: 0, PLAYABLE: 0, 'IN DEVELOPMENT': 0, PLANNED: 0, DISABLED: 0 };
    for (const g of this.games) {
      counts[g.status] = (counts[g.status] || 0) + 1;
    }
    return counts;
  }

  getGenreStats() {
    return this.genres.map(genre => {
      const list = this.getGamesByGenre(genre.id);
      const playableCount = list.filter(g => this.isLaunchable(g)).length;
      const publishedCount = list.filter(g => g.status === 'PUBLISHED').length;
      return {
        ...genre,
        totalCount: list.length,
        playableCount,
        publishedCount,
        plannedCount: list.filter(g => g.status === 'PLANNED').length
      };
    });
  }

  searchAndFilter({ query = '', genre = 'all', status = 'all', difficulty = 'all', sort = 'catalog' } = {}) {
    const q = String(query).trim().toLowerCase();

    let results = this.games.filter(g => {
      if (genre !== 'all' && g.genre !== genre) return false;
      if (status === 'launchable') {
        if (!this.isLaunchable(g)) return false;
      } else if (status !== 'all' && g.status !== status) {
        return false;
      }
      if (difficulty !== 'all' && !String(g.difficulty).includes(difficulty)) return false;
      if (q) {
        const hay = `${g.title} ${g.shortDescription} ${g.genreLabel} ${(g.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'playable_first') {
      const rank = { PUBLISHED: 0, PLAYABLE: 1, 'IN DEVELOPMENT': 2, PLANNED: 3, DISABLED: 4 };
      results = [...results].sort((a, b) => (rank[a.status] ?? 9) - (rank[b.status] ?? 9) || a.catalogNumber - b.catalogNumber);
    } else if (sort === 'title_asc') {
      results = [...results].sort((a, b) => a.title.localeCompare(b.title));
    } else {
      results = [...results].sort((a, b) => a.catalogNumber - b.catalogNumber);
    }

    return results;
  }
}

export const gameRegistry = new GameRegistry();
