const RECORD_URL =
  "https://raw.githubusercontent.com/cbartok/sports_models/master/tracking/record.json";

const els = {
  updatedText: document.getElementById("updated-text"),
  spreadBody: document.getElementById("spread-body"),
  mlbBody: document.getElementById("mlb-body"),
  golfBody: document.getElementById("golf-body"),
  golfMeta: document.getElementById("golf-meta"),
};

function fmtWlp(b) {
  if (!b) return "—";
  const w = b.w || 0;
  const l = b.l || 0;
  const p = b.p || 0;
  const decided = w + l;
  const pct = decided > 0 ? `${((w / decided) * 100).toFixed(1)}%` : "—";
  return `${w}-${l}-${p} (${pct})`;
}

function fmtUnitsBadge(units, suffix = "") {
  const n = Number(units || 0);
  const sign = n >= 0 ? "+" : "";
  const cls = n > 0 ? "edge-strong" : "edge-mild";
  return `<span class="edge-badge mono ${cls}">${sign}${n.toFixed(2)}u${suffix}</span>`;
}

function renderRecord(rec) {
  els.updatedText.textContent = rec.updated_at ? `Updated ${rec.updated_at}` : "";
  const t = rec.totals || {};
  const pending = rec.pending || {};

  // 1. Spread models (CBB, NBA, CFB, NFL)
  const spreadRows = [
    { key: "cbb", label: "CBB", href: "../cbb/" },
    { key: "nba", label: "NBA", href: "../nba/" },
    { key: "cfb", label: "CFB", href: "../cfb/" },
    { key: "nfl", label: "NFL", href: "../nfl/" },
  ];
  els.spreadBody.innerHTML = spreadRows
    .map(({ key, label, href }) => {
      const b = t[key] || {};
      const pendCnt = Object.keys(pending[key] || {}).length;
      return `
        <tr>
          <td><a class="matchup-teams" href="${href}">${label}</a></td>
          <td class="mono">${fmtWlp(b.all)}</td>
          <td class="mono">${fmtWlp(b.edge_1)}</td>
          <td class="mono">${fmtWlp(b.edge_2)}</td>
          <td class="mono">${fmtWlp(b.edge_3)}</td>
          <td class="mono muted">${pendCnt}</td>
        </tr>`;
    })
    .join("");

  // 2. MLB Moneyline
  const mlb = t.mlb || {
    all_official: { w: 0, l: 0, units: 0 },
    ev_2_5: { w: 0, l: 0, units: 0 },
  };
  const mlbPend = Object.keys(pending.mlb || {}).length;
  function fmtWlPct(b) {
    const w = b.w || 0;
    const l = b.l || 0;
    const dec = w + l;
    const pct = dec > 0 ? `${((w / dec) * 100).toFixed(1)}%` : "—";
    return `${w}-${l} (${pct})`;
  }
  els.mlbBody.innerHTML = `
    <tr>
      <td><span class="matchup-teams">All Official-Lineup Top Side</span></td>
      <td class="mono">${fmtWlPct(mlb.all_official)}</td>
      <td>${fmtUnitsBadge(mlb.all_official.units)}</td>
      <td class="mono muted">${mlbPend}</td>
    </tr>
    <tr>
      <td><span class="matchup-teams">+EV ≥ 2.5% Plays</span></td>
      <td class="mono">${fmtWlPct(mlb.ev_2_5)}</td>
      <td>${fmtUnitsBadge(mlb.ev_2_5.units)}</td>
      <td class="mono muted">—</td>
    </tr>`;

  // 3. PGA Tour Golf Outrights
  const golf = t.golf || {
    events: 0,
    ev_plays: { w: 0, l: 0, units: 0, expected_wins: 0 },
    ev_10_plus: { w: 0, l: 0, units: 0, expected_wins: 0 },
    top_10_winner: 0,
    top_20_winner: 0,
    winner_ranks: [],
  };
  const golfPendingEvents = pending.golf || {};
  const pendEvCount = Object.keys(golfPendingEvents).length;
  let pendAll = 0;
  let pend10 = 0;
  Object.values(golfPendingEvents).forEach((ev) => {
    const picks = ev.picks || [];
    pendAll += picks.length;
    pend10 += picks.filter((p) => Number(p.ev_pct || 0) >= 10.0).length;
  });

  function fmtGolfWins(b) {
    const w = b.w || 0;
    const l = b.l || 0;
    const exp = Number(b.expected_wins || 0).toFixed(2);
    return `${w}-${l} (${exp} exp)`;
  }

  function fmtGolfUnits(b) {
    const bets = (b.w || 0) + (b.l || 0);
    const roi = bets > 0 ? ` · ${((b.units / bets) * 100 >= 0 ? "+" : "")}${((b.units / bets) * 100).toFixed(1)}% ROI` : "";
    return fmtUnitsBadge(b.units, roi);
  }

  els.golfBody.innerHTML = `
    <tr>
      <td><span class="matchup-teams">All +EV Plays (&gt; 0%)</span></td>
      <td class="mono">${fmtGolfWins(golf.ev_plays)}</td>
      <td>${fmtGolfUnits(golf.ev_plays)}</td>
      <td class="mono muted">${pendAll} (${pendEvCount} event${pendEvCount === 1 ? "" : "s"})</td>
    </tr>
    <tr>
      <td><span class="matchup-teams">Strong +EV Plays (≥ 10%)</span></td>
      <td class="mono">${fmtGolfWins(golf.ev_10_plus)}</td>
      <td>${fmtGolfUnits(golf.ev_10_plus)}</td>
      <td class="mono muted">${pend10}</td>
    </tr>`;

  const evCnt = golf.events || 0;
  const t10 = evCnt > 0 ? `${((golf.top_10_winner / evCnt) * 100).toFixed(1)}%` : "—";
  const t20 = evCnt > 0 ? `${((golf.top_20_winner / evCnt) * 100).toFixed(1)}%` : "—";
  const ranks = [...(golf.winner_ranks || [])].sort((a, b) => a - b);
  let medStr = "—";
  if (ranks.length) {
    const mid = Math.floor(ranks.length / 2);
    const med = ranks.length % 2 === 1 ? ranks[mid] : (ranks[mid - 1] + ranks[mid]) / 2;
    medStr = med.toFixed(1);
  }
  els.golfMeta.textContent = `Tournaments Graded: ${evCnt} · Top-10 Winner Capture: ${t10} · Top-20 Winner Capture: ${t20} · Median Winner Rank: ${medStr}`;

  // 4. ATP & WTA Tennis Moneyline (+EV Picks, Flat 1u)
  const tennis = t.tennis || {
    all_ev: { w: 0, l: 0, units: 0 },
    ev_2_5: { w: 0, l: 0, units: 0 },
    ev_5_0: { w: 0, l: 0, units: 0 },
  };
  const tennisPend = Object.keys(pending.tennis || {}).length;
  function fmtTennisUnits(b) {
    const bets = (b.w || 0) + (b.l || 0);
    const roi = bets > 0 ? ` · ${((b.units / bets) * 100 >= 0 ? "+" : "")}${((b.units / bets) * 100).toFixed(1)}% ROI` : "";
    return fmtUnitsBadge(b.units, roi);
  }
  const tennisBody = document.getElementById("tennis-body");
  if (tennisBody) {
    tennisBody.innerHTML = `
      <tr>
        <td><span class="matchup-teams">All +EV Picks (&gt; 0%)</span></td>
        <td class="mono">${fmtWlPct(tennis.all_ev)}</td>
        <td>${fmtTennisUnits(tennis.all_ev)}</td>
        <td class="mono muted">${tennisPend}</td>
      </tr>
      <tr>
        <td><span class="matchup-teams">+EV ≥ 2.5% Picks</span></td>
        <td class="mono">${fmtWlPct(tennis.ev_2_5)}</td>
        <td>${fmtTennisUnits(tennis.ev_2_5)}</td>
        <td class="mono muted">—</td>
      </tr>
      <tr>
        <td><span class="matchup-teams">+EV ≥ 5.0% Picks</span></td>
        <td class="mono">${fmtWlPct(tennis.ev_5_0)}</td>
        <td>${fmtTennisUnits(tennis.ev_5_0)}</td>
        <td class="mono muted">—</td>
      </tr>`;
  }
}

async function loadRecord() {
  try {
    const resp = await fetch(`${RECORD_URL}?t=${Date.now()}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const rec = await resp.json();
    renderRecord(rec);
  } catch (err) {
    const msg = `Unable to load live performance ledger (${err.message}).`;
    els.spreadBody.innerHTML = `<tr><td colspan="6" class="empty-state">${msg}</td></tr>`;
    els.mlbBody.innerHTML = `<tr><td colspan="4" class="empty-state">${msg}</td></tr>`;
    els.golfBody.innerHTML = `<tr><td colspan="4" class="empty-state">${msg}</td></tr>`;
    const tennisBody = document.getElementById("tennis-body");
    if (tennisBody) tennisBody.innerHTML = `<tr><td colspan="4" class="empty-state">${msg}</td></tr>`;
  }
}

loadRecord();
