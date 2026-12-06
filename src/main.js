import { RACING_WORLDS, STAGE_CONFIGS, getStageConfig, getWorldConfig } from './games/neon-drift-stages.js';
import { sound } from './audio.js';
import { GAMES, UNIVERSES } from './games-data.js';
import { LevelSystem } from './level-system.js';
import { ArtworkEngine } from './artwork-engine.js';
import { gameRegistry } from './registry/game-registry.js';
import { GameRuntime } from './runtime/game-runtime.js';
import { assetManager, normalizeQualityKey } from './shared/assets/asset-manager.js';
import { getV2Games, getV2GameById, isV2Implemented, loadV2EngineClass } from './v2/catalogue-loader.js';
import { drawV2Cover, drawDailySkyIslandsCover, drawHeroIllustration, normalizeGenreKey, getFeaturedArtworkUrl } from './ui/v2-artwork.js';

const QUALITY_PROFILES = {
  ULTRA: { id: 'ULTRA', label: 'ULTRA 4K', multiplier: 1.0, shadows: true, dpr: window.devicePixelRatio || 2 },
  HIGH:  { id: 'HIGH',  label: 'HIGH HD',  multiplier: 0.75, shadows: true, dpr: 1.5 },
  MED:   { id: 'MED',   label: 'MEDIUM',   multiplier: 0.5, shadows: false, dpr: 1.0 },
  LOW:   { id: 'LOW',   label: 'PERF LOW', multiplier: 0.25, shadows: false, dpr: 1.0 }
};

export class VortexPortal {
  constructor() {
    this.games = GAMES;
    this.registry = gameRegistry;
    this.genres = this.registry.getGenres();
    this.activeGenreId = this.genres[0] ? this.genres[0].id : 'racing';
    this.registryFilters = { query: '', status: 'all', difficulty: 'all', sort: 'playable_first' };
    this.universes = UNIVERSES;
    this.activeUniverse = this.universes[0];
    this.searchQuery = '';
    this.favorites = this.loadFavorites();
    this.highScores = this.loadHighScores();
    this.quality = localStorage.getItem('vortex_quality') || 'ULTRA';

    // Active Game & Modal
    this.activeGame = null;
    this.gameRuntime = null;
    this.gameInstance = null;
    this.currentLevel = 1;
    this.levelSystem = null;
    this.levelProfiles = [];
    this.isTheater = false;

    // Hero Spotlight Carousel
    this.heroGames = [
      this.games.find(g => g.id === 'neon-drift') || this.games[0],
      this.games.find(g => g.id === 'football-stars') || this.games[1],
      this.games.find(g => g.id === 'zombie-survival') || this.games[2],
      this.games.find(g => g.id === 'chess-online') || this.games[3]
    ];
    this.activeHeroIndex = 0;

    this.v2ShowAll = false;
    this.v2FormatFilterValue = 'ALL';
    this.activePlatformFilter = 'all';

    this.initElements();
    this.applyQuality(this.quality, false);
    this.initHeroCanvas();
    this.bindEvents();
    this.renderHeroSpotlight();
    this.renderDailyGamePick();
    this.renderGenreTiles();
    this.renderNewGamesSection();
    this.renderVortex2Section();
    this.renderTrendingGrid();
    this.renderUniverseTabs();
    this.renderActiveUniverse();
    this.renderEditorsPicks();
    this.renderMultiplayerArena();
    this.updatePlayerTelemetry();
    this.updateSoundIcons();
    this.handleRouteHash();
  }

  loadFavorites() {
    try {
      return JSON.parse(localStorage.getItem('vortex_favorites') || '[]');
    } catch {
      return [];
    }
  }

  saveFavorites() {
    localStorage.setItem('vortex_favorites', JSON.stringify(this.favorites));
  }

  loadHighScores() {
    try {
      return JSON.parse(localStorage.getItem('vortex_highscores') || '{}');
    } catch {
      return {};
    }
  }

  saveHighScore(gameId, score) {
    if (!this.highScores[gameId] || score > this.highScores[gameId]) {
      this.highScores[gameId] = score;
      localStorage.setItem('vortex_highscores', JSON.stringify(this.highScores));
      return true;
    }
    return false;
  }

  initElements() {
    this.headerQualityBtn = document.getElementById('headerQualityBtn');
    this.headerQualityText = document.getElementById('headerQualityText');
    this.modalQualityBtn = document.getElementById('modalQualityBtn');
    this.modalQualityText = document.getElementById('modalQualityText');

    // Header & Search
    this.searchInput = document.getElementById('searchInput');
    this.randomGameBtn = document.getElementById('randomGameBtn');
    this.soundToggleBtn = document.getElementById('soundToggleBtn');
    this.soundIconOn = document.getElementById('soundIconOn');
    this.soundIconOff = document.getElementById('soundIconOff');
    this.favoritesFilterBtn = document.getElementById('favoritesFilterBtn');
    this.headerTotalStars = document.getElementById('headerTotalStars');

    // Hero Section
    this.heroCanvas = document.getElementById('heroCanvasBg');
    this.heroTitle = document.getElementById('heroTitle');
    this.heroDesc = document.getElementById('heroDesc');
    this.heroPlayBtn = document.getElementById('heroPlayBtn');
    this.heroExploreBtn = document.getElementById('heroExploreBtn');
    this.heroCarouselNav = document.getElementById('heroCarouselNav');

    // Sections
    this.trendingGrid = document.getElementById('trendingGrid');
    this.universeTabs = document.getElementById('universeTabs');
    this.universePanel = document.getElementById('universePanel');
    this.editorsPicksGrid = document.getElementById('editorsPicksGrid');
    this.multiplayerGrid = document.getElementById('multiplayerGrid');
    this.journeyTotalStars = document.getElementById('journeyTotalStars');
    this.journeyStagesUnlocked = document.getElementById('journeyStagesUnlocked');
    this.journeyGamesMastered = document.getElementById('journeyGamesMastered');

    // Modal Player
    this.modal = document.getElementById('gameModal');
    this.modalTitle = document.getElementById('modalTitle');
    this.modalCategoryTag = document.getElementById('modalCategoryTag');
    this.modalLiveScore = document.getElementById('modalLiveScore');
    this.modalHighScore = document.getElementById('modalHighScore');
    this.modalFavBtn = document.getElementById('modalFavBtn');
    this.modalRestartBtn = document.getElementById('modalRestartBtn');
    this.modalTheaterBtn = document.getElementById('modalTheaterBtn');
    this.modalFullscreenBtn = document.getElementById('modalFullscreenBtn');
    this.modalCloseBtn = document.getElementById('modalCloseBtn');
    this.modalControlsGuide = document.getElementById('controlsText');
    this.stageContainer = document.getElementById('stageContainer');
    this.gameCanvas = document.getElementById('activeGameCanvas');
    this.gameIframe = document.getElementById('activeGameIframe');

    // Stage Selector
    this.modalLevelBadge = document.getElementById('modalLevelBadge');
    this.modalLevelNum = document.getElementById('modalLevelNum');
    this.modalLevelSelectBtn = document.getElementById('modalLevelSelectBtn');
    this.levelSelectOverlay = document.getElementById('levelSelectOverlay');
    this.levelSelectGameTitle = document.getElementById('levelSelectGameTitle');
    this.closeLevelSelectBtn = document.getElementById('closeLevelSelectBtn');
    this.levelGridContainer = document.getElementById('levelGridContainer');

    // Game Over Overlay
    this.gameOverOverlay = document.getElementById('gameOverOverlay');
    this.gameOverBadge = document.getElementById('gameOverBadge');
    this.overlayFinalScore = document.getElementById('overlayFinalScore');
    this.overlayBestScore = document.getElementById('overlayBestScore');
    this.overlayPlayAgainBtn = document.getElementById('overlayPlayAgainBtn');

    // Stage Complete Overlay
    this.stageCompleteOverlay = document.getElementById('stageCompleteOverlay');
    this.stageCompleteTitle = document.getElementById('stageCompleteTitle');
    this.stageCompleteStars = document.getElementById('stageCompleteStars');
    this.stageCompleteFinalScore = document.getElementById('stageCompleteFinalScore');
    this.stageCompleteBestScore = document.getElementById('stageCompleteBestScore');
    this.stageNextBtn = document.getElementById('stageNextBtn');
    this.stageReplayBtn = document.getElementById('stageReplayBtn');

    // Pre-Race Stage Briefing / Preview Overlay
    this.stagePreviewOverlay = document.getElementById('stagePreviewOverlay');
    this.previewWorldName = document.getElementById('previewWorldName');
    this.previewDifficultyBadge = document.getElementById('previewDifficultyBadge');
    this.previewStageTitle = document.getElementById('previewStageTitle');
    this.previewStageDesc = document.getElementById('previewStageDesc');
    this.previewTrackLength = document.getElementById('previewTrackLength');
    this.previewBestScore = document.getElementById('previewBestScore');
    this.previewCompletionStatus = document.getElementById('previewCompletionStatus');
    this.previewPrimaryObjective = document.getElementById('previewPrimaryObjective');
    this.previewExpectedChallenges = document.getElementById('previewExpectedChallenges');
    this.previewStartBtn = document.getElementById('previewStartBtn');
    this.previewSelectStageBtn = document.getElementById('previewSelectStageBtn');

    // Mobile Touch Controls
    this.touchBtnLeft = document.getElementById('touchBtnLeft');
    this.touchBtnRight = document.getElementById('touchBtnRight');
    this.touchBtnGas = document.getElementById('touchBtnGas');
    this.touchBtnBrake = document.getElementById('touchBtnBrake');
    this.touchBtnDrift = document.getElementById('touchBtnDrift');

    // Vortex 2.0 Section & Redesign Controls
    this.heroIllustrationCanvas = document.getElementById('heroIllustrationCanvas');
    this.dailyPickCanvas = document.getElementById('dailyPickCanvas');
    this.dailyPickCardBtn = document.getElementById('dailyPickCardBtn');
    this.dailyPickPlayBtn = document.getElementById('dailyPickPlayBtn');
    this.explorePromoCard = document.getElementById('explorePromoCard');
    this.genreTilesGrid = document.getElementById('genreTilesGrid');
    this.newGamesGrid = document.getElementById('newGamesGrid');
    this.vortex2Grid = document.getElementById('vortex2Grid');
    this.v2GenreBar = document.getElementById('v2GenreBar');
    this.v2FormatFilter = document.getElementById('v2FormatFilter');
    this.v2ShowAllBtn = document.getElementById('v2ShowAllBtn');
    this.v2LibrarySummary = document.getElementById('v2LibrarySummary');
    this.v2ActiveGenre = 'ALL';

    this.searchResultsSection = document.getElementById('searchResultsSection');
    this.searchResultsGrid = document.getElementById('searchResultsGrid');
    this.searchResultsHeading = document.getElementById('searchResultsHeading');
    this.clearSearchBtn = document.getElementById('clearSearchBtn');

    this.notificationsBtn = document.getElementById('notificationsBtn');
    this.notificationsPopover = document.getElementById('notificationsPopover');
    this.closeNotificationsBtn = document.getElementById('closeNotificationsBtn');
    this.playerProfileBtn = document.getElementById('playerProfileBtn');
    this.profilePopover = document.getElementById('profilePopover');
    this.closeProfileBtn = document.getElementById('closeProfileBtn');
    this.mobileMenuBtn = document.getElementById('mobileMenuBtn');
    this.mobileNavDrawer = document.getElementById('mobileNavDrawer');

    this.trendingViewAllBtn = document.getElementById('trendingViewAllBtn');
    this.newViewAllBtn = document.getElementById('newViewAllBtn');
    this.toggleClassicRegistryBtn = document.getElementById('toggleClassicRegistryBtn');
    this.classicRegistryBody = document.getElementById('classicRegistryBody');

    // 500-Game Registry & Brief Modal
    this.registrySearchInput = document.getElementById('registrySearchInput');
    this.registryStatusFilter = document.getElementById('registryStatusFilter');
    this.registryDifficultyFilter = document.getElementById('registryDifficultyFilter');
    this.registrySortSelect = document.getElementById('registrySortSelect');
    this.journeyPlayableCount = document.getElementById('journeyPlayableCount');

    this.briefModalOverlay = document.getElementById('briefModalOverlay');
    this.closeBriefModalBtn = document.getElementById('closeBriefModalBtn');
    this.briefStatusBadge = document.getElementById('briefStatusBadge');
    this.briefGameTitle = document.getElementById('briefGameTitle');
    this.briefGameMeta = document.getElementById('briefGameMeta');
    this.briefGameDesc = document.getElementById('briefGameDesc');
    this.briefCharSpec = document.getElementById('briefCharSpec');
    this.briefEnvSpec = document.getElementById('briefEnvSpec');
    this.briefControlsSpec = document.getElementById('briefControlsSpec');
    this.briefTestStatus = document.getElementById('briefTestStatus');

    // Toast
    this.toast = document.getElementById('toast');
    this.toastMsg = document.getElementById('toastMessage');
  }

