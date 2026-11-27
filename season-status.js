(function () {
  const SPORTS = {
    cbb: { name: "NCAA Men's Basketball", months: [11, 12, 1, 2, 3, 4], returns: "November", schedule: "Daily · 7:13 AM PT" },
    cfb: { name: "NCAA FBS College Football", months: [8, 9, 10, 11, 12, 1], returns: "August", schedule: "Daily · 7:17 AM PT" },
    nfl: { name: "NFL Pro Football", months: [9, 10, 11, 12, 1, 2], returns: "September", schedule: "Daily · 7:21 AM PT" },
    mlb: { name: "MLB Baseball", months: [3, 4, 5, 6, 7, 8, 9, 10], returns: "March", schedule: "Every 30m · 7 AM–7:30 PM PT" },
  };

  function isInSeason(sportKey) {
    const cfg = SPORTS[sportKey];
    if (!cfg) return true;
    const month = new Date().getMonth() + 1;
    return cfg.months.includes(month);
  }

  function daysSince(dateStr) {
    if (!dateStr) return 0;
    const d = new Date(`${dateStr}T12:00:00`);
    if (Number.isNaN(d.getTime())) return 0;
    return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  }

  // Auto-update badges on /models/
  document.querySelectorAll("[data-sport-badge]").forEach((el) => {
    const key = el.dataset.sportBadge;
    const cfg = SPORTS[key];
    if (!cfg) return;
    if (isInSeason(key)) {
      el.className = "status-badge status-live";
      el.textContent = `In Season · ${cfg.schedule}`;
    } else {
      el.className = "status-badge status-planned";
      el.textContent = `Off-Season · Returns ${cfg.returns}`;
    }
  });

  // Render an off-season or stale-slate banner above the predictions table
  window.renderSeasonBanner = function (sportKey, payload) {
    const cfg = SPORTS[sportKey];
    const tableCard = document.querySelector(".table-card");
    if (!cfg || !tableCard) return;

    const existing = document.getElementById("season-status-banner");
    if (existing) existing.remove();

    const games = (payload && payload.games) || [];
    const slateDate = payload && payload.slate_date;
    const staleDays = daysSince(slateDate);
    const inSeason = isInSeason(sportKey);

    let msg = "";
    if (!inSeason) {
      msg = games.length
        ? `${cfg.name} is currently in the off-season (returns in ${cfg.returns}). Showing the most recent archived slate from ${slateDate} below.`
        : `${cfg.name} is currently in the off-season. Daily automated predictions resume in ${cfg.returns}.`;
    } else if (staleDays > 14 && slateDate) {
      msg = `Showing the most recent available slate from ${slateDate}. Next automated update runs at ${cfg.schedule}.`;
    } else if (games.length === 0) {
      msg = `No upcoming ${cfg.name} games are currently scheduled on this slate. Check back after the next automated update (${cfg.schedule}).`;
    }

    if (!msg) return;

    const banner = document.createElement("div");
    banner.id = "season-status-banner";
    banner.className = "card";
    banner.style.cssText =
      "margin-bottom: 1rem; padding: 0.9rem 1.15rem; border-left: 4px solid var(--text-muted); font-size: 0.92rem; color: var(--text-muted);";
    banner.innerHTML = `<strong style="color: var(--text);">${inSeason ? "Schedule Note:" : "Off-Season:"
git pull origin main

cat << 'EOF' > season-status.js
(function () {
  const SPORTS = {
    cbb: { name: "NCAA Men's Basketball", months: [11, 12, 1, 2, 3, 4], returns: "November", schedule: "Daily · 7:13 AM PT" },
    cfb: { name: "NCAA FBS College Football", months: [8, 9, 10, 11, 12, 1], returns: "August", schedule: "Daily · 7:17 AM PT" },
    nfl: { name: "NFL Pro Football", months: [9, 10, 11, 12, 1, 2], returns: "September", schedule: "Daily · 7:21 AM PT" },
    mlb: { name: "MLB Baseball", months: [3, 4, 5, 6, 7, 8, 9, 10], returns: "March", schedule: "Every 30m · 7 AM–7:30 PM PT" },
  };

  function isInSeason(sportKey) {
    const cfg = SPORTS[sportKey];
    if (!cfg) return true;
    const month = new Date().getMonth() + 1;
    return cfg.months.includes(month);
  }

  function daysSince(dateStr) {
    if (!dateStr) return 0;
    const d = new Date(`${dateStr}T12:00:00`);
    if (Number.isNaN(d.getTime())) return 0;
    return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  }

  // Auto-update badges on /models/
  document.querySelectorAll("[data-sport-badge]").forEach((el) => {
    const key = el.dataset.sportBadge;
    const cfg = SPORTS[key];
    if (!cfg) return;
    if (isInSeason(key)) {
      el.className = "status-badge status-live";
      el.textContent = `In Season · ${cfg.schedule}`;
    } else {
      el.className = "status-badge status-planned";
      el.textContent = `Off-Season · Returns ${cfg.returns}`;
    }
  });

  // Render an off-season or stale-slate banner above the predictions table
  window.renderSeasonBanner = function (sportKey, payload) {
    const cfg = SPORTS[sportKey];
    const tableCard = document.querySelector(".table-card");
    if (!cfg || !tableCard) return;

    const existing = document.getElementById("season-status-banner");
    if (existing) existing.remove();

    const games = (payload && payload.games) || [];
    const slateDate = payload && payload.slate_date;
    const staleDays = daysSince(slateDate);
    const inSeason = isInSeason(sportKey);

    let msg = "";
    if (!inSeason) {
      msg = games.length
        ? `${cfg.name} is currently in the off-season (returns in ${cfg.returns}). Showing the most recent archived slate from ${slateDate} below.`
        : `${cfg.name} is currently in the off-season. Daily automated predictions resume in ${cfg.returns}.`;
    } else if (staleDays > 14 && slateDate) {
      msg = `Showing the most recent available slate from ${slateDate}. Next automated update runs at ${cfg.schedule}.`;
    } else if (games.length === 0) {
      msg = `No upcoming ${cfg.name} games are currently scheduled on this slate. Check back after the next automated update (${cfg.schedule}).`;
    }

    if (!msg) return;

    const banner = document.createElement("div");
    banner.id = "season-status-banner";
    banner.className = "card";
    banner.style.cssText =
      "margin-bottom: 1rem; padding: 0.9rem 1.15rem; border-left: 4px solid var(--text-muted); font-size: 0.92rem; color: var(--text-muted);";
    banner.innerHTML = `<strong style="color: var(--text);">${inSeason ? "Schedule Note:" : "Off-Season:"}</strong> ${msg}`;
    tableCard.parentNode.insertBefore(banner, tableCard);
  };
})();
