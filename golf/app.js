const DATA_BASE =
  window.location.hostname === "cbartok.github.io"
    ? "/sports_models/data/golf"
    : "https://cbartok.github.io/sports_models/data/golf";

const state = {
  payload: null,
  players: [],
  search: "",
  filter: "all",
  sortKey: "model_win_prob",
  sortDir: "desc",
};

const els = {
  tournamentHeading: document.getElementById("tournament-heading"),
  tournamentDates: document.getElementById("tournament-dates"),
  updatedText: document.getElementById("updated-text"),
  statField: document.getElementById("stat-field"),
  statStatus: document.getElementById("stat-status"),
  statFavProb: document.getElementById("stat-fav-prob"),
  statFavName: document.getElementById("stat-fav-name"),
  statEvCount: document.getElementById("stat-ev-count"),
  statBookHold: document.getElementById("stat-book-hold"),
  statTopEv: document.getElementById("stat-top-ev"),
  statTopPlayer: document.getElementById("stat-top-player"),
  liveColHeader: document.getElementById("live-col-header"),
  bookColHeader: document.getElementById("book-col-header"),
  searchInput: document.getElementById("player-search"),
  pillBtns: document.querySelectorAll(".pill-btn"),
  tbody: document.getElementById("predictions-body"),
  headers: document.querySelectorAll("thead th.sortable"),
};

function fmtAmerican(val) {
  if (val === null || val === undefined) return "—";
  const n = Math.round(Number(val));
  return n > 0 ? `+${n}` : `${n}`;
}

function fmtSg(val) {
  if (val === null || val === undefined) return "—";
  const n = Number(val);
  return `${n >= 0 ? "+" : ""}${n.toFixed(2)}`;
}

function fmtPct(prob) {
  if (prob === null || prob === undefined) return "—";
  return `${(Number(prob) * 100).toFixed(1)}%`;
}

function fmtTour(tour) {
  if (!tour) return "PGA";
  if (tour === "EUR") return "DPWT";
  if (tour === "NTW") return "KFT";
  return tour;
}

function stateLabel(payload) {
  if (!payload) return "";
  if (payload.state === "post") {
    return payload.winner ? `Final · Winner: ${payload.winner}` : "Final · Odds Locked";
  }
  if (payload.state === "in") {
    return `${payload.status_detail || "In Progress"} · Pre-Tournament Odds Locked`;
  }
  return payload.status_detail || "Pre-Tournament";
}

function updateSummary(payload) {
  if (window.renderSeasonBanner) window.renderSeasonBanner("golf", payload);

  const players = payload.players || [];
  const book = payload.odds_book || "FanDuel";

  if (payload.tournament) {
    els.tournamentHeading.textContent = payload.tournament;
  }

  const dateRange =
    payload.start_date && payload.end_date
      ? `${payload.start_date} – ${payload.end_date}`
      : payload.start_date || "";
  const lockSuffix = payload.odds_locked ? " · Odds Locked" : "";
  els.tournamentDates.textContent = dateRange ? `${dateRange}${lockSuffix}` : "";
  els.updatedText.textContent = payload.updated_at ? `Updated ${payload.updated_at}` : "";
  if (els.liveColHeader) {
    els.liveColHeader.textContent = payload.state === "post" ? "Final" : "Live";
  }
  els.bookColHeader.textContent = `${book} Odds`;

  els.statField.textContent = players.length;
  els.statStatus.textContent = stateLabel(payload);

  const byProb = [...players].sort((a, b) => (b.model_win_prob || 0) - (a.model_win_prob || 0));
  if (byProb.length > 0) {
    const fav = byProb[0];
    els.statFavProb.textContent = `${fmtPct(fav.model_win_prob)} (${fmtAmerican(fav.fair_odds)})`;
    els.statFavName.textContent = `${fav.name} · ${fmtSg(fav.expected_sg)} Exp SG`;
  } else {
    els.statFavProb.textContent = "—";
    els.statFavName.textContent = "—";
  }

  const plusEv = players.filter((p) => p.ev_pct !== null && p.ev_pct !== undefined && p.ev_pct > 0);
  const cardPlays = players.filter((p) => Boolean(p.on_card));
  const cardBudget = cardPlays.reduce((acc, p) => acc + (Number(p.card_stake_pct) || 0), 0);
  els.statEvCount.textContent = cardPlays.length > 0 ? `${cardPlays.length} Card / ${plusEv.length} +EV` : plusEv.length;
  const holdStr =
    payload.market_hold_pct !== null && payload.market_hold_pct !== undefined
      ? ` (${Number(payload.market_hold_pct).toFixed(1)}% hold)`
      : "";
  const budgetStr = cardPlays.length > 0 ? `Card stake: ${cardBudget.toFixed(2)}% · ` : "";
  els.statBookHold.textContent = `${budgetStr}${payload.odds_locked ? "Closing" : "Live"} ${book}${holdStr}`;

  const withEv = players.filter((p) => p.ev_pct !== null && p.ev_pct !== undefined);
  if (withEv.length > 0) {
    const top = [...withEv].sort((a, b) => b.ev_pct - a.ev_pct)[0];
    els.statTopEv.textContent = `${top.ev_pct >= 0 ? "+" : ""}${Number(top.ev_pct).toFixed(1)}%`;
    els.statTopPlayer.textContent = `${top.name} (${fmtAmerican(top.book_odds)})`;
  } else {
    els.statTopEv.textContent = "—";
    els.statTopPlayer.textContent = "No outright odds posted yet";
  }
}