  // Atmospheric Cinematic Environment & Hero Mascot Artwork
  initHeroCanvas() {
    if (this.heroIllustrationCanvas) {
      drawHeroIllustration(this.heroIllustrationCanvas);
    }
    if (!this.heroCanvas) return;
    const ctx = this.heroCanvas.getContext('2d');
    this.heroAnimTime = 0;

    const render = () => {
      if (!this.activeGame && ctx) {
        const activeHero = this.heroGames[this.activeHeroIndex];
        const heroId = activeHero ? activeHero.id : 'neon-drift';

        ArtworkEngine.drawHeroEnvironment(ctx, this.heroCanvas.width, this.heroCanvas.height, heroId, this.heroAnimTime);
        this.heroAnimTime += 0.016;
      }

      requestAnimationFrame(render);
    };
    render();
  }

  bindEvents() {
    // Search across all 200+ v2 & flagship games
    this.searchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.trim().toLowerCase();
      this.renderSearchResults();
      this.renderTrendingGrid();
    });

    if (this.clearSearchBtn) {
      this.clearSearchBtn.addEventListener('click', () => {
        if (this.searchInput) this.searchInput.value = '';
        this.searchQuery = '';
        this.renderSearchResults();
        this.renderTrendingGrid();
      });
    }

    // Top Navigation Active State & Mobile Drawer
    if (typeof document !== 'undefined' && document.querySelectorAll) {
      document.querySelectorAll('.nav-link, .mobile-nav-link').forEach((link) => {
        link.addEventListener('click', () => {
          document.querySelectorAll('.nav-link').forEach((n) => n.classList.remove('active'));
          if (link.classList.contains('nav-link')) link.classList.add('active');
          if (this.mobileNavDrawer) this.mobileNavDrawer.classList.remove('open');
        });
      });

      document.querySelectorAll('.platform-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          sound.click();
          document.querySelectorAll('.platform-chip').forEach((c) => c.classList.remove('active'));
          chip.classList.add('active');
          const pf = chip.dataset ? chip.dataset.platform : 'all';
          this.activePlatformFilter = pf || 'all';
          if (this.v2FormatFilter) {
            this.v2FormatFilter.value = pf === '2D' ? '2D' : 'ALL';
            this.v2FormatFilterValue = this.v2FormatFilter.value;
          }
          if (pf === 'CAS') {
            this.v2ActiveGenre = 'Casual & Arcade';
          } else {
            this.v2ActiveGenre = 'ALL';
          }
          this.renderVortex2Section();
          const label = pf === 'all' ? 'All Desktop & WebGL Games' : (pf === '2D' ? 'Tablet-Friendly 2D Canvas Games' : 'Quick Mobile & Casual Games');
          this.showToast(`Platform Filter: ${label}`);
        });
      });

      document.querySelectorAll('[data-quick-launch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.notificationsPopover) this.notificationsPopover.classList.remove('open');
          this.launchV2Game(btn.dataset.quickLaunch);
        });
      });
    }

    if (this.notificationsBtn) {
      this.notificationsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.profilePopover) this.profilePopover.classList.remove('open');
        if (this.notificationsPopover) this.notificationsPopover.classList.toggle('open');
      });
    }
    if (this.closeNotificationsBtn) {
      this.closeNotificationsBtn.addEventListener('click', () => this.notificationsPopover?.classList.remove('open'));
    }
    if (this.playerProfileBtn) {
      this.playerProfileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.notificationsPopover) this.notificationsPopover.classList.remove('open');
        if (this.profilePopover) this.profilePopover.classList.toggle('open');
      });
    }
    if (this.closeProfileBtn) {
      this.closeProfileBtn.addEventListener('click', () => this.profilePopover?.classList.remove('open'));
    }
    if (this.mobileMenuBtn && this.mobileNavDrawer) {
      this.mobileMenuBtn.addEventListener('click', () => {
        this.mobileNavDrawer.classList.toggle('open');
      });
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('click', (e) => {
        const target = e && e.target;
        if (this.notificationsPopover && target && !target.closest?.('#notificationsPopover') && !target.closest?.('#notificationsBtn')) {
          this.notificationsPopover.classList.remove('open');
        }
        if (this.profilePopover && target && !target.closest?.('#profilePopover') && !target.closest?.('#playerProfileBtn')) {
          this.profilePopover.classList.remove('open');
        }
      });
    }

    if (this.dailyPickCardBtn) {
      this.dailyPickCardBtn.addEventListener('click', () => this.launchV2Game('PLA-001'));
    }
    if (this.dailyPickPlayBtn) {
      this.dailyPickPlayBtn.addEventListener('click', () => this.launchV2Game('PLA-001'));
    }
    if (this.explorePromoCard) {
      const scrollGenres = () => {
        sound.click();
        const el = document.getElementById('browseGenreSection');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      };
      this.explorePromoCard.addEventListener('click', scrollGenres);
      this.explorePromoCard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scrollGenres(); }
      });
    }

    if (this.trendingViewAllBtn) {
      this.trendingViewAllBtn.addEventListener('click', () => {
        this.v2ActiveGenre = 'ALL';
        this.v2ShowAll = true;
        this.renderVortex2Section();
        document.getElementById('vortex2Section')?.scrollIntoView({ behavior: 'smooth' });
      });
    }
    if (this.newViewAllBtn) {
      this.newViewAllBtn.addEventListener('click', () => {
        this.v2ActiveGenre = 'ALL';
        this.v2ShowAll = true;
        this.renderVortex2Section(true);
        document.getElementById('vortex2Section')?.scrollIntoView({ behavior: 'smooth' });
      });
    }
    if (this.v2FormatFilter) {
      this.v2FormatFilter.addEventListener('change', (e) => {
        this.v2FormatFilterValue = e.target.value;
        this.renderVortex2Section();
      });
    }
    if (this.v2ShowAllBtn) {
      this.v2ShowAllBtn.addEventListener('click', () => {
        this.v2ShowAll = !this.v2ShowAll;
        this.renderVortex2Section();
      });
    }
    if (this.toggleClassicRegistryBtn && this.classicRegistryBody) {
      this.toggleClassicRegistryBtn.addEventListener('click', () => {
        const hidden = this.classicRegistryBody.style.display === 'none';
        this.classicRegistryBody.style.display = hidden ? 'block' : 'none';
        this.toggleClassicRegistryBtn.textContent = hidden ? 'Collapse Archive' : 'Expand Archive';
      });
    }

    // 500-Game Registry Filters
    if (this.registrySearchInput) {
      this.registrySearchInput.addEventListener('input', (e) => {
        this.registryFilters.query = e.target.value.trim();
        this.renderActiveUniverse();
      });
    }
    if (this.registryStatusFilter) {
      this.registryStatusFilter.addEventListener('change', (e) => {
        this.registryFilters.status = e.target.value;
        this.renderActiveUniverse();
      });
    }
    if (this.registryDifficultyFilter) {
      this.registryDifficultyFilter.addEventListener('change', (e) => {
        this.registryFilters.difficulty = e.target.value;
        this.renderActiveUniverse();
      });
    }
    if (this.registrySortSelect) {
      this.registrySortSelect.addEventListener('change', (e) => {
        this.registryFilters.sort = e.target.value;
        this.renderActiveUniverse();
      });
    }

    // Production Brief Modal Controls
    if (this.closeBriefModalBtn) {
      this.closeBriefModalBtn.addEventListener('click', () => {
        sound.click();
        this.closeBriefModal();
      });
    }
    if (this.briefModalOverlay) {
      this.briefModalOverlay.addEventListener('click', (e) => {
        if (e.target === this.briefModalOverlay) {
          this.closeBriefModal();
        }
      });
    }

    // Hash Routing (#genre/:id, #game/:id)
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('hashchange', () => this.handleRouteHash());
    }

    // Quality Profile Toggles
    if (this.headerQualityBtn) {
      this.headerQualityBtn.addEventListener('click', () => {
        sound.click();
        this.cycleQuality();
      });
    }
    if (this.modalQualityBtn) {
      this.modalQualityBtn.addEventListener('click', () => {
        sound.click();
        this.cycleQuality();
      });
    }

    // Surprise Me
    this.randomGameBtn.addEventListener('click', () => {
      sound.launch();
      const randIdx = Math.floor(Math.random() * this.games.length);
      this.launchGame(this.games[randIdx]);
    });

    // Sound Toggle
    this.soundToggleBtn.addEventListener('click', () => {
      const isMuted = sound.toggleMute();
      this.updateSoundIcons();
      this.showToast(isMuted ? 'Audio Muted' : 'Audio Enabled');
    });

    // Favorites Filter
    this.favoritesFilterBtn.addEventListener('click', () => {
      sound.click();
      this.searchQuery = 'favorite';
      this.renderSearchResults();
      this.renderTrendingGrid();
      if (this.profilePopover) this.profilePopover.classList.remove('open');
      this.showToast('Showing Favorited Games');
    });

    // Hero Action Buttons
    this.heroPlayBtn.addEventListener('click', () => {
      sound.launch();
      const activeHero = this.heroGames[this.activeHeroIndex];
      this.launchGame(activeHero);
    });

    this.heroExploreBtn.addEventListener('click', () => {
      sound.click();
      this.v2ShowAll = true;
      this.renderVortex2Section();
      const targetSec = document.getElementById('vortex2Section') || document.getElementById('universesSection');
      if (targetSec && targetSec.scrollIntoView) targetSec.scrollIntoView({ behavior: 'smooth' });
    });

    // Level Select Modal Controls
    if (this.modalLevelSelectBtn) {
      this.modalLevelSelectBtn.addEventListener('click', () => {
        sound.click();
        this.openLevelSelect();
      });
    }

    if (this.closeLevelSelectBtn) {
      this.closeLevelSelectBtn.addEventListener('click', () => {
        sound.click();
        this.closeLevelSelect();
      });
    }

    // Modal Game Controls
    this.modalCloseBtn.addEventListener('click', () => this.closeGame());
    this.modalRestartBtn.addEventListener('click', () => {
      this.modalRestartBtn.blur();
      this.restartCurrentGame();
    });

    this.overlayPlayAgainBtn.addEventListener('click', () => {
      this.restartCurrentGame();
    });

    if (this.stageNextBtn) {
      this.stageNextBtn.addEventListener('click', () => {
        sound.click();
        if (this.stageCompleteOverlay) this.stageCompleteOverlay.classList.remove('show');
        this.selectLevel(Math.min(30, this.currentLevel + 1));
      });
    }

    if (this.stageReplayBtn) {
      this.stageReplayBtn.addEventListener('click', () => {
        sound.click();
        if (this.stageCompleteOverlay) this.stageCompleteOverlay.classList.remove('show');
        this.restartCurrentGame();
      });
    }

    if (this.previewStartBtn) {
      this.previewStartBtn.addEventListener('click', () => {
        sound.launch();
        this.hideStagePreview();
        window.focus();
        if (this.gameCanvas) this.gameCanvas.focus();
      });
    }

    if (this.previewSelectStageBtn) {
      this.previewSelectStageBtn.addEventListener('click', () => {
        sound.click();
        this.hideStagePreview();
        this.openLevelSelect();
      });
    }

    // Bind Mobile Touch Controls
    const bindTouchControl = (btn, prop) => {
      if (!btn) return;
      const onStart = (e) => {
        e.preventDefault();
        btn.classList.add('active');
        if (this.gameInstance && this.gameInstance.touchControls) {
          this.gameInstance.touchControls[prop] = true;
        }
      };
      const onEnd = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
        if (this.gameInstance && this.gameInstance.touchControls) {
          this.gameInstance.touchControls[prop] = false;
        }
      };
      btn.addEventListener('touchstart', onStart, { passive: false });
      btn.addEventListener('touchend', onEnd, { passive: false });
      btn.addEventListener('touchcancel', onEnd, { passive: false });
      btn.addEventListener('mousedown', onStart);
      btn.addEventListener('mouseup', onEnd);
      btn.addEventListener('mouseleave', onEnd);
    };

    bindTouchControl(this.touchBtnLeft, 'steerLeft');
    bindTouchControl(this.touchBtnRight, 'steerRight');
    bindTouchControl(this.touchBtnGas, 'gas');
    bindTouchControl(this.touchBtnBrake, 'brake');
    bindTouchControl(this.touchBtnDrift, 'drift');

    this.modalTheaterBtn.addEventListener('click', () => {
      sound.click();
      this.isTheater = !this.isTheater;
      this.modal.classList.toggle('theater', this.isTheater);
    });

    this.modalFullscreenBtn.addEventListener('click', () => {
      sound.click();
      if (!document.fullscreenElement) {
        this.stageContainer.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });

    this.modalFavBtn.addEventListener('click', () => {
      if (!this.activeGame) return;
      this.toggleFavorite(this.activeGame.id);
      this.updateModalFavBtn();
    });

    // Global Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.stagePreviewOverlay && this.stagePreviewOverlay.classList.contains('show')) {
        if (['KeyW', 'ArrowUp', 'Space', 'Enter'].includes(e.code)) {
          this.hideStagePreview();
          if (e.code === 'Enter') {
            e.preventDefault();
            return;
          }
        }
      }

      if (this.stageCompleteOverlay && this.stageCompleteOverlay.classList.contains('show')) {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.stageCompleteOverlay.classList.remove('show');
          this.selectLevel(Math.min(30, this.currentLevel + 1));
          return;
        }
      }

      if (this.gameOverOverlay && this.gameOverOverlay.classList.contains('show')) {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.restartCurrentGame();
          return;
        }
      }

      if (e.key === '/' && document.activeElement !== this.searchInput) {
        e.preventDefault();
        this.searchInput.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this.searchInput) this.searchInput.focus();
      } else if (e.code === 'KeyR' || e.key === 'r' || e.key === 'R') {
        if (this.modal.classList.contains('open') && document.activeElement !== this.searchInput) {
          e.preventDefault();
          this.restartCurrentGame();
        }
      } else if (e.key === 'Escape') {
        if (this.levelSelectOverlay && this.levelSelectOverlay.classList.contains('show')) {
          this.closeLevelSelect();
        } else if (this.stageCompleteOverlay && this.stageCompleteOverlay.classList.contains('show')) {
          this.stageCompleteOverlay.classList.remove('show');
        } else if (this.gameOverOverlay && this.gameOverOverlay.classList.contains('show')) {
          this.gameOverOverlay.classList.remove('show');
        } else if (this.gameInstance && typeof this.gameInstance.togglePause === 'function') {
          this.gameInstance.togglePause();
        } else if (this.modal.classList.contains('open')) {
          this.closeGame();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        if (document.activeElement !== this.searchInput) {
          const isMuted = sound.toggleMute();
          this.updateSoundIcons();
          this.showToast(isMuted ? 'Audio Muted' : 'Audio Enabled');
        }
      } else if (e.key === 'f' || e.key === 'F') {
        if (this.modal.classList.contains('open') && document.activeElement !== this.searchInput) {
          if (!document.fullscreenElement) {
            this.stageContainer.requestFullscreen().catch(() => {});
          } else {
            document.exitFullscreen().catch(() => {});
          }
        }
      }
    });
  }

  // Render Hero Spotlight Carousel
  renderHeroSpotlight() {
    const activeHero = this.heroGames[this.activeHeroIndex];
    if (!activeHero) return;

    this.heroTitle.textContent = activeHero.title.toUpperCase();
    this.heroDesc.textContent = activeHero.desc;

    // Mini thumbnails
    this.heroCarouselNav.innerHTML = '';
    this.heroGames.forEach((g, idx) => {
      const btn = document.createElement('button');
      btn.className = `hero-thumb-btn ${idx === this.activeHeroIndex ? 'active' : ''}`;
      btn.title = g.title;

      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = 64;
      thumbCanvas.height = 44;
      const tctx = thumbCanvas.getContext('2d');
      ArtworkEngine.drawGameCover(tctx, 64, 44, g.id);
      btn.appendChild(thumbCanvas);

      btn.addEventListener('click', () => {
        sound.click();
        this.activeHeroIndex = idx;
        this.renderHeroSpotlight();
      });

      this.heroCarouselNav.appendChild(btn);
    });
  }

  // Section C: Trending Grid
  renderTrendingGrid() {
    let filtered = this.games;
    if (this.searchQuery) {
      if (this.searchQuery === 'favorite') {
        filtered = this.games.filter(g => this.favorites.includes(g.id));
      } else {
        filtered = this.games.filter(g =>
          g.title.toLowerCase().includes(this.searchQuery) ||
          g.category.toLowerCase().includes(this.searchQuery) ||
          g.desc.toLowerCase().includes(this.searchQuery)
        );
      }
    } else {
      const showcaseOrder = ['neon-drift', 'kingdom-of-emberfall', 'zombie-survival', 'prism-blocks', 'football-stars', 'sky-jump'];
      const curated = showcaseOrder.map(id => this.games.find(g => g.id === id)).filter(Boolean);
      filtered = curated.length === 6 ? curated : this.games.slice(0, 6);
    }

    this.trendingGrid.innerHTML = '';
    if (filtered.length === 0) {
      this.trendingGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem 1rem; color: var(--va-text-muted);">
          <h3>No Trending Match</h3>
          <p>See full search results above or clear filter.</p>
        </div>
      `;
      return;
    }

    filtered.slice(0, 6).forEach((game, idx) => {
      const isFav = this.favorites.includes(game.id);
      const card = document.createElement('div');
      card.className = `game-card-editorial ${game.gridSpan || ''}`;

      const shortCat = {
        racing: 'Racing', adventure: 'Adventure', action: 'Adventure',
        puzzle: 'Puzzle', sports: 'Sports', survival: 'Survival', shooting: 'Survival',
        platformer: 'Platformer', simulation: 'Simulation',
        strategy: 'Strategy', multiplayer: 'Multiplayer', arcade: 'Arcade'
      }[(game.category || '').toLowerCase()] || game.categoryLabel || game.category;
      const displayTitle = game.title.includes(':') ? game.title.split(':')[0].trim() : game.title;
      const ratings = ['4.9', '4.8', '4.7', '4.8', '4.7', '4.6'];
      const rating = game.rating || ratings[idx % ratings.length];

      card.innerHTML = `
        <div class="card-canvas-wrap">
          <canvas class="card-canvas-editorial" width="480" height="300"></canvas>
          <span class="card-play-pill" aria-hidden="true">▶ Play</span>
          <button class="card-fav-action ${isFav ? 'active' : ''}" title="Favorite">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="${isFav ? '#E95F4F' : 'none'}" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
        </div>

        <div class="card-body-editorial">
          <h3 class="card-title-editorial" title="${game.title}">${displayTitle}</h3>
          <div class="card-meta-row">
            <span class="card-genre-pill">${shortCat}</span>
            <span class="card-rating" aria-label="Rating ${rating} out of 5">★ ${rating}</span>
          </div>
        </div>
      `;

      // Render custom canvas artwork (preferring studio 3D renders for featured cards)
      const canvasEl = card.querySelector('.card-canvas-editorial');
      if (canvasEl && getFeaturedArtworkUrl(game)) {
        const ctx = canvasEl.getContext('2d');
        if (ctx) drawV2Cover(ctx, canvasEl.width, canvasEl.height, game);
      } else if (canvasEl && game.drawArtwork) {
        const ctx = canvasEl.getContext('2d');
        if (ctx) game.drawArtwork(ctx, canvasEl.width, canvasEl.height);
      } else if (canvasEl) {
        const ctx = canvasEl.getContext('2d');
        if (ctx) drawV2Cover(ctx, canvasEl.width, canvasEl.height, game);
      }

      // Hover & click
      card.addEventListener('pointerenter', () => sound.hover());
      card.addEventListener('click', (e) => {
        if (e.target.closest('.card-fav-action')) return;
        sound.launch();
        this.launchGame(game);
      });

      // Favorite toggle
      const favBtn = card.querySelector('.card-fav-action');
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleFavorite(game.id);
      });

      this.trendingGrid.appendChild(card);
    });
  }

  renderDailyGamePick() {
    if (!this.dailyPickCanvas) return;
    const ctx = this.dailyPickCanvas.getContext('2d');
    if (ctx) drawDailySkyIslandsCover(ctx, this.dailyPickCanvas.width, this.dailyPickCanvas.height);
  }

  renderGenreTiles() {
    if (!this.genreTilesGrid) return;
    const GENRE_TILES = [
      { label: 'Racing',        v2Genre: 'Racing & Driving',         img: './assets/ui/genre-racing.jpg',      accent: '#E95F4F' },
      { label: 'Adventure',     v2Genre: 'Action & Adventure',       img: './assets/ui/genre-adventure.jpg',   accent: '#32C46A' },
      { label: 'Puzzle',        v2Genre: 'Puzzle & Brain',           img: './assets/ui/genre-puzzle.jpg',      accent: '#B344EB' },
      { label: 'Platformer',    v2Genre: 'Platformer & Runner',      img: './assets/ui/genre-platformer.jpg',  accent: '#FF8A2B' },
      { label: 'Sports',        v2Genre: 'Sports & Competition',     img: './assets/ui/genre-sports.jpg',      accent: '#2CB6FA' },
      { label: 'Strategy',      v2Genre: 'Strategy & Tower Defense', img: './assets/ui/genre-strategy.jpg',    accent: '#5269E8' },
      { label: 'Simulation',    v2Genre: 'Simulation & Management',  img: './assets/ui/genre-simulation.jpg',  accent: '#1AD1A0' },
      { label: 'Arcade/Casual', v2Genre: 'Casual & Arcade',          img: './assets/ui/genre-arcade.jpg',      accent: '#F24B8C' },
      { label: 'Survival',      v2Genre: 'Shooting & Survival',      img: './assets/ui/genre-survival.jpg',    accent: '#FF9B24' },
      { label: 'Multiplayer',   v2Genre: 'Multiplayer & Party',      img: './assets/ui/genre-multiplayer.jpg', accent: '#9E47E8' }
    ];

    this.genreTilesGrid.innerHTML = GENRE_TILES.map((t) => {
      const isActive = this.v2ActiveGenre === t.v2Genre;
      return `
        <button class="genre-tile-card ${isActive ? 'active' : ''}" data-tile-genre="${t.v2Genre}" style="--tile-accent:${t.accent};">
          <img class="genre-tile-bg" src="${t.img}" alt="${t.label}" loading="lazy">
          <span class="genre-tile-scrim" aria-hidden="true"></span>
          <span class="genre-tile-label">${t.label}</span>
        </button>
      `;
    }).join('');

    this.genreTilesGrid.querySelectorAll('.genre-tile-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.click();
        this.v2ActiveGenre = btn.dataset.tileGenre;
        this.renderGenreTiles();
        this.renderVortex2Section();
        document.getElementById('vortex2Section')?.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  createV2CardElement(g, isNew = false) {
    const card = document.createElement('article');
    card.className = 'compact-game-card';
    if (!card.dataset) card.dataset = {};
    card.dataset.v2Id = g.id;
    const genreShort = (g.genre || '').split('&')[0].trim();
    const isMult = g.id.startsWith('MUL-');
    card.innerHTML = `
      <div class="card-canvas-wrap">
        <canvas class="compact-card-canvas" width="448" height="280"></canvas>
        <span class="card-play-pill" aria-hidden="true">▶ Play</span>
        ${isNew ? `<span class="card-new-badge">NEW</span>` : ''}
        <span class="card-format-badge">${g.format || '2D'}</span>
      </div>
      <div class="card-body-editorial">
        <h3 class="card-title-editorial" title="${g.title}">${g.title}</h3>
        <span class="card-genre-pill">${isMult ? 'Local 2P / AI' : genreShort}</span>
      </div>
    `;
    const cv = card.querySelector('.compact-card-canvas');
    if (cv) {
      cv._v2Game = g;
      if (this.lazyArtObserver) {
        this.lazyArtObserver.observe(cv);
      } else {
        const ctx = cv.getContext('2d');
        if (ctx) drawV2Cover(ctx, cv.width, cv.height, g);
      }
    }
    card.addEventListener('pointerenter', () => sound.hover());
    card.addEventListener('click', () => {
      sound.launch();
      this.launchV2Game(g.id);
    });
    return card;
  }

  ensureLazyObserver() {
    if (this.lazyArtObserver || typeof IntersectionObserver === 'undefined') return;
    this.lazyArtObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const cv = entry.target;
        if (cv._v2Game && !cv._painted) {
          cv._painted = true;
          const ctx = cv.getContext('2d');
          if (ctx) drawV2Cover(ctx, cv.width, cv.height, cv._v2Game);
          this.lazyArtObserver.unobserve(cv);
        }
      });
    }, { rootMargin: '120px' });
  }

  renderNewGamesSection() {
    if (!this.newGamesGrid) return;
    this.ensureLazyObserver();
    const newestIds = ['CAS-001', 'STR-001', 'SIM-001', 'MUL-001', 'PLA-011', 'CAS-016', 'MUL-008'];
    const allV2 = getV2Games();
    const picks = newestIds.map(id => allV2.find(g => g.id === id)).filter(Boolean);
    this.newGamesGrid.innerHTML = '';
    picks.forEach((g) => this.newGamesGrid.appendChild(this.createV2CardElement(g, true)));
  }

  renderSearchResults() {
    if (!this.searchResultsSection || !this.searchResultsGrid) return;
    const q = (this.searchQuery || '').trim().toLowerCase();
    if (!q) {
      this.searchResultsSection.classList.add('hidden');
      return;
    }
    this.searchResultsSection.classList.remove('hidden');
    this.ensureLazyObserver();

    const allV2 = getV2Games();
    let matchedV2 = [];
    if (q === 'favorite') {
      matchedV2 = allV2.filter(g => this.favorites.includes(g.id));
    } else {
      matchedV2 = allV2.filter(g =>
        g.title.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q) ||
        (g.description && g.description.toLowerCase().includes(q))
      );
    }

    if (this.searchResultsHeading) {
      this.searchResultsHeading.textContent = q === 'favorite'
        ? `Favorite Games (${matchedV2.length})`
        : `Search Results for "${q}" (${matchedV2.length})`;
    }

    this.searchResultsGrid.innerHTML = '';
    if (matchedV2.length === 0) {
      this.searchResultsGrid.innerHTML = `<p style="color:var(--va-text-muted);padding:12px 0;">No games matched "${q}". Try searching Racing, Pinball, Chess, or Puzzle.</p>`;
      return;
    }
    matchedV2.slice(0, 30).forEach((g) => this.searchResultsGrid.appendChild(this.createV2CardElement(g, false)));
  }

  // Section D: Explore 10 Genres / 500-Game Registry
  renderUniverseTabs() {
    if (!this.universeTabs) return;
    this.universeTabs.innerHTML = '';
    const stats = this.registry.getGenreStats();

    stats.forEach((g) => {
      const btn = document.createElement('button');
      btn.className = `universe-tab-btn ${g.id === this.activeGenreId ? 'active' : ''}`;
      btn.innerHTML = `
        <span>${g.label}</span>
        <span class="universe-tab-badge">${g.playableCount}/${g.totalCount}</span>
      `;

      btn.addEventListener('click', () => {
        sound.click();
        this.activeGenreId = g.id;
        this.renderUniverseTabs();
        this.renderActiveUniverse();
        if (typeof window !== 'undefined' && window.location) {
          window.location.hash = `#genre/${g.id}`;
        }
      });

      this.universeTabs.appendChild(btn);
    });
  }

  renderActiveUniverse() {
    if (!this.universePanel) return;
    const genre = this.genres.find(g => g.id === this.activeGenreId) || this.genres[0];
    if (!genre) return;

    const genreGames = this.registry.searchAndFilter({
      genre: genre.id,
      query: this.registryFilters.query,
      status: this.registryFilters.status,
      difficulty: this.registryFilters.difficulty,
      sort: this.registryFilters.sort
    });

    this.universePanel.innerHTML = `
      <div class="universe-panel-header">
        <div class="universe-panel-info">
          <span style="font-family: var(--font-mono); font-size: 0.72rem; color: var(--accent-gold);">${genre.eyebrow || genre.id.toUpperCase()} • SHOWING ${genreGames.length} OF 50 TITLES</span>
          <h3>${genre.label}</h3>
          <p>Default Engine Target: ${genre.defaultEngine} • 50 Original Concepts with Distinct Mechanics &amp; Progression</p>
        </div>
      </div>

      <div class="universe-games-shelf">
        ${genreGames.length === 0 ? `
          <div class="universe-concept-item" style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
            <p class="concept-item-desc">No titles match the current filters in ${genre.label}.</p>
          </div>
        ` : genreGames.map(g => {
          const isLaunchable = this.registry.isLaunchable(g);
          const statusClass = `status-${(g.status || 'PLANNED').toLowerCase().replace('_', '-')}`;
          const launchId = g.legacyId || g.id;
          const catNum = String(g.catalogNumber || 0).padStart(3, '0');
          return `
            <div class="universe-concept-item">
              <div class="concept-item-top">
                <span class="concept-item-title">#${catNum} ${g.title}</span>
                <span class="concept-item-tag ${statusClass}">${g.status}</span>
              </div>
              <p class="concept-item-desc">${g.shortDescription}</p>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-top:auto; font-family:var(--font-mono); font-size:0.72rem; color:var(--text-muted);">
                <span>${g.difficulty} • ${g.engine}</span>
                ${isLaunchable
                  ? `<button class="concept-item-btn" data-action="launch" data-game-id="${launchId}">▶ PLAY NOW</button>`
                  : `<button class="concept-item-btn brief-btn" data-action="brief" data-game-id="${g.id}">📄 VIEW BRIEF</button>`
                }
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    // Hook up launch & brief buttons
    this.universePanel.querySelectorAll('.concept-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset ? btn.dataset.action : 'launch';
        const gameId = btn.dataset ? btn.dataset.gameId : '';
        if (action === 'launch') {
          const targetGame = this.games.find(g => g.id === gameId);
          if (targetGame) {
            sound.launch();
            this.launchGame(targetGame);
          }
        } else {
          const regGame = this.registry.getGameById(gameId);
          if (regGame) {
            sound.click();
            this.openBriefModal(regGame);
          }
        }
      });
    });
  }

  openBriefModal(game) {
    if (!this.briefModalOverlay || !game) return;
    const catNum = String(game.catalogNumber || 0).padStart(3, '0');
    if (this.briefStatusBadge) {
      this.briefStatusBadge.textContent = game.status || 'PLANNED';
      this.briefStatusBadge.className = `brief-status-pill status-${(game.status || 'PLANNED').toLowerCase().replace('_', '-')}`;
    }
    if (this.briefGameTitle) this.briefGameTitle.textContent = `#${catNum} — ${game.title}`;
    if (this.briefGameMeta) {
      const stages = game.mapSpec ? game.mapSpec.stages : 30;
      this.briefGameMeta.textContent = `${game.genreLabel || game.genre} • ${game.engine} • ${game.difficulty} • ${stages} Stages`;
    }
    if (this.briefGameDesc) this.briefGameDesc.textContent = game.fullDescription || game.shortDescription;
    if (this.briefCharSpec) this.briefCharSpec.textContent = (game.characterSpec && game.characterSpec.style) || 'Original stylized character/vehicle spec';
    if (this.briefEnvSpec) {
      this.briefEnvSpec.textContent = game.environmentSpec
        ? `${game.environmentSpec.biome} (${game.environmentSpec.lighting})`
        : 'Distinct multi-biome stage architecture';
    }
    if (this.briefControlsSpec) this.briefControlsSpec.textContent = game.controls || 'WASD / Arrows + Space / Mouse';
    if (this.briefTestStatus) {
      this.briefTestStatus.textContent = this.registry.isLaunchable(game)
        ? `Verified playable (${game.testStatus || 'PASSING'})`
        : 'Not implemented yet (Phase 2+ Roadmap)';
    }
    this.briefModalOverlay.classList.add('open');
  }

  closeBriefModal() {
    if (this.briefModalOverlay) {
      this.briefModalOverlay.classList.remove('open');
    }
  }

  renderVortex2Section(newestFirst = false) {
    if (!this.vortex2Grid) return;
    this.ensureLazyObserver();
    const allV2 = getV2Games();
    const genres = ['ALL', ...new Set(allV2.map(g => g.genre))];

    if (this.v2GenreBar) {
      this.v2GenreBar.innerHTML = genres.map(g => {
        const active = this.v2ActiveGenre === g;
        return `<button class="v2-genre-pill ${active ? 'active' : ''}" data-v2-genre="${g}">${g}</button>`;
      }).join('');
      this.v2GenreBar.querySelectorAll('.v2-genre-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          sound.click();
          this.v2ActiveGenre = btn.dataset.v2Genre;
          this.renderGenreTiles();
          this.renderVortex2Section();
        });
      });
    }

    let list = this.v2ActiveGenre === 'ALL' ? allV2 : allV2.filter(g => g.genre === this.v2ActiveGenre);
    if (this.v2FormatFilterValue && this.v2FormatFilterValue !== 'ALL') {
      list = list.filter(g => (g.format || '2D') === this.v2FormatFilterValue);
    }
    if (newestFirst) list = [...list].reverse();
    else list = [...list].sort((a, b) => Number(isV2Implemented(b.id)) - Number(isV2Implemented(a.id)));

    const visible = this.v2ShowAll || this.v2ActiveGenre !== 'ALL' ? list : list.slice(0, 18);

    if (this.v2LibrarySummary) {
      this.v2LibrarySummary.textContent = `Showing ${visible.length} of ${list.length} verified browser games`;
    }
    if (this.v2ShowAllBtn) {
      this.v2ShowAllBtn.textContent = this.v2ShowAll ? 'Compact View (18)' : `Show All ${allV2.length} Games`;
    }

    this.vortex2Grid.innerHTML = '';
    visible.forEach((g, idx) => {
      const card = this.createV2CardElement(g, idx < 6 && newestFirst);
      this.vortex2Grid.appendChild(card);
    });
  }

  async launchV2Game(gameId) {
    const entry = getV2GameById(gameId);
    if (!entry) return;
    if (!isV2Implemented(gameId)) {
      this.showToast(`${gameId} (${entry.title}) is scheduled in an upcoming batch.`);
      return;
    }
    try {
      const EngineClass = await loadV2EngineClass(gameId);
      const genreSlug = (entry.genre || 'racing').toLowerCase().split('&')[0].trim();
      this.launchGame({
        id: entry.id,
        title: entry.title,
        category: genreSlug,
        engine: EngineClass,
        shortDescription: entry.description
      });
    } catch (err) {
      console.error('Failed to load V2 game:', err);
      this.showToast(`Failed to load ${entry.title}: ${err.message}`);
    }
  }

  handleRouteHash() {
    if (typeof window === 'undefined' || !window.location || !window.location.hash) return;
    const hash = window.location.hash;
    if (hash.startsWith('#v2/')) {
      const id = hash.slice('#v2/'.length).trim();
      this.launchV2Game(id);
      return;
    }
    if (hash.startsWith('#genre/')) {
      const genreId = hash.slice('#genre/'.length).trim();
      const matched = this.genres.find(g => g.id === genreId);
      if (matched && this.activeGenreId !== matched.id) {
        this.activeGenreId = matched.id;
        this.renderUniverseTabs();
        this.renderActiveUniverse();
      }
    } else if (hash.startsWith('#game/')) {
      const id = hash.slice('#game/'.length).trim();
      const regGame = this.registry.getGameById(id);
      if (!regGame) return;
      if (this.registry.isLaunchable(regGame)) {
        const playable = this.games.find(g => g.id === (regGame.legacyId || regGame.id));
        if (playable) this.launchGame(playable);
      } else {
        this.openBriefModal(regGame);
      }
    }
  }

  // Section E: Editor's Picks
  renderEditorsPicks() {
    const picks = [
      {
        gameId: 'neon-drift',
        quote: "“The apex drift mechanics and procedural smoke dynamics deliver console-quality responsiveness right in a lightweight canvas.”",
        author: "Chief Gameplay Critic, Vortex Editorial"
      },
      {
        gameId: 'football-stars',
        quote: "“Authentic 3D aerodynamic swerve and intelligent goalkeeper diving algorithms redefine web sports simulations.”",
        author: "Sports Engineering Lead, Vortex Labs"
      },
      {
        gameId: 'chess-online',
        quote: "“Handcrafted maple and walnut Staunton pieces paired with a responsive tactical AI make this the pinnacle of web board gaming.”",
        author: "Strategy Grandmaster, Vortex Board Association"
      }
    ];

    this.editorsPicksGrid.innerHTML = '';
    picks.forEach(p => {
      const g = this.games.find(game => game.id === p.gameId);
      if (!g) return;

      const card = document.createElement('div');
      card.className = 'pick-card-editorial';
      card.innerHTML = `
        <div class="pick-card-media">
          <canvas width="500" height="280"></canvas>
        </div>
        <div class="pick-card-quote-box">
          <span class="pick-editorial-badge">★ MASTERWORK SELECTION</span>
          <p class="pick-quote-text">${p.quote}</p>
          <div class="pick-author-row">
            <span>${p.author}</span>
            <button class="btn-pill" style="padding: 0.35rem 0.8rem; font-size: 0.78rem;">PLAY NOW</button>
          </div>
        </div>
      `;

      const canvas = card.querySelector('canvas');
      if (canvas && g.drawArtwork) {
        g.drawArtwork(canvas.getContext('2d'), 500, 280);
      }

      card.addEventListener('click', () => {
        sound.launch();
        this.launchGame(g);
      });

      this.editorsPicksGrid.appendChild(card);
    });
  }

  // Section G: Multiplayer Arena
  renderMultiplayerArena() {
    const mpGames = this.games.filter(g => g.category === 'multiplayer');
    this.multiplayerGrid.innerHTML = '';

    mpGames.forEach(g => {
      const card = document.createElement('div');
      card.className = 'multiplayer-card';
      card.innerHTML = `
        <div class="multiplayer-card-media" style="position:relative; width:100%; height:180px; overflow:hidden; border-radius:12px 12px 0 0; background:#090d16;">
          <canvas class="mp-canvas" width="500" height="240" style="width:100%; height:100%; object-fit:cover;"></canvas>
          <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(7,9,14,0.1) 0%, rgba(13,17,26,0.85) 100%);"></div>
          <span class="match-status-live" style="position:absolute; top:12px; right:12px; z-index:2;">
            <span class="pulse-dot-green"></span>
            LIVE ARENA
          </span>
        </div>
        <div style="padding: 1.4rem; display:flex; flex-direction:column; gap:0.6rem; flex:1;">
          <h4 style="font-family:var(--font-display); font-size:1.35rem; font-weight:800; color:#fff;">${g.title}</h4>
          <p style="font-size:0.92rem; color:#cbd5e1; line-height:1.5;">${g.desc}</p>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto; padding-top:0.8rem; border-top:1px solid rgba(255,255,255,0.08);">
            <span style="font-family:var(--font-mono); font-size:0.82rem; font-weight:700; color:var(--accent-ice);">1V1 PASS & PLAY / AI</span>
            <button class="btn-pill" style="border-color:var(--accent-ice); color:#fff; font-size:0.85rem; padding: 0.45rem 1rem;">ENTER LOBBY</button>
          </div>
        </div>
      `;

      const mpCanvas = card.querySelector('.mp-canvas');
      if (mpCanvas && g.drawArtwork) {
        g.drawArtwork(mpCanvas.getContext('2d'), 500, 240);
      }

      card.addEventListener('click', () => {
        sound.launch();
        this.launchGame(g);
      });

      this.multiplayerGrid.appendChild(card);
    });
  }

  // Section H: Telemetry & Progress
  updatePlayerTelemetry() {
    let totalStars = 0;
    let stagesUnlocked = 0;

    this.games.forEach(g => {
      const sys = new LevelSystem(g.id, 30);
      const unlocked = sys.unlockedLevels.highestUnlocked || 1;
      stagesUnlocked += unlocked;
      Object.values(sys.unlockedLevels.stars || {}).forEach(s => {
        totalStars += s;
      });
    });

    if (this.headerTotalStars) this.headerTotalStars.textContent = `★ ${totalStars} STARS`;
    if (this.journeyTotalStars) this.journeyTotalStars.textContent = totalStars;
    if (this.journeyStagesUnlocked) this.journeyStagesUnlocked.textContent = stagesUnlocked;
    if (this.journeyGamesMastered) this.journeyGamesMastered.textContent = Math.floor(stagesUnlocked / 15);
    if (this.journeyPlayableCount && this.registry) {
      const summary = this.registry.getStatusSummary();
      this.journeyPlayableCount.textContent = `${summary.PUBLISHED + summary.PLAYABLE} / ${summary.TOTAL || 500}`;
    }
  }

  // Launch Game Lifecycle
  launchGame(game) {
    this.activeGame = game;
    this.modalTitle.textContent = game.title.toUpperCase();
    this.modalCategoryTag.textContent = game.category.toUpperCase();

    const high = this.highScores[game.id] || 0;
    this.modalHighScore.textContent = high;
    this.modalLiveScore.textContent = '0';

    this.levelSystem = new LevelSystem(game.id, 30);
    this.levelProfiles = LevelSystem.generateLevelProfiles(game.category);
    this.currentLevel = this.levelSystem.unlockedLevels.highestUnlocked || 1;
    if (this.modalLevelNum) this.modalLevelNum.textContent = this.currentLevel;

    this.updateModalFavBtn();

    if (this.gameOverOverlay) this.gameOverOverlay.classList.remove('show');
    if (this.levelSelectOverlay) this.levelSelectOverlay.classList.remove('show');

    if (this.gameRuntime) {
      this.gameRuntime.dispose();
      this.gameRuntime = null;
      this.gameInstance = null;
    } else if (this.gameInstance) {
      this.gameInstance.destroy();
      this.gameInstance = null;
    }

    if (this.gameIframe) {
      this.gameIframe.classList.add('hidden');
      this.gameIframe.src = 'about:blank';
    }
    if (this.gameCanvas) {
      const freshCanvas = this.gameCanvas.cloneNode(false);
      this.gameCanvas.replaceWith(freshCanvas);
      this.gameCanvas = freshCanvas;
      this.gameCanvas.classList.remove('hidden');
    }

    // Instantiate game engine via shared GameRuntime
    const regEntry = this.registry ? this.registry.getGameById(game.id) : null;
    this.gameRuntime = new GameRuntime(regEntry || game, game.engine, assetManager);
    const profile = this.levelProfiles[this.currentLevel - 1];

    // Initialize & start
    this.gameRuntime.initialize(
      this.gameCanvas,
      sound,
      {
        onScore: (score) => {
          this.modalLiveScore.textContent = score;
          if (score > (this.highScores[game.id] || 0)) {
            this.saveHighScore(game.id, score);
            this.modalHighScore.textContent = score;
          }
        },
        onGameOver: (finalScore) => {
          const isNewBest = this.saveHighScore(game.id, finalScore);
          if (isNewBest) {
            this.showToast(`🔥 New Record Best: ${finalScore}!`);
            this.modalHighScore.textContent = finalScore;
            if (this.gameOverBadge) this.gameOverBadge.textContent = '🔥 NEW RECORD RECORD!';
          } else {
            if (this.gameOverBadge) this.gameOverBadge.textContent = 'SESSION COMPLETED';
          }

          // Progression star calculation
          const target = profile ? profile.targetScore : 500;
          let stars = 1;
          if (finalScore >= target * 1.5) stars = 3;
          else if (finalScore >= target) stars = 2;

          this.levelSystem.saveProgress(this.currentLevel, stars);
          this.updatePlayerTelemetry();

          if (this.overlayFinalScore) this.overlayFinalScore.textContent = finalScore;
          if (this.overlayBestScore) this.overlayBestScore.textContent = this.highScores[game.id] || finalScore;
          if (this.gameOverOverlay) this.gameOverOverlay.classList.add('show');
        },
        onStageComplete: (score, stars, level) => {
          const isNewBest = this.saveHighScore(game.id, score);
          this.saveHighScore(`${game.id}_stage_${level}`, score);
          if (isNewBest) {
            this.showToast(`🏆 Stage ${level} Crushed! New Best: ${score}`);
            this.modalHighScore.textContent = score;
          } else {
            this.showToast(`🏁 Stage ${level} Complete!`);
          }

          this.levelSystem.saveProgress(level, stars);
          this.updatePlayerTelemetry();

          if (this.stageCompleteTitle) this.stageCompleteTitle.textContent = `STAGE ${level} CLEARED!`;
          if (this.stageCompleteStars) this.stageCompleteStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
          if (this.stageCompleteFinalScore) this.stageCompleteFinalScore.textContent = score;
          if (this.stageCompleteBestScore) this.stageCompleteBestScore.textContent = this.highScores[`${game.id}_stage_${level}`] || this.highScores[game.id] || score;
          if (this.stageCompleteOverlay) this.stageCompleteOverlay.classList.add('show');
        }
      }
    );

    this.gameInstance = this.gameRuntime.instance;
    this.modalControlsGuide.textContent = this.gameInstance.getControls();

    this.modal.classList.add('open');
    this.gameRuntime.start(this.currentLevel, profile, this.quality);
    if (game.id === 'neon-drift') {
      this.showStagePreview(this.currentLevel);
    } else {
      this.hideStagePreview();
    }
    window.focus();
    if (this.gameCanvas) this.gameCanvas.focus();
  }

  // Populates & displays the pre-race Stage Preview Briefing
  showStagePreview(levelNum) {
    if (!this.stagePreviewOverlay) return;
    const cfg = getStageConfig(levelNum);
    const world = getWorldConfig(cfg.worldId);
    const stars = this.levelSystem ? this.levelSystem.getStars(levelNum) : 0;
    const stageBest = this.highScores[`neon-drift_stage_${levelNum}`] || 0;

    if (this.previewWorldName) this.previewWorldName.textContent = world.name.toUpperCase();
    if (this.previewDifficultyBadge) {
      this.previewDifficultyBadge.textContent = cfg.difficulty;
      this.previewDifficultyBadge.className = `stage-diff diff-${cfg.difficulty.toLowerCase()}`;
    }
    if (this.previewStageTitle) this.previewStageTitle.textContent = `STAGE ${cfg.stage}: ${cfg.name.toUpperCase()}`;
    if (this.previewStageDesc) this.previewStageDesc.textContent = cfg.description || '';
    if (this.previewTrackLength) this.previewTrackLength.textContent = `${cfg.trackLength.toLocaleString()}M • ${cfg.roadWidth}M ROAD WIDTH`;
    if (this.previewBestScore) this.previewBestScore.textContent = `${stageBest} PTS`;
    if (this.previewCompletionStatus) {
      this.previewCompletionStatus.textContent = stars > 0 ? `COMPLETED • ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : 'NOT COMPLETED';
    }
    if (this.previewPrimaryObjective) {
      this.previewPrimaryObjective.textContent = cfg.objective ? cfg.objective.title : 'Reach Finish Line';
    }
    if (this.previewExpectedChallenges) {
      this.previewExpectedChallenges.textContent = cfg.expectedChallenges || cfg.description;
    }

    this.stagePreviewOverlay.classList.add('show');
  }

  hideStagePreview() {
    if (this.stagePreviewOverlay) {
      this.stagePreviewOverlay.classList.remove('show');
    }
  }

  // Level Selection Drawer with 6 Racing Worlds & Detailed Stage Telemetry
  openLevelSelect() {
    if (!this.activeGame || !this.levelSystem) return;

    const isNeonDrift = this.activeGame.id === 'neon-drift';
    this.levelGridContainer.innerHTML = '';

    if (isNeonDrift) {
      this.levelSelectGameTitle.textContent = 'NEON DRIFT: APEX CIRCUIT — 30 CURATED STAGES ACROSS 6 RACING WORLDS';

      // 1. World Navigation Tabs Bar (if DOM parent is available)
      if (this.levelGridContainer && this.levelGridContainer.parentElement && typeof document !== 'undefined' && document.getElementById) {
        let navContainer = document.getElementById('driftWorldTabsNav');
        if (!navContainer) {
          navContainer = document.createElement('div');
          navContainer.id = 'driftWorldTabsNav';
          navContainer.className = 'world-tabs-nav';
          this.levelGridContainer.parentElement.insertBefore(navContainer, this.levelGridContainer);
        }
        navContainer.innerHTML = '';

        // All Tab
        const allTab = document.createElement('button');
        allTab.className = 'world-tab-btn active';
        allTab.textContent = 'ALL STAGES (1–30)';
        if (!allTab.dataset) allTab.dataset = {};
        allTab.dataset.world = 'all';
        navContainer.appendChild(allTab);

        // 6 World Tabs
        RACING_WORLDS.forEach(w => {
          const wTab = document.createElement('button');
          wTab.className = 'world-tab-btn';
          wTab.textContent = `${w.name.toUpperCase()}`;
          if (!wTab.dataset) wTab.dataset = {};
          wTab.dataset.world = w.id;
          navContainer.appendChild(wTab);
        });

        // Filter click handler
        if (navContainer.querySelectorAll) {
          const tabBtns = navContainer.querySelectorAll('.world-tab-btn') || [];
          for (let b = 0; b < tabBtns.length; b++) {
            const btn = tabBtns[b];
            btn.addEventListener('click', () => {
              sound.click();
              for (let tb = 0; tb < tabBtns.length; tb++) tabBtns[tb].classList.remove('active');
              btn.classList.add('active');
              const selWorld = (btn.dataset && btn.dataset.world) || 'all';
              const cards = this.levelGridContainer.querySelectorAll ? this.levelGridContainer.querySelectorAll('.level-btn') : [];
              for (let c = 0; c < cards.length; c++) {
                const card = cards[c];
                const cardWorld = card.dataset ? card.dataset.world : 'all';
                if (selWorld === 'all' || cardWorld === selWorld) {
                  card.style.display = 'flex';
                } else {
                  card.style.display = 'none';
                }
              }
            });
          }
        }
      }

      // 2. Populate all 30 stage cards
      for (let i = 1; i <= 30; i++) {
        const stageCfg = getStageConfig(i);
        const unlocked = this.levelSystem.isUnlocked(i);
        const stars = this.levelSystem.getStars(i);
        const isActive = i === this.currentLevel;

        const btn = document.createElement('button');
        btn.className = `level-btn stage-card ${unlocked ? '' : 'locked'} ${isActive ? 'active' : ''}`;
        if (!btn.dataset) btn.dataset = {};
        btn.dataset.world = stageCfg ? stageCfg.worldId : 'tokyo';
        btn.dataset.stage = i;

        const diff = stageCfg ? stageCfg.difficulty : 'NORMAL';
        const objTitle = stageCfg && stageCfg.objective ? stageCfg.objective.title : 'Beat the Clock';
        const trackLen = stageCfg ? `${stageCfg.trackLength}M` : '1400M';
        const starsDisplay = stars > 0 ? '★'.repeat(stars) : '☆☆☆';

        btn.innerHTML = `
          <div class="stage-card-header">
            <span class="stage-num">${unlocked ? `STAGE ${i}` : '🔒'}</span>
            <span class="stage-diff diff-${diff.toLowerCase()}">${diff}</span>
          </div>
          <div class="stage-name">${stageCfg ? stageCfg.name : `Stage ${i}`}</div>
          <div class="stage-obj">${objTitle}</div>
          <div class="stage-card-footer">
            <span class="stage-stars ${stars > 0 ? 'has-stars' : ''}">${starsDisplay}</span>
            <span class="stage-len">${trackLen}</span>
          </div>
        `;

        if (unlocked) {
          btn.addEventListener('click', () => {
            sound.click();
            this.selectLevel(i);
          });
        }

        this.levelGridContainer.appendChild(btn);
      }
    } else {
      // Generic Level Grid for other arcade games
      const existingNav = document.getElementById('driftWorldTabsNav');
      if (existingNav) existingNav.remove();

      this.levelSelectGameTitle.textContent = `${this.activeGame.title.toUpperCase()} — 30 CAMPAIGN STAGES`;
      for (let i = 1; i <= 30; i++) {
        const unlocked = this.levelSystem.isUnlocked(i);
        const stars = this.levelSystem.getStars(i);
        const isActive = i === this.currentLevel;

        const btn = document.createElement('button');
        btn.className = `level-btn ${unlocked ? '' : 'locked'} ${isActive ? 'active' : ''}`;
        btn.innerHTML = `
          <span>${unlocked ? i : '🔒'}</span>
          ${unlocked && stars > 0 ? `<span class="level-stars">${'★'.repeat(stars)}</span>` : ''}
        `;

        if (unlocked) {
          btn.addEventListener('click', () => {
            sound.click();
            this.selectLevel(i);
          });
        }

        this.levelGridContainer.appendChild(btn);
      }
    }

    this.levelSelectOverlay.classList.add('show');
  }

  closeLevelSelect() {
    if (this.levelSelectOverlay) {
      this.levelSelectOverlay.classList.remove('show');
    }
  }

  selectLevel(levelNum) {
    this.currentLevel = levelNum;
    if (this.modalLevelNum) this.modalLevelNum.textContent = levelNum;
    this.closeLevelSelect();

    const profile = this.levelProfiles[levelNum - 1];
    if (this.gameInstance && this.gameInstance.setLevel) {
      this.gameInstance.setLevel(levelNum, profile);
    }
    this.restartCurrentGame();
    if (this.activeGame && this.activeGame.id === 'neon-drift') {
      this.showStagePreview(levelNum);
    }
    this.showToast(`Selected Stage ${levelNum}`);
  }

  restartCurrentGame() {
    sound.click();
    this.hideStagePreview();
    if (this.gameOverOverlay) {
      this.gameOverOverlay.classList.remove('show');
    }
    if (this.stageCompleteOverlay) {
      this.stageCompleteOverlay.classList.remove('show');
    }
    if (this.gameRuntime) {
      const profile = this.levelProfiles[this.currentLevel - 1];
      this.gameRuntime.restart(this.currentLevel, profile);
    } else if (this.gameInstance) {
      const profile = this.levelProfiles[this.currentLevel - 1];
      if (this.gameInstance.setLevel) {
        this.gameInstance.setLevel(this.currentLevel, profile);
      }
      this.gameInstance.restart();
    }
    window.focus();
    if (this.gameCanvas) this.gameCanvas.focus();
  }

  closeGame() {
    sound.click();
    this.hideStagePreview();
    this.modal.classList.remove('open');
    if (this.gameOverOverlay) this.gameOverOverlay.classList.remove('show');
    if (this.stageCompleteOverlay) this.stageCompleteOverlay.classList.remove('show');
    if (this.levelSelectOverlay) this.levelSelectOverlay.classList.remove('show');
    if (this.gameRuntime) {
      this.gameRuntime.dispose();
      this.gameRuntime = null;
      this.gameInstance = null;
    } else if (this.gameInstance) {
      this.gameInstance.destroy();
      this.gameInstance = null;
    }
    this.activeGame = null;
  }

  toggleFavorite(gameId) {
    const idx = this.favorites.indexOf(gameId);
    let favorited = false;
    if (idx >= 0) {
      this.favorites.splice(idx, 1);
      this.showToast('Removed from favorites');
    } else {
      this.favorites.push(gameId);
      sound.score();
      favorited = true;
      this.showToast('Saved to Favorites! ★');
    }
    this.saveFavorites();
    this.renderTrendingGrid();
    return favorited;
  }

  updateModalFavBtn() {
    if (!this.activeGame) return;
    const isFav = this.favorites.includes(this.activeGame.id);
    this.modalFavBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="${isFav ? '#ef4444' : 'none'}" stroke="${isFav ? '#ef4444' : 'currentColor'}" stroke-width="2">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
      </svg>
      ${isFav ? 'Liked' : 'Like'}
    `;
    this.modalFavBtn.style.color = isFav ? '#ef4444' : '';
  }

  applyQuality(qKey, notify = true) {
    if (!QUALITY_PROFILES[qKey]) qKey = 'ULTRA';
    this.quality = qKey;
    localStorage.setItem('vortex_quality', qKey);
    assetManager.setQuality(normalizeQualityKey(qKey));
    const prof = QUALITY_PROFILES[qKey];
    window.VORTEX_GFX = prof;

    if (this.headerQualityText) this.headerQualityText.textContent = prof.id;
    if (this.modalQualityText) this.modalQualityText.textContent = prof.id;

    if (this.gameInstance && this.gameInstance.setQuality) {
      this.gameInstance.setQuality(qKey);
    }

    if (notify) {
      this.showToast(`Visual Profile: ${prof.label}`);
    }
  }

  cycleQuality() {
    const keys = ['ULTRA', 'HIGH', 'MED', 'LOW'];
    const currIdx = keys.indexOf(this.quality);
    const nextIdx = (currIdx + 1) % keys.length;
    this.applyQuality(keys[nextIdx], true);
  }

  updateSoundIcons() {
    const isMuted = sound.isMuted();
    this.soundIconOn.style.display = isMuted ? 'none' : 'block';
    this.soundIconOff.style.display = isMuted ? 'block' : 'none';
  }

  showToast(msg) {
    this.toastMsg.textContent = msg;
    this.toast.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toast.classList.remove('show');
    }, 2400);
  }
}

// Bootstrap
document.addEventListener('DOMContentLoaded', () => {
  window.__vortexApp = new VortexPortal();
  window.__vortexSound = sound;
});
