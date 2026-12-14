const DATA_BASE =
  window.location.hostname === "cbartok.github.io"
    ? "/sports_models/data/tennis"
    : "https://cbartok.github.io/sports_models/data/tennis";

const state = {
  matches: [],
  search: "",
  filter: "all",
  sortKey: "fav_prob",
  sortDir: "desc",
};

const els = {
  slateText: document.getElementById("slate-text"),
  updatedText: document.getElementById("updated-text"),
  statTotal: document.getElementById("stat-total"),
  statTours: document.getElementById("stat-tours"),
  statTourneys: document.getElementById("stat-tourneys"),
  statSurfaces: document.getElementById("stat-surfaces"),
  statTop: document.getElementById("stat-top"),
  statTopMatchup: document.getElementById("stat-top-matchup"),
  searchInput: document.getElementById("player-search"),
  pillBtns: document.querySelectorAll(".pill-btn"),
  tbody: document.getElementById("predictions-body"),
  headers: document.querySelectorAll("thead th.sortable"),
};

function fmtPct(val) {
  if (val === null || val === undefined) return "—";
  return `${(Number(val) * 100).toFixed(1)}%`;
}

function fmtMl(val) {
  if (val === null || val === undefined) return "—";
  const n = Number(val);
  return n > 0 ? `+${n}` : `${n}`;
}