function getFilteredPlayers() {
  const q = state.search.trim().toLowerCase();
  const top10Set = new Set(
    [...state.players]
      .sort((a, b) => (b.model_win_prob || 0) - (a.model_win_prob || 0))
      .slice(0, 10)
      .map((p) => p.norm_name || p.name)
  );

  return state.players
    .filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.source_tour || ""} ${fmtTour(p.source_tour)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (state.filter === "card" && !p.on_card) {
        return false;
      }
      if (state.filter === "ev" && (p.ev_pct === null || p.ev_pct === undefined || p.ev_pct <= 0)) {
        return false;
      }
      if (state.filter === "top10" && !top10Set.has(p.norm_name || p.name)) {
        return false;
      }
      if (state.filter === "odds" && (p.book_odds === null || p.book_odds === undefined)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dir = state.sortDir === "asc" ? 1 : -1;
      const key = state.sortKey;
      if (key === "name") {
        return (a.name || "").localeCompare(b.name || "") * dir;
      }
      if (key === "live_order") {
        const showLive = state.payload && (state.payload.state === "in" || state.payload.state === "post");
        const aTier = showLive ? liveElimTier(a) : 0;
        const bTier = showLive ? liveElimTier(b) : 0;
        // Always keep Made-Cut / active players strictly above CUT/MDF, and CUT/MDF above WD/DQ
        if (aTier !== bTier) return aTier - bTier;

        const aOrder = showLive && a.live_order !== null && a.live_order !== undefined ? Number(a.live_order) : null;
        const bOrder = showLive && b.live_order !== null && b.live_order !== undefined ? Number(b.live_order) : null;
        const aScore = showLive ? parseLiveScore(a.live_score) : null;
        const bScore = showLive ? parseLiveScore(b.live_score) : null;
        const aHas = aOrder !== null || aScore !== null || aTier > 0;
        const bHas = bOrder !== null || bScore !== null || bTier > 0;
        if (!aHas && !bHas) return (b.model_win_prob || 0) - (a.model_win_prob || 0);
        if (!aHas) return 1;
        if (!bHas) return -1;

        // Within CUT / WD / DQ tiers, always order cleanly by score ascending then order ascending
        if (aTier > 0) {
          if (aScore !== null && bScore !== null && aScore !== bScore) return aScore - bScore;
          if (aOrder !== null && bOrder !== null && aOrder !== bOrder) return aOrder - bOrder;
          return (b.model_win_prob || 0) - (a.model_win_prob || 0);
        }

        if (aOrder !== null && bOrder !== null && aOrder !== bOrder) {
          return (aOrder - bOrder) * dir;
        }
        if (aScore !== null && bScore !== null && aScore !== bScore) {
          return (aScore - bScore) * dir;
        }
        return (b.model_win_prob || 0) - (a.model_win_prob || 0);
      }
      if (key === "book_odds") {
        const av = a.book_odds === null || a.book_odds === undefined ? 999999 : Number(a.book_odds);
        const bv = b.book_odds === null || b.book_odds === undefined ? 999999 : Number(b.book_odds);
        return (av - bv) * dir;
      }
      const av = a[key] === null || a[key] === undefined ? -9999 : Number(a[key]);
      const bv = b[key] === null || b[key] === undefined ? -9999 : Number(b[key]);
      return (av - bv) * dir;
    });
}

