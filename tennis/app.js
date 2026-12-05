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

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function surfacePill(surf, indoor) {
  const colors = {
    Hard: "background: rgba(59,130,246,0.14); color: #2563eb;",
    Clay: "background: rgba(234,88,12,0.14); color: #c2410c;",
    Grass: "background: rgba(22,163,74,0.14); color: #15803d;",
  };
  const label = surf === "Hard" && indoor ? "Hard (I)" : surf;
  return `<span style="display:inline-block;padding:0.1rem 0.45rem;border-radius:999px;font-size:0.72rem;font-weight:600;${colors[surf] || ""}">${escapeHtml(label)}</span>`;
}

function renderFlags(flags) {
  if (!flags || !flags.length) return "";
  return flags
    .map(
      (f) =>
        `<span style="display:inline-block;margin-left:0.35rem;padding:0.05rem 0.35rem;border-radius:4px;font-size:0.7rem;background:rgba(220,38,38,0.12);color:#b91c1c;">${escapeHtml(f)}</span>`
    )
    .join("");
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
  els.updatedText.textContent = payload.updated_at ? `Updated ${payload.updated_at}` : "";
  els.statTotal.textContent = matches.length;
  els.statTours.textContent = `ATP ${counts.atp ?? 0} · WTA ${counts.wta ?? 0}`;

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
    if (state.filter === "ev" && !(m.best_ev !== null && m.best_ev >= 0.025)) return false;
    if (q) {
      const hay = `${m.player_a} ${m.player_b} ${m.tournament} ${m.surface} ${m.tour}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  rows.sort((a, b) => {
    const va = a[state.sortKey] ?? -999;
    const vb = b[state.sortKey] ?? -999;
    return state.sortDir === "desc" ? vb - va : va - vb;
  });

  if (!rows.length) {
    els.tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No matches match the current filter.</td></tr>`;
    return;
  }

  els.tbody.innerHTML = rows
    .map((m) => {
      const aBold = m.fav_side === "A" ? "font-weight:600;" : "";
      const bBold = m.fav_side === "B" ? "font-weight:600;" : "";
      const mktCell =
        m.ml_a !== null && m.ml_a !== undefined
          ? `<div class="mono" style="font-size:0.85rem;">${fmtMl(m.ml_a)} / ${fmtMl(m.ml_b)}</div>` +
            (m.best_ev > 0
              ? `<div class="mono" style="font-size:0.78rem;color:#15803d;font-weight:600;">${escapeHtml(m.best_bet_player)}: +${(m.best_ev * 100).toFixed(1)}% EV (¼K ${(m.best_kelly * 100).toFixed(1)}%)</div>`
              : `<div style="font-size:0.76rem;color:var(--text-muted);">No +EV edge</div>`)
          : `<div style="font-size:0.8rem;color:var(--text-muted);">Fair odds only</div>`;

      const statusMeta = m.score
        ? `<div class="mono" style="font-size:0.82rem;font-weight:600;">${escapeHtml(m.score)}</div><div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(m.status_detail || m.status)}</div>`
        : `<div style="font-size:0.82rem;font-weight:500;">${escapeHtml(m.status)}</div><div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(m.match_date)} · Bo${m.best_of}</div>`;

      return `
        <tr>
          <td>
            <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:0.2rem;">
              <strong>${escapeHtml(m.tour)}</strong> · ${escapeHtml(m.tournament)} · ${escapeHtml(m.round)} ${surfacePill(m.surface, m.indoor)}
            </div>
            <div style="${aBold}">${escapeHtml(m.player_a)} ${m.rank_a ? `<span style="color:var(--text-muted);font-size:0.78rem;">(#${m.rank_a})</span>` : ""}${renderFlags(m.flags_a)}</div>
            <div style="${bBold}">${escapeHtml(m.player_b)} ${m.rank_b ? `<span style="color:var(--text-muted);font-size:0.78rem;">(#${m.rank_b})</span>` : ""}${renderFlags(m.flags_b)}</div>
          </td>
          <td>${statusMeta}</td>
          <td class="mono" style="font-size:0.85rem;">
            <div>${m.surf_elo_a ?? "—"}</div>
            <div>${m.surf_elo_b ?? "—"}</div>
          </td>
          <td class="mono" style="font-size:0.85rem;">
            <div>${fmtPct(m.markov_prob_a)} <span style="color:var(--text-muted);font-size:0.75rem;">(${m.spw_proj_a}%)</span></div>
            <div>${fmtPct(1 - (m.markov_prob_a ?? 0.5))} <span style="color:var(--text-muted);font-size:0.75rem;">(${m.spw_proj_b}%)</span></div>
          </td>
          <td class="mono" style="font-size:0.85rem;">
            <div style="${aBold}">${fmtPct(m.win_prob_a)} (${fmtMl(m.fair_ml_a)})</div>
            <div style="${bBold}">${fmtPct(m.win_prob_b)} (${fmtMl(m.fair_ml_b)})</div>
          </td>
          <td>${mktCell}</td>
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
      state.sortDir = "desc";
    }
    renderTable();
  });
});

init();