function fmtElo(val) {
  if (val === null || val === undefined) return "—";
  return Math.round(Number(val)).toString();
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function surfacePill(surf, indoor) {
  const colors = {
    Hard: "background: rgba(59,130,246,0.12); color: #2563eb;",
    Clay: "background: rgba(234,88,12,0.12); color: #c2410c;",
    Grass: "background: rgba(22,163,74,0.12); color: #15803d;",
  };
  const label = surf === "Hard" && indoor ? "Indoor Hard" : surf;
  return `<span style="display:inline-block;padding:0.08rem 0.42rem;border-radius:999px;font-size:0.7rem;font-weight:600;${colors[surf] || ""}">${escapeHtml(label)}</span>`;
}

function updateSummary(payload) {
  if (window.renderSeasonBanner) {
    window.renderSeasonBanner("tennis", {
      slate_date: payload.slate_date,
      games: payload.matches || [],
    });
  }
  const matches = payload.matches || [];
  const counts = payload.counts || {};
  els.slateText.textContent = payload.slate_date ? `Slate: ${payload.slate_date}` : "";
  const updated = payload.scores_updated_at || payload.updated_at;
  els.updatedText.textContent = updated ? `Updated ${updated}` : "";
  els.statTotal.textContent = matches.length;
  els.statTours.textContent = `ATP ${counts.atp ?? 0} · WTA ${counts.wta ?? 0}`;

  const tourneys = [...new Set(matches.map((m) => m.tournament).filter(Boolean))];
  const surfaces = [...new Set(matches.map((m) => m.surface).filter(Boolean))];
  els.statTourneys.textContent = tourneys.length;
  els.statSurfaces.textContent = surfaces.length ? surfaces.join(" · ") : "—";

  const withEv = matches.filter((m) => m.best_ev !== null && m.best_ev !== undefined && m.best_ev > 0);
  if (withEv.length) {
    withEv.sort((a, b) => b.best_ev - a.best_ev);
    const top = withEv[0];
    els.statTop.textContent = `+${(top.best_ev * 100).toFixed(1)}% EV`;
    els.statTopMatchup.textContent = `${top.best_bet_player} (${top.tournament})`;
  } else if (matches.length) {
    const top = [...matches].sort((a, b) => (b.fav_prob || 0) - (a.fav_prob || 0))[0];
    els.statTop.textContent = fmtPct(top.fav_prob);
    els.statTopMatchup.textContent = `${top.fav_player} (${top.tournament})`;
  } else {
    els.statTop.textContent = "—";
    els.statTopMatchup.textContent = "No active slate";
  }
}

function renderTable() {
  const q = state.search.trim().toLowerCase();
  let rows = state.matches.filter((m) => {
    if (state.filter === "atp" && m.tour !== "ATP") return false;
    if (state.filter === "wta" && m.tour !== "WTA") return false;
    if (state.filter === "preview" && m.status !== "Preview") return false;
    if (state.filter === "odds" && (m.ml_a === null || m.ml_a === undefined)) return false;
    if (q) {
      const hay = `${m.player_a} ${m.player_b} ${m.tournament} ${m.surface} ${m.tour}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  rows.sort((a, b) => {
    if (state.sortKey === "start_time") {
      const ta = a.start_time ? Date.parse(a.start_time) : Number.MAX_SAFE_INTEGER;
      const tb = b.start_time ? Date.parse(b.start_time) : Number.MAX_SAFE_INTEGER;
      const va = Number.isFinite(ta) ? ta : Number.MAX_SAFE_INTEGER;
      const vb = Number.isFinite(tb) ? tb : Number.MAX_SAFE_INTEGER;
      return state.sortDir === "asc" ? va - vb : vb - va;
    }
    const va = a[state.sortKey] ?? -999;
    const vb = b[state.sortKey] ?? -999;
    return state.sortDir === "desc" ? vb - va : va - vb;
  });

  if (!rows.length) {
    els.tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No matches found for the current filter.</td></tr>`;
    return;
  }

  function fmtStartPt(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    try {
      return d.toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }) + " PT";
    } catch {
      return "";
    }
  }

  els.tbody.innerHTML = rows
    .map((m) => {
      const aBold = m.fav_side === "A" ? "font-weight:600;" : "";
      const bBold = m.fav_side === "B" ? "font-weight:600;" : "";
      const rankA = m.rank_a ? ` <span style="color:var(--text-muted);font-size:0.78rem;">(#${m.rank_a})</span>` : "";
      const rankB = m.rank_b ? ` <span style="color:var(--text-muted);font-size:0.78rem;">(#${m.rank_b})</span>` : "";

      const isFinal = m.status === "Final" && (m.winner_side === "A" || m.winner_side === "B");
      const winCheckA = isFinal && m.winner_side === "A" ? ` <span style="color:#15803d;font-weight:700;" title="Winner">✓</span>` : "";
      const winCheckB = isFinal && m.winner_side === "B" ? ` <span style="color:#15803d;font-weight:700;" title="Winner">✓</span>` : "";

      const hasOdds = m.ml_a !== null && m.ml_a !== undefined;
      const mlCell = hasOdds
        ? `<div class="mono" style="font-size:0.86rem;"><div>${fmtMl(m.ml_a)}</div><div>${fmtMl(m.ml_b)}</div></div>`
        : `<span style="color:var(--text-muted);">—</span>`;

      let pickCell = `<span style="color:var(--text-muted);">—</span>`;
      if (hasOdds) {
        if (m.best_ev !== null && m.best_ev !== undefined && m.best_ev > 0 && m.best_bet_player) {
          const pickMl = m.best_bet_side === "A" ? m.ml_a : m.ml_b;
          let resBadge = "";
          if (isFinal) {
            const won = m.best_bet_side === m.winner_side;
            resBadge = won
              ? ` <span style="display:inline-block;padding:0.05rem 0.35rem;border-radius:4px;font-size:0.7rem;font-weight:700;background:rgba(22,163,74,0.15);color:#15803d;">W</span>`
              : ` <span style="display:inline-block;padding:0.05rem 0.35rem;border-radius:4px;font-size:0.7rem;font-weight:700;background:rgba(220,38,38,0.14);color:#b91c1c;">L</span>`;
          }
          const pickColor = isFinal && m.best_bet_side !== m.winner_side ? "#b91c1c" : "#15803d";
          pickCell = `
            <div style="font-weight:600;color:${pickColor};font-size:0.86rem;">${escapeHtml(m.best_bet_player)} <span class="mono">(${fmtMl(pickMl)})</span>${resBadge}</div>
            <div class="mono" style="font-size:0.76rem;color:${pickColor};">+${(m.best_ev * 100).toFixed(1)}% EV</div>
          `;
        } else {
          pickCell = `<span style="font-size:0.8rem;color:var(--text-muted);">No +EV edge</span>`;
        }
      }

      const startPt = fmtStartPt(m.start_time);
      const statusMeta = m.score
        ? `<div class="mono" style="font-size:0.84rem;font-weight:600;">${escapeHtml(m.score)}</div><div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(m.status_detail || m.status)}</div>`
        : `<div style="font-size:0.84rem;font-weight:500;">${escapeHtml(m.status === "Preview" ? "Scheduled" : m.status)}</div><div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(m.match_date)}${startPt ? ` · ${escapeHtml(startPt)}` : ""}${m.best_of === 5 ? " · Best of 5" : ""}</div>`;

      return `
        <tr>
          <td>
            <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:0.2rem;">
              <strong>${escapeHtml(m.tour)}</strong> · ${escapeHtml(m.tournament)} · ${escapeHtml(m.round)} ${surfacePill(m.surface, m.indoor)}
            </div>
            <div style="${aBold}">${escapeHtml(m.player_a)}${rankA}${winCheckA}</div>
            <div style="${bBold}">${escapeHtml(m.player_b)}${rankB}${winCheckB}</div>
          </td>
          <td>${statusMeta}</td>
          <td class="mono" style="font-size:0.86rem;">
            <div style="${aBold}">${fmtElo(m.surf_elo_a)}</div>
            <div style="${bBold}">${fmtElo(m.surf_elo_b)}</div>
          </td>
          <td class="mono" style="font-size:0.86rem;">
            <div style="${aBold}">${fmtPct(m.win_prob_a)} (${fmtMl(m.fair_ml_a)})</div>
            <div style="${bBold}">${fmtPct(m.win_prob_b)} (${fmtMl(m.fair_ml_b)})</div>
          </td>
          <td>${mlCell}</td>
          <td>${pickCell}</td>
        </tr>
      `;
    })
    .join("");
}

async function init() {
  try {
    const resp = await fetch(`${DATA_BASE}/latest.json?t=${Date.now()}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const payload = await resp.json();
    state.matches = payload.matches || [];
    updateSummary(payload);
    renderTable();
  } catch (err) {
    els.updatedText.textContent = "Unable to load latest slate";
    els.tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Could not load tennis predictions (${escapeHtml(err.message)}).</td></tr>`;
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
      state.sortDir = state.sortDir === "desc" ? "asc" : "desc";
    } else {
      state.sortKey = key;
      state.sortDir = key === "start_time" ? "asc" : "desc";
    }
    renderTable();
  });
});

init();
