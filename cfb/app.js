const DATA_BASE =
  window.location.hostname === "cbartok.github.io"
    ? "/sports_models/data/cfb"
    : "https://cbartok.github.io/sports_models/data/cfb";

const state = {
  payload: null,
  games: [],
  search: "",
  filter: "all",
  minEdge: 0,
  sortKey: "abs_edge",
  sortDir: "desc",
};

const els = {
  updatedText: document.getElementById("updated-text"),
  statTotal: document.getElementById("stat-total"),
  statOdds: document.getElementById("stat-odds"),
  statTopEdge: document.getElementById("stat-top-edge"),
  statTopMatchup: document.getElementById("stat-top-matchup"),
  searchInput: document.getElementById("team-search"),
  pillBtns: document.querySelectorAll(".pill-btn"),
  edgeSlider: document.getElementById("min-edge-slider"),
  edgeSliderVal: document.getElementById("min-edge-val"),
  tbody: document.getElementById("predictions-body"),
  headers: document.querySelectorAll("thead th.sortable"),
};

function fmtSigned(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
  const num = Number(val);
  return num > 0 ? `+${num.toFixed(2)}` : num.toFixed(2);
}

function fmtSpread(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
  const num = Number(val);
  return num > 0 ? `+${num.toFixed(1)}` : num.toFixed(1);
}

function getModelLean(g) {
  if (g.spread === null || g.spread === undefined || g.difference === null || g.difference === undefined) {
    const fav = g.prediction >= 0 ? g.home_name : g.away_name;
    return { text: `${fav} by ${Math.abs(g.prediction).toFixed(1)}`, cls: "muted" };
  }
  const diff = Number(g.difference);
  if (Math.abs(diff) < 0.05) return { text: "No Edge", cls: "muted" };
  if (diff > 0) {
    const homeLine = -Number(g.spread);
    return { text: `${g.home_name} (${homeLine > 0 ? "+" : ""}${homeLine.toFixed(1)})`, cls: "lean-home" };
  }
  const awayLine = Number(g.spread);
  return { text: `${g.away_name} (${awayLine > 0 ? "+" : ""}${awayLine.toFixed(1)})`, cls: "lean-away" };
}

function updateSummary(payload) {
  if (window.renderSeasonBanner) window.renderSeasonBanner("cfb", payload);
  const games = payload.games || [];
  const withOdds = games.filter((g) => g.spread !== null && g.spread !== undefined);
  els.statTotal.textContent = games.length;
  els.statOdds.textContent = withOdds.length;
  els.updatedText.textContent = payload.updated_at ? `Updated ${payload.updated_at}` : "";

  if (withOdds.length > 0) {
    const top = [...withOdds].sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference))[0];
    const lean = getModelLean(top);
    els.statTopEdge.textContent = `${Math.abs(top.difference).toFixed(2)} pts`;
    els.statTopMatchup.textContent = `${lean.text} (${top.away_name} @ ${top.home_name})`;
  } else {
    els.statTopEdge.textContent = "—";
    els.statTopMatchup.textContent = "No Vegas lines posted yet";
  }
}

function getFilteredGames() {
  const q = state.search.trim().toLowerCase();
  return state.games
    .filter((g) => {
      if (q && !g.away_name.toLowerCase().includes(q) && !g.home_name.toLowerCase().includes(q)) return false;
      const hasOdds = g.spread !== null && g.spread !== undefined;
      if (state.filter === "odds" && !hasOdds) return false;
      if (state.filter === "neutral" && Number(g.neutral) !== 1) return false;
      if (state.filter === "high-edge" && (!hasOdds || Math.abs(g.difference) < 2.0)) return false;
      if (state.minEdge > 0 && (!hasOdds || Math.abs(g.difference) < state.minEdge)) return false;
      return true;
    })
    .sort((a, b) => {
      const dir = state.sortDir === "asc" ? 1 : -1;
      const key = state.sortKey;
      if (key === "start_time") {
        const ta = a.start_time_utc ? Date.parse(a.start_time_utc) : Number.MAX_SAFE_INTEGER;
        const tb = b.start_time_utc ? Date.parse(b.start_time_utc) : Number.MAX_SAFE_INTEGER;
        if (ta !== tb) return (ta - tb) * dir;
        return String(a.away_name || "").localeCompare(String(b.away_name || "")) * dir;
      }
      if (key === "away_name" || key === "home_name") return a[key].localeCompare(b[key]) * dir;
      const getNum = (row) => {
        if (key === "abs_edge") return row.difference === null || row.difference === undefined ? -1 : Math.abs(Number(row.difference));
        const v = row[key];
        return v === null || v === undefined ? -9999 : Number(v);
      };
      return (getNum(a) - getNum(b)) * dir;
    });
}