function liveElimTier(p) {
  const st = String(p.live_status || "").trim().toUpperCase();
  if (st === "CUT" || st === "MC" || st === "MDF") return 1;
  if (st === "WD" || st === "DQ") return 2;
  return 0;
}

function parseLiveScore(score) {
  if (score === null || score === undefined) return null;
  const s = String(score).trim().toUpperCase();
  if (!s) return null;
  if (s === "E" || s === "EVEN") return 0;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function renderTable() {
  const rows = getFilteredPlayers();
  if (!rows.length) {
    els.tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No golfers match the current filters.</td></tr>`;
    return;
  }

  const tourState = state.payload ? state.payload.state : "pre";
  const winnerName = state.payload && state.payload.winner ? state.payload.winner.toLowerCase() : null;

  els.tbody.innerHTML = rows
    .map((p) => {
      const hasOdds = p.book_odds !== null && p.book_odds !== undefined;
      const hasEv = p.ev_pct !== null && p.ev_pct !== undefined;
      const evVal = hasEv ? Number(p.ev_pct) : null;
      const evCls = hasEv && evVal > 0 ? "edge-strong" : "edge-mild";

      const isWinner = winnerName && p.name && p.name.toLowerCase() === winnerName;
      const showLive = tourState === "in" || tourState === "post";
      const elimStatus = showLive && p.live_status ? String(p.live_status).trim().toUpperCase() : "";
      const isElim = Boolean(elimStatus);
      const hasLiveOrder = showLive && p.live_order !== null && p.live_order !== undefined;
      const hasLiveScore = showLive && p.live_score !== null && p.live_score !== undefined && String(p.live_score).trim() !== "";
      let liveHtml = `<span class="muted">—</span>`;
      if (isElim) {
        const scoreSub = hasLiveScore ? `<div class="matchup-sub">${p.live_score}</div>` : "";
        liveHtml = `<div><span class="site-badge neutral">${elimStatus}</span></div>${scoreSub}`;
      } else if (hasLiveOrder || hasLiveScore) {
        const parsedScore = parseLiveScore(p.live_score);
        const scoreColor =
          parsedScore !== null && parsedScore < 0
            ? "color: var(--accent);"
            : parsedScore !== null && parsedScore > 0
              ? "color: var(--text-muted);"
              : "";
        const scoreLabel = hasLiveScore ? p.live_score : "—";
        const rankLabel = p.live_pos ? p.live_pos : (hasLiveOrder ? `#${p.live_order}` : "");
        liveHtml = `<div style="font-weight: 600; ${scoreColor}">${scoreLabel}</div>${rankLabel ? `<div class="matchup-sub">${rankLabel}</div>` : ""}`;
      }

      const tourLabel = fmtTour(p.source_tour);
      const tourCls = p.source_tour && p.source_tour !== "PGA" ? "neutral" : "";
      const roundsText = p.rounds_sampled ? `${p.rounds_sampled} rds` : "";

      const hasSplits =
        p.sg_ott !== null && p.sg_ott !== undefined &&
        p.sg_app !== null && p.sg_app !== undefined &&
        p.sg_arg !== null && p.sg_arg !== undefined &&
        p.sg_putt !== null && p.sg_putt !== undefined;

      const splitsHtml = hasSplits
        ? `<span class="mono" style="font-size: 0.84rem;">${fmtSg(p.sg_ott)} / ${fmtSg(p.sg_app)} / ${fmtSg(p.sg_arg)} / ${fmtSg(p.sg_putt)}</span>`
        : `<span class="muted mono">—</span>`;

      const hasMove =
        hasOdds &&
        p.open_book_odds !== null &&
        p.open_book_odds !== undefined &&
        Number(p.book_odds) !== Number(p.open_book_odds);
      let moveHtml = "";
      if (hasMove) {
        const shortened = Number(p.book_odds) < Number(p.open_book_odds);
        const arrow = shortened ? "▾" : "▴";
        const color = shortened ? "var(--accent)" : "var(--rose)";
        const title = shortened
          ? `Shortened from ${fmtAmerican(p.open_book_odds)} open (steam)`
          : `Drifted from ${fmtAmerican(p.open_book_odds)} open`;
        moveHtml = ` <span style="font-size: 0.75rem; font-weight: 600; color: ${color};" title="${title}">${arrow} ${fmtAmerican(p.open_book_odds)}</span>`;
      }

      const isCard = Boolean(p.on_card);
      const cardBadge = isCard
        ? `<span class="edge-badge edge-strong" style="margin-left: 0.4rem; font-size: 0.72rem;" title="Qualified Weekly Card play (Quarter-Kelly ranked)">Card #${p.card_rank}</span>`
        : "";
      const cardSubHtml = isCard && p.card_stake_pct !== null && p.card_stake_pct !== undefined
        ? `<div class="matchup-sub" style="color: var(--accent); font-weight: 600;">Stake: ${Number(p.card_stake_pct).toFixed(2)}%</div>`
        : hasEv && evVal > 0 && p.ev_block_reason
          ? `<div class="matchup-sub" title="Filtered from Weekly Card by guardrails">Filtered: ${p.ev_block_reason}</div>`
          : `<div class="matchup-sub">Implied: ${fmtPct(p.market_implied_prob)}</div>`;

      return `
        <tr${isElim ? ` style="opacity: 0.62;"` : ""}>
          <td>
            <div class="matchup-cell">
              <span class="matchup-teams">
                ${p.name}
                ${cardBadge}
                ${isWinner ? `<span class="edge-badge edge-strong" style="margin-left: 0.4rem; font-size: 0.72rem;">Winner</span>` : ""}
              </span>
              <span class="matchup-sub">
                <span class="site-badge ${tourCls}">${tourLabel}</span>
                ${roundsText ? ` · ${roundsText}` : ""}
              </span>
            </div>
          </td>
          <td class="mono">${liveHtml}</td>
          <td class="mono">
            <div style="font-weight: 600;">${fmtSg(p.expected_sg)}</div>
            <div class="matchup-sub">LT ${fmtSg(p.long_term_sg)} · Form ${fmtSg(p.recent_form_sg)}</div>
          </td>
          <td>${splitsHtml}</td>
          <td class="mono">
            <div style="font-weight: 600;">${fmtPct(p.model_win_prob)}</div>
            <div class="matchup-sub">Fair ${fmtAmerican(p.fair_odds)}</div>
          </td>
          <td class="mono">
            ${
              hasOdds
                ? `<div>${fmtAmerican(p.book_odds)}${moveHtml}</div><div class="matchup-sub">Mkt No-Vig: ${fmtPct(p.market_devig_prob)}</div>`
                : `<span class="muted">—</span>`
            }
          </td>
          <td>
            ${
              hasEv
                ? `<span class="edge-badge mono ${evCls}">${evVal >= 0 ? "+" : ""}${evVal.toFixed(1)}% EV</span>${cardSubHtml}`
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
    if (th.dataset.sort === state.sortKey) {
      th.classList.add(state.sortDir === "asc" ? "sorted-asc" : "sorted-desc");
    }
  });
}

async function loadPredictions() {
  try {
    const resp = await fetch(`${DATA_BASE}/latest.json?t=${Date.now()}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const payload = await resp.json();
    state.payload = payload;
    state.players = payload.players || [];
    updateSummary(payload);
    updateSortHeaders();
    renderTable();
  } catch (err) {
    els.tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Unable to load PGA Tour predictions (${err.message}).</td></tr>`;
  }
}

els.searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  renderTable();
});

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
    if (state.sortKey === key) {
      state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
    } else {
      state.sortKey = key;
      state.sortDir = key === "name" || key === "book_odds" || key === "live_order" ? "asc" : "desc";
    }
    updateSortHeaders();
    renderTable();
  });
});

loadPredictions();
