const DATA_BASE =
  window.location.hostname === "cbartok.github.io"
    ? "/sports_models/data/mlb"
    : "https://cbartok.github.io/sports_models/data/mlb";

const state = {
  games: [],
  search: "",
  filter: "all",
  sortKey: "best_ev",
  sortDir: "desc",
};

const els = {
  slateText: document.getElementById("slate-text"),
  updatedText: document.getElementById("updated-text"),
  statTotal: document.getElementById("stat-total"),
  statOfficial: document.getElementById("stat-official"),
  statEvCount: document.getElementById("stat-ev-count"),
  statTopEv: document.getElementById("stat-top-ev"),
  statTopMatchup: document.getElementById("stat-top-matchup"),
  searchInput: document.getElementById("team-search"),
  pillBtns: document.querySelectorAll(".pill-btn"),
  tbody: document.getElementById("predictions-body"),
  headers: document.querySelectorAll("thead th.sortable"),
};

function fmtMl(val) {
  if (val === null || val === undefined) return "—";
  const n = Number(val);
  return n > 0 ? `+${n}` : `${n}`;
}

function updateSummary(payload) {
  if (window.renderSeasonBanner) window.renderSeasonBanner("mlb", payload);
  const games = payload.games || [];
  const officialCount = games.filter((g) => g.lineup_status === "official").length;
  const withEv = games.filter((g) => g.best_ev !== null && g.best_ev !== undefined);
  const plusEv = withEv.filter((g) => g.best_ev >= 0.025);

  els.slateText.textContent = payload.slate_date ? `Slate: ${payload.slate_date}` : "";
  els.updatedText.textContent = payload.updated_at ? `Updated ${payload.updated_at}` : "";
  els.statTotal.textContent = games.length;
  els.statOfficial.textContent = `${officialCount}/${games.length} official lineups`;
  els.statEvCount.textContent = plusEv.length;

  if (withEv.length > 0) {
    const top = [...withEv].sort((a, b) => b.best_ev - a.best_ev)[0];
    els.statTopEv.textContent = `${top.best_ev >= 0 ? "+" : ""}${(top.best_ev * 100).toFixed(1)}%`;
    els.statTopMatchup.textContent = `${top.best_side} ${fmtMl(top.best_ml)} (${top.away_abbr} @ ${top.home_abbr})`;
  } else {
    els.statTopEv.textContent = "—";
    els.statTopMatchup.textContent = "No moneylines posted yet";
  }
}

function getFilteredGames() {
  const q = state.search.trim().toLowerCase();
  return state.games
    .filter((g) => {
      if (q) {
        const hay = `${g.away_abbr} ${g.home_abbr} ${g.away_name} ${g.home_name} ${g.away_sp} ${g.home_sp}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (state.filter === "official" && g.lineup_status !== "official") return false;
      if (state.filter === "ev" && (g.best_ev === null || g.best_ev === undefined || g.best_ev < 0.025)) return false;
      if (state.filter === "preview" && g.game_state !== "Preview") return false;
      return true;
    })
    .sort((a, b) => {
      const dir = state.sortDir === "asc" ? 1 : -1;
      const key = state.sortKey;
      if (key === "game_time_utc") return (a.game_time_utc || "").localeCompare(b.game_time_utc || "") * dir;
      const av = a[key] === null || a[key] === undefined ? -9999 : Number(a[key]);
      const bv = b[key] === null || b[key] === undefined ? -9999 : Number(b[key]);
      return (av - bv) * dir;
    });
}

function renderTable() {
  const rows = getFilteredGames();
  if (!rows.length) {
    els.tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No MLB games match the current filters.</td></tr>`;
    return;
  }
  els.tbody.innerHTML = rows
    .map((g) => {
      const isOfficial = g.lineup_status === "official";
      const hasScore = g.game_state !== "Preview" && g.away_score !== null && g.home_score !== null;
      const timeOrScore = hasScore
        ? `${g.detailed_state}: ${g.away_abbr} ${g.away_score} – ${g.home_abbr} ${g.home_score}`
        : `${g.game_time_pt || ""} · ${g.venue || ""}`;

      const hasOdds = g.book_away_ml !== null && g.book_home_ml !== null;
      const evPct = hasOdds ? g.best_ev * 100 : null;
      const evCls = hasOdds && g.best_ev >= 0.025 ? "edge-strong" : "edge-mild";

      const isNeutral = Number(g.neutral) === 1;
      const sep = isNeutral ? "vs" : "@";
      const neutralBadge = isNeutral ? ` <span class="site-badge neutral">Neutral</span>` : "";

      return `
        <tr>
          <td>
            <div class="matchup-cell">
              <span class="matchup-teams">${g.away_abbr} ${sep} ${g.home_abbr}${neutralBadge}</span>
              <span class="matchup-sub">${g.away_sp} vs ${g.home_sp}</span>
              <span class="matchup-sub">${timeOrScore}</span>
            </div>
          </td>
          <td>
            <span class="site-badge ${isOfficial ? "" : "neutral"}">${isOfficial ? "Official" : "Projected"}</span>
            ${g.game_state !== "Preview" ? `<div class="matchup-sub" style="margin-top:0.2rem;">${g.game_state}</div>` : ""}
          </td>
          <td class="mono">${Number(g.rs_away).toFixed(2)} – ${Number(g.rs_home).toFixed(2)}</td>
          <td class="mono">
            <div>${g.away_abbr} ${(g.p_away * 100).toFixed(1)}% (${g.fair_away})</div>
            <div>${g.home_abbr} ${(g.p_home * 100).toFixed(1)}% (${g.fair_home})</div>
          </td>
          <td class="mono">
            ${hasOdds ? `<div>${g.away_abbr} ${fmtMl(g.book_away_ml)}</div><div>${g.home_abbr} ${fmtMl(g.book_home_ml)}</div>` : `<span class="muted">—</span>`}
          </td>
          <td>
            ${
              hasOdds
                ? `<span class="edge-badge mono ${evCls}">${g.best_side} ${fmtMl(g.best_ml)} (${evPct >= 0 ? "+" : ""}${evPct.toFixed(1)}% EV)</span><div class="matchup-sub">Mkt No-Vig: ${(g.best_side === g.away_abbr ? g.no_vig_away * 100 : g.no_vig_home * 100).toFixed(1)}%</div>`
                : `<span class="muted mono">—</span>`
            }
          </td>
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

async function loadPredictions() {
  try {
    const resp = await fetch(`${DATA_BASE}/latest.json?t=${Date.now()}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const payload = await resp.json();
    state.games = payload.games || [];
    updateSummary(payload);
    updateSortHeaders();
    renderTable();
  } catch (err) {
    els.tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Unable to load MLB predictions (${err.message}).</td></tr>`;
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
els.headers.forEach((th) => {
  th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (state.sortKey === key) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
    else { state.sortKey = key; state.sortDir = key === "game_time_utc" ? "asc" : "desc"; }
    updateSortHeaders();
    renderTable();
  });
});

loadPredictions();