function formatInjuryLine(g) {
  const away = Array.isArray(g.away_injuries) ? g.away_injuries : [];
  const home = Array.isArray(g.home_injuries) ? g.home_injuries : [];
  const total = away.length + home.length;
  if (!total) return "";
  const all = [...away, ...home];
  const hasQb = all.some((x) => x.includes("(QB,"));
  const fmt = (list) => list.map((x) => (x.includes("(QB,") ? `<strong>${x}</strong>` : x)).join(", ");
  const lines = [];
  if (away.length) lines.push(`<div><strong>${g.away_name}:</strong> ${fmt(away)}</div>`);
  if (home.length) lines.push(`<div><strong>${g.home_name}:</strong> ${fmt(home)}</div>`);
  const label = hasQb ? `⚠ QB Out/Doubtful (${total} listed)` : `Injuries (${total})`;
  const color = hasQb ? "#b45309" : "var(--text-muted)";
  return `<details class="matchup-sub" style="margin-top:0.2rem;"><summary style="cursor:pointer;color:${color};font-weight:${hasQb ? 600 : 500};">${label}</summary><div style="margin-top:0.25rem;line-height:1.4;">${lines.join("")}</div></details>`;
}

function formatScoreLine(g) {
  if (!g.game_state || g.game_state === "Preview") return "";
  if (g.away_score === null || g.away_score === undefined || g.home_score === null || g.home_score === undefined) {
    return "";
  }
  const scoreTxt = `${g.away_name} ${g.away_score} – ${g.home_name} ${g.home_score}`;
  if (g.game_state === "Live") {
    return `<span class="matchup-sub mono" style="color:var(--accent);font-weight:600;">LIVE (${g.status_detail || "In Progress"}): ${scoreTxt}</span>`;
  }
  return `<span class="matchup-sub mono" style="font-weight:600;">${g.status_detail || "Final"}: ${scoreTxt}</span>`;
}

function formatResultBadge(g) {
  if (!g.pick_result) return "";
  if (g.pick_result === "W") {
    return ` <span class="edge-badge edge-strong mono" style="font-size:0.72rem;padding:0.12rem 0.42rem;margin-left:0.3rem;">W</span>`;
  }
  if (g.pick_result === "L") {
    return ` <span class="edge-badge mono" style="background:var(--rose-soft);color:var(--rose);font-size:0.72rem;padding:0.12rem 0.42rem;margin-left:0.3rem;">L</span>`;
  }
  return ` <span class="edge-badge edge-mild mono" style="font-size:0.72rem;padding:0.12rem 0.42rem;margin-left:0.3rem;">P</span>`;
}

