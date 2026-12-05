// Undervisited Radar: rank the eligible Roblox games most likely to reach 100k visits
// in the next 30 days. Heuristic, fitted on the 12 practice snapshots + ex1:
//  - winsorize each game's daily series at 2.5x its median, so a one-day spike
//    cannot fake growth; fit a log-linear slope on the winsorized series.
//  - shrink the slope for games with few active days (a 3-point slope is noise).
//  - project 30 days forward from the last-3-day level at that slope and score
//    by how far visits + projection get toward 100k, times a mild quality
//    multiplier (favorites share, session length) and a decay factor for games
//    already off their recent peak.
//  - week calibration: count the games above the bar. A no-breakout week has
//    ~1 candidate, quiet weeks 2-3, normal 5-7, viral 10+. With fewer than 2
//    candidates (and no standout above 2.0) pick nothing; tiny snapshots
//    (fewer than 20 eligible games, e.g. ex1) skip the gate entirely.
// Deterministic: no randomness, no clock, pure function of the input.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = readdirSync(inDir).filter(f => f.endsWith('.in')).sort();
const file = files[0] || readdirSync(inDir).sort()[0];
const stem = file ? file.replace(/\.in$/, '') : 'answer';
const snap = file ? JSON.parse(readFileSync(join(inDir, file), 'utf8')) : { games: [] };

function writeAnswer(picks: string[]) {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, stem + '.out'), JSON.stringify({ ranked: picks }));
}

function score(g: any): number {
  const d: number[] = g.daily_visits;
  const n = d.length;
  const age = Math.max(1, g.days_since_release || n);
  const a = d.slice(Math.max(0, n - Math.min(n, age))); // days since release only
  const m = a.length;
  const srt = [...a].sort((x, y) => x - y);
  const med = srt[Math.floor(m / 2)] || 1;
  const w = a.map(v => Math.min(v, 2.5 * med)); // winsorize spikes
  let sx = 0, sy = 0, sxx = 0, sxy = 0, c = 0;
  for (let i = 0; i < m; i++) {
    if (w[i] > 0) { const x = i, y = Math.log(w[i]); sx += x; sy += y; sxx += x * x; sxy += x * y; c++; }
  }
  let sl = 0;
  if (c > 2 && c * sxx - sx * sx > 0) sl = (c * sxy - sx * sy) / (c * sxx - sx * sx);
  sl = Math.max(-0.05, Math.min(0.16, sl)) * (m / (m + 6)); // cap + shrink for few days
  const last3 = w.slice(-3);
  const lvl = last3.reduce((p, v) => p + v, 0) / last3.length;
  const proj = Math.abs(sl) < 1e-4 ? lvl * 30 : lvl * (Math.exp(30 * sl) - 1) / (Math.exp(sl) - 1);
  const cover = (g.visits + proj) / 100000;
  const fav = g.favorites / Math.max(1, g.visits);
  const qf = Math.max(0.3, 1 + 0.5 * (Math.min(fav, 0.2) / 0.05 - 1));
  const qs = Math.max(0.3, 1 + 0.5 * ((g.avg_session_min - 13) / 10));
  const mx = Math.max(...w.slice(-7), 1);
  const decay = 0.5 + 0.5 * (w[m - 1] / mx);
  return cover * Math.sqrt(qf * qs) * decay;
}

const elig = (Array.isArray(snap.games) ? snap.games : []).filter((g: any) => g.visits < 25000);
const ranked = elig
  .map(g => ({ id: String(g.id), s: score(g) }))
  .sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : 1));
const above = ranked.filter(x => x.s >= 1).length;
const top = ranked.length ? ranked[0].s : 0;
let picks: string[] = [];
if (elig.length < 20 || top >= 2 || above >= 2) {
  picks = ranked.filter(x => x.s >= 1).slice(0, 10).map(x => x.id);
}
writeAnswer(picks);
