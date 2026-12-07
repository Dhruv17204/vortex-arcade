import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TRACKER_PATH = path.join(ROOT, 'VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json');
const REPORT_DIR = path.join(ROOT, 'reports', 'factory');
fs.mkdirSync(REPORT_DIR, { recursive: true });

const VALID_STATUSES = [
  'Not started',
  'In progress',
  'Implemented',
  'Build verified',
  'Gameplay verified',
  'Mobile verified',
  'Performance verified',
  'Independently approved'
];

function defaultCategories(approved = false) {
  return {
    build: approved,
    launchClose: approved,
    coreGameplay: approved,
    controls: approved,
    objectivesLevels: approved,
    visualQuality: approved,
    noErrorsOrMissingAssets: approved,
    desktopAndMobile: approved,
    performance: approved,
    regression: approved,
    independentReview: approved
  };
}

function summarize(games) {
  const counts = {};
  for (const s of VALID_STATUSES) counts[s] = 0;
  for (const g of games) {
    const st = VALID_STATUSES.includes(g.factoryStatus) ? g.factoryStatus : 'Not started';
    counts[st]++;
  }
  return counts;
}

function renderDashboard(tracker) {
  const counts = summarize(tracker.games);
  tracker.factorySummary = {
    total: tracker.games.length,
    updatedAt: new Date().toISOString(),
    byStatus: counts
  };

  const mdLines = [
    '# Vortex Arcade 2.0 — Automated Game Development Factory Dashboard',
    '',
    `Updated: ${tracker.factorySummary.updatedAt}`,
    '',
    '## Pipeline Status Summary (200 Games)',
    '',
    '| Status | Count |',
    '| :--- | :---: |',
    ...VALID_STATUSES.map((s) => `| ${s} | ${counts[s]} |`),
    '',
    '## All 200 Games',
    '',
    '| ID | Title | Genre | Factory Status | Agent / Workflow | Time (s) | FPS (D / M) | Commit | Approval |',
    '| :--- | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |'
  ];

  for (const g of tracker.games) {
    const dFps = g.perfMetrics?.desktopAvgFps ?? g.browserChecks?.fps ?? '—';
    const mFps = g.perfMetrics?.mobileAvgFps ?? '—';
    mdLines.push(
      `| ${g.id} | ${g.title} | ${g.genre} | ${g.factoryStatus || 'Not started'} | ${g.assignedWorkflow || '—'} | ${g.timeTakenSec ?? '—'} | ${dFps} / ${mFps} | ${g.commitRef || '—'} | ${g.approvalStatus || 'Pending'} |`
    );
  }
  fs.writeFileSync(path.join(REPORT_DIR, 'DASHBOARD.md'), mdLines.join('\n') + '\n', 'utf8');

  const rowsHtml = tracker.games.map((g) => {
    const dFps = g.perfMetrics?.desktopAvgFps ?? g.browserChecks?.fps ?? '—';
    const mFps = g.perfMetrics?.mobileAvgFps ?? '—';
    const st = g.factoryStatus || 'Not started';
    const cls = st === 'Independently approved' ? 'ok' : (st === 'Not started' ? 'idle' : 'wip');
    return `<tr><td><b>${g.id}</b></td><td>${g.title}</td><td>${g.genre}</td><td><span class="pill ${cls}">${st}</span></td><td>${g.assignedWorkflow || '—'}</td><td>${g.timeTakenSec ?? '—'}</td><td>${dFps} / ${mFps}</td><td><code>${g.commitRef || '—'}</code></td><td>${g.approvalStatus || 'Pending'}</td></tr>`;
  }).join('\n');

  const cardsHtml = VALID_STATUSES.map((s) => `<div class="card"><div class="num">${counts[s]}</div><div class="lbl">${s}</div></div>`).join('');

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Vortex Factory Dashboard</title>
<style>
body{background:#0b101b;color:#f8fafc;font-family:Inter,system-ui,sans-serif;margin:0;padding:24px}
h1{margin:0 0 8px;font-size:22px;color:#38bdf8}.sub{color:#94a3b8;font-size:13px;margin-bottom:18px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-bottom:20px}
.card{background:#111827;border:1px solid #1e293b;border-radius:10px;padding:12px}.num{font-size:24px;font-weight:800;color:#facc15}.lbl{font-size:11px;color:#cbd5e1}
table{width:100%;border-collapse:collapse;background:#111827;border-radius:10px;overflow:hidden;font-size:12px}
th,td{padding:8px 10px;border-bottom:1px solid #1e293b;text-align:left}th{background:#0f172a;color:#38bdf8;position:sticky;top:0}
.pill{padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700}.ok{background:#064e3b;color:#34d399}.wip{background:#1e3a8a;color:#93c5fd}.idle{background:#1e293b;color:#94a3b8}
</style></head><body>
<h1>Vortex Arcade 2.0 — Factory Dashboard</h1>
<div class="sub">Updated ${tracker.factorySummary.updatedAt} • 200 Games</div>
<div class="grid">${cardsHtml}</div>
<table><thead><tr><th>ID</th><th>Title</th><th>Genre</th><th>Status</th><th>Workflow</th><th>Time (s)</th><th>FPS (D / M)</th><th>Commit</th><th>Approval</th></tr></thead>
<tbody>${rowsHtml}</tbody></table></body></html>`;
  fs.writeFileSync(path.join(REPORT_DIR, 'DASHBOARD.html'), html, 'utf8');
}

function writeGameReport(game) {
  const cats = game.verificationCategories || {};
  const lines = [
    `# ${game.id} — ${game.title} (Factory Verification Report)`,
    '',
    `- **Genre:** ${game.genre} (${game.tier || 'Standard'})`,
    `- **Factory Status:** ${game.factoryStatus}`,
    `- **Approval Status:** ${game.approvalStatus}`,
    `- **Assigned Workflow:** ${game.assignedWorkflow || 'upgrade-game'}`,
    `- **Execution Time:** ${game.timeTakenSec ?? '—'}s`,
    `- **Commit:** \`${game.commitRef || 'uncommitted'}\``,
    '',
    '## Changes Implemented',
    ...(Array.isArray(game.changesSummary) ? game.changesSummary.map((c) => `- ${c}`) : [`- ${game.changesSummary || 'No summary provided.'}`]),
    '',
    '## Verification Categories',
    ...Object.entries(cats).map(([k, v]) => `- **${k}:** ${v ? 'PASS' : 'FAIL'}`),
    '',
    '## Performance Metrics',
    `- **Desktop Avg FPS:** ${game.perfMetrics?.desktopAvgFps ?? '—'} (1% Low: ${game.perfMetrics?.desktop1PctLow ?? '—'}, P95: ${game.perfMetrics?.desktopP95Ms ?? '—'} ms, Heap Delta: ${game.perfMetrics?.desktopHeapDeltaMB ?? '—'} MB)`,
    `- **Mobile Avg FPS:** ${game.perfMetrics?.mobileAvgFps ?? '—'} (1% Low: ${game.perfMetrics?.mobile1PctLow ?? '—'}, P95: ${game.perfMetrics?.mobileP95Ms ?? '—'} ms)`,
    '',
    '## Known Limitations',
    ...(Array.isArray(game.knownLimitations) && game.knownLimitations.length ? game.knownLimitations.map((l) => `- ${l}`) : ['- None reported.']),
    ''
  ];
  fs.writeFileSync(path.join(REPORT_DIR, `${game.id}.md`), lines.join('\n'), 'utf8');
}

function main() {
  const tracker = JSON.parse(fs.readFileSync(TRACKER_PATH, 'utf8'));
  const args = process.argv.slice(2);

  if (args.includes('--init')) {
    for (const g of tracker.games) {
      if (!g.factoryStatus) {
        if (g.id === 'RAC-001') {
          g.factoryStatus = 'Independently approved';
          g.approvalStatus = 'Approved (Release Readiness Audit)';
          g.assignedWorkflow = 'manual-flagship';
          g.commitRef = 'c4cf91c';
          g.perfMetrics = { desktopAvgFps: 59.2, desktop1PctLow: 30.0, desktopP95Ms: 16.9, mobileAvgFps: 60.0, mobile1PctLow: 58.5, mobileP95Ms: 16.8 };
          g.verificationCategories = defaultCategories(true);
        } else {
          g.factoryStatus = 'Not started';
          g.approvalStatus = 'Not started';
          g.assignedWorkflow = null;
          g.timeTakenSec = null;
          g.changesSummary = [];
          g.knownLimitations = [];
          g.commitRef = null;
          g.verificationCategories = defaultCategories(false);
        }
      }
    }
    tracker.updatedAt = new Date().toISOString();
    renderDashboard(tracker);
    fs.writeFileSync(TRACKER_PATH, JSON.stringify(tracker, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify(tracker.factorySummary, null, 2));
    return;
  }

  const applyIdx = args.indexOf('--apply');
  if (applyIdx !== -1 && args[applyIdx + 1]) {
    const payload = JSON.parse(fs.readFileSync(args[applyIdx + 1], 'utf8'));
    const g = tracker.games.find((x) => x.id === payload.id);
    if (!g) throw new Error(`Game not found: ${payload.id}`);
    Object.assign(g, payload);
    if (!VALID_STATUSES.includes(g.factoryStatus)) g.factoryStatus = 'Implemented';
    tracker.updatedAt = new Date().toISOString();
    renderDashboard(tracker);
    writeGameReport(g);
    fs.writeFileSync(TRACKER_PATH, JSON.stringify(tracker, null, 2) + '\n', 'utf8');
    console.log(`Updated ${g.id} -> ${g.factoryStatus}`);
    return;
  }

  renderDashboard(tracker);
  fs.writeFileSync(TRACKER_PATH, JSON.stringify(tracker, null, 2) + '\n', 'utf8');
  console.log('Regenerated dashboard.');
}

main();