function renderTable() {
  const rows = getFilteredGames();
  if (!rows.length) {
    els.tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No games match the current filters.</td></tr>`;
    return;
  }
  els.tbody.innerHTML = rows
    .map((g) => {
      const hasOdds = g.spread !== null && g.spread !== undefined;
      const absEdge = hasOdds ? Math.abs(Number(g.difference)) : 0;
      const edgeClass = hasOdds && absEdge >= 2.0 ? "edge-strong" : "edge-mild";
      const lean = getModelLean(g);
      const isNeutral = Number(g.neutral) === 1;
      const isSemiHome = isNeutral && Boolean(g.semi_home_team);
      const semiAdj = Number(g.semi_home_adj || 0);
      const siteCellHtml = isSemiHome
        ? `<span class="site-badge" title="Backyard neutral-site adjustment applied (${semiAdj >= 0 ? "+" : ""}${semiAdj.toFixed(2)} pts to home side)">Semi-Home</span><div class="matchup-sub">${g.semi_home_team}${g.semi_home_dist_mi !== null && g.semi_home_dist_mi !== undefined ? ` (${g.semi_home_dist_mi} mi)` : ""}</div>`
        : `<span class="site-badge ${isNeutral ? "neutral" : ""}">${isNeutral ? "Neutral" : "Home"}</span>`;
      const isCfp = Number(g.is_cfp) === 1;
      const isBowl = Number(g.is_bowl) === 1;
      const bowlBadge = isCfp
        ? ` <span class="site-badge">CFP</span>`
        : isBowl
          ? (absEdge >= 5.0
              ? ` <span class="site-badge neutral" title="Non-CFP bowl game: model uses full-season ratings and does not price opt-outs or transfer portal departures">Bowl · Opt-out risk</span>`
              : ` <span class="site-badge neutral">Bowl</span>`)
          : "";
      const hasMove = g.spread_move !== null && g.spread_move !== undefined && Math.abs(Number(g.spread_move)) >= 0.5;
      const moveHtml = hasMove
        ? `<div class="matchup-sub mono" title="Opened ${fmtSpread(g.open_spread)}">Move ${fmtSigned(g.spread_move)}</div>`
        : "";
      return `
        <tr>
          <td>
            <div class="matchup-cell">
              <span class="matchup-teams">${g.away_name} ${isNeutral ? "vs." : "@"} ${g.home_name}${bowlBadge}</span>
              <span class="matchup-sub">${g.date || ""}${g.start_time_pt ? ` · ${g.start_time_pt}` : ""}</span>
              ${formatScoreLine(g)}
              ${g.qb_out_note ? `<span class="matchup-sub" style="color:#b45309;font-weight:600;">⚠ ${g.qb_out_note} (applied)</span>` : ""}
              ${formatInjuryLine(g)}
            </div>
          </td>
          <td>${siteCellHtml}</td>
          <td class="mono">${fmtSpread(g.spread)}${moveHtml}</td>
          <td class="mono">${fmtSigned(g.prediction)}</td>
          <td>${hasOdds ? `<span class="edge-badge mono ${edgeClass}">${fmtSigned(g.difference)}</span>` : `<span class="muted mono">—</span>`}</td>
          <td><span class="lean-text ${lean.cls}">${lean.text}</span>${formatResultBadge(g)}</td>
        </tr>`;
    })
    .join("");
}

function updateSortHeaders() {
  els.headers.forEach((th) => {
    th.classList.remove("sorted-asc", "sorted-desc");
    if (th.dataset.sort === state.sortKey) th.classList.add(state.sortDir === "asc" ? "sorted-asc" : "sorted-desc");
  });
}

async function loadPredictions(file = "latest.json") {
  try {
    const resp = await fetch(`${DATA_BASE}/${file}?t=${Date.now()}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const payload = await resp.json();
    state.payload = payload;
    state.games = payload.games || [];
    updateSummary(payload);
    updateSortHeaders();
    renderTable();
  } catch (err) {
    els.tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Unable to load predictions (${err.message}).</td></tr>`;
  }
}

els.searchInput.addEventListener("input", (e) => { state.search = e.target.value; renderTable(); });
els.pillBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    els.pillBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.filter = btn.dataset.filter;
    renderTable();
  });
});
els.edgeSlider.addEventListener("input", (e) => {
  state.minEdge = Number(e.target.value);
  els.edgeSliderVal.textContent = `${state.minEdge.toFixed(1)} pts`;
  renderTable();
});
els.headers.forEach((th) => {
  th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (state.sortKey === key) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
    else { state.sortKey = key; state.sortDir = key === "away_name" || key === "start_time" ? "asc" : "desc"; }
    updateSortHeaders();
    renderTable();
  });
});
loadPredictions("latest.json");
