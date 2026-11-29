/*
 * The status band and the header pill. Two sources:
 *   live     GET <statusUrl> (meritnama.online/api/status) every 30 seconds, straight from the
 *            visitor's browser: running, partly working (database down) or down (no answer);
 *   history  status.json on the status-data branch, written by GitHub every 10 minutes
 *            (.github/workflows/status.yml): 90 days of checks and the incidents.
 * When the live check fails but GitHub saw the site up in the last 15 minutes, the visitor's own
 * connection is the likelier problem, so the page says running, as GitHub saw it.
 */
(function () {
  "use strict";
  var cfg = window.MERITNAMA_CONFIG || {};
  var LIVE = cfg.statusUrl, HIST = cfg.statusHistoryUrl, SITE = (cfg.newSiteUrl || "https://meritnama.online/").replace(/\/$/, "");
  if (!LIVE) return;
  var $ = function (id) { return document.getElementById(id); };
  var live = null, liveAt = null, liveFailed = false, hist = null;

  var PK = 5 * 3600000;
  var pkDay = function (t) { return new Date(t + PK).toISOString().slice(0, 10); };
  var fmt = function (iso, withTime) {
    var d = new Date(iso);
    var o = { day: "numeric", month: "short", timeZone: "Asia/Karachi" };
    if (withTime) { o.hour = "2-digit"; o.minute = "2-digit"; o.hour12 = false; }
    return d.toLocaleString("en-GB", o).replace(",", " ·");
  };
  var dur = function (ms) {
    var m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60);
    return h ? h + " h " + String(m % 60).padStart(2, "0") + " min" : m + " min";
  };
  var ago = function (t) {
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    return s < 60 ? s + " s ago" : s < 3600 ? Math.round(s / 60) + " min ago" : Math.round(s / 3600) + " h ago";
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function fetchJson(url, ms) {
    var ctl = "AbortController" in window ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;
    return fetch(url, { cache: "no-store", signal: ctl ? ctl.signal : undefined }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r.json().then(function (j) { return { http: r.status, body: j }; }, function () { return { http: r.status, body: null }; });
    });
  }

  function checkLive() {
    return fetchJson(LIVE, 8000).then(function (r) {
      live = r.body ? Object.assign({ http: r.http }, r.body) : { http: r.http, status: "degraded" };
      if (r.http !== 200 && r.http !== 503) live = null, liveFailed = true; else liveFailed = false;
      liveAt = Date.now();
    }, function () { live = null; liveFailed = true; liveAt = Date.now(); }).then(render);
  }
  function checkHistory() {
    if (!HIST) return Promise.resolve();
    return fetchJson(HIST + "?t=" + Math.floor(Date.now() / 60000), 10000).then(function (r) { if (r.body) hist = r.body; }, function () {}).then(render);
  }

  /** up | partial | down | checking, and where it came from. */
  function state() {
    if (live) return { s: live.status === "ok" ? "up" : "partial", from: "live" };
    var last = hist && hist.last;
    if (liveFailed && last && last.state === "up" && Date.now() - Date.parse(last.at) < 15 * 60000) return { s: "up", from: "github" };
    if (liveFailed) return { s: "down", from: "live" };
    return { s: "checking", from: null };
  }
  function openIncident() {
    var inc = hist && hist.incidents && hist.incidents[0];
    return inc && !inc.end ? inc : null;
  }

  var TEXT = {
    up: ["Everything is running", "Merit lists, estimates, candidates and the calculator are all up.", "All systems running", "The new meritNAMA is live"],
    partial: ["Partly working", "The site answers but cannot reach its data right now. Lists may not load; it usually sorts itself out within minutes.", "Partly working", "meritNAMA is partly working"],
    down: ["meritNAMA is down right now", "The server is not answering. We know, and it is usually back within the hour. This page updates by itself.", "Down right now", "meritNAMA is down right now"],
    checking: ["Checking meritNAMA…", "Asking the site how it is.", "Checking…", "The new meritNAMA is live"],
  };

  var ICON = {
    up: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16.5 9.5"/>',
    partial: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
    down: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
    checking: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };

  function render() {
    var st = state(), t = TEXT[st.s], data = live || (hist && hist.last) || {};
    ["st-pill", "st-toast", "st-card"].forEach(function (id) { var e = $(id); if (e) e.setAttribute("data-state", st.s); });
    var pillText = $("st-pill-text"); if (pillText) pillText.textContent = t[2];
    var liveEl = $("st-live");
    if (liveEl) { liveEl.className = "live" + (st.s === "down" ? " down" : st.s === "partial" ? " partial" : ""); liveEl.lastChild.textContent = " " + t[3]; }
    $("st-title").textContent = t[0];
    var ic = document.querySelector("#st-toast .t-ic");
    if (ic) ic.innerHTML = ICON[st.s];
    var inc = openIncident(), body = t[1];
    if (st.s === "down" && inc) body = "The server stopped answering at " + fmt(inc.start, true).split(" · ").pop() + ". We know, and it is usually back within the hour. This page updates by itself.";
    if (st.s === "up" && st.from === "github") body = "Your browser could not reach the site just now, but GitHub's check " + ago(Date.parse(hist.last.at)) + " found it running. Try again in a moment.";
    $("st-text").textContent = body;
    var row = $("st-row");
    row.innerHTML = st.s === "up" || st.s === "partial"
      ? '<a class="small-btn" href="' + SITE + '/">Open meritNAMA</a>' + (data.lastPull ? '<span class="chip">Last data pull ' + esc(fmt(data.lastPull.at, true)) + "</span>" : "")
      : st.s === "down" ? '<span class="chip red"><i class="sdot down"></i>' + (inc ? "Down " + esc(dur(Date.now() - Date.parse(inc.start))) : "Not answering") + "</span>" : "";

    // Tiles.
    $("st-web").innerHTML = st.s === "down" ? '<i class="sdot down"></i>Not answering' : st.s === "checking" ? "…" : '<i class="sdot up"></i>Running';
    $("st-db").innerHTML = st.s === "down" ? "–" : data.database === "unreachable" || st.s === "partial" ? '<i class="sdot partial"></i>Unreachable' : st.s === "checking" ? "…" : '<i class="sdot up"></i>Healthy';
    $("st-pull").textContent = data.lastPull ? fmt(data.lastPull.at, true) : "–";
    $("st-pull-s").textContent = data.lastPull ? data.lastPull.what : "";
    $("st-next").textContent = data.next ? fmt(data.next.at) : "–";
    $("st-next-s").textContent = data.next ? data.next.title + (data.next.kind === "closes" ? " closes" : " opens") : "";
    $("st-checked").textContent = liveAt && live ? "checked " + ago(liveAt) : hist && hist.last ? "GitHub checked " + ago(Date.parse(hist.last.at)) : "checking…";

    // Offer: from the live status, else GitHub's last copy while it has not closed.
    var offer = data.offer && Date.parse(data.offer.closesAt) > Date.now() ? data.offer : null;
    var box = $("st-offer");
    box.hidden = !offer;
    if (offer) {
      $("st-offer-title").textContent = offer.name + " · " + offer.terms;
      $("st-offer-text").textContent = offer.pricePkr === 0 ? "Try meritNAMA free: send your email and you are in." : "Pay with Easypaisa, JazzCash or bank, enter the transaction ID, and you are in.";
      $("st-offer-go").href = SITE + (offer.href || "/sign-in");
      box.setAttribute("data-closes", offer.closesAt);
    }
    renderHistory();
  }

  function renderHistory() {
    var bars = $("st-bars");
    if (!bars) return;
    var days = (hist && hist.days) || {}, html = "", up = 0, total = 0, now = Date.now();
    for (var i = 89; i >= 0; i--) {
      var key = pkDay(now - i * 86400000), d = days[key];
      var n = d ? d.up + d.partial + d.down : 0;
      var cls = !n ? "n" : d.down === 0 && d.partial === 0 ? "" : (d.up + d.partial) / n >= 0.95 ? "a" : "r";
      if (n) { up += d.up + d.partial; total += n; }
      var title = key + (n ? ": " + Math.round(((d.up + d.partial) / n) * 1000) / 10 + "% up" : ": no checks");
      html += '<i class="' + cls + '" title="' + title + '"></i>';
    }
    bars.innerHTML = html;
    $("st-pct").textContent = total ? (Math.round((up / total) * 10000) / 100).toFixed(2) + "%" : "–";
    var list = $("st-incidents"), incs = (hist && hist.incidents) || [];
    if (!hist) return;
    list.innerHTML = incs.length ? incs.slice(0, 5).map(function (x) {
      var end = x.end ? Date.parse(x.end) : now;
      return '<div class="inc"><div class="inc-top"><b>' + (x.state === "partial" ? "Partly working: data unreachable" : "Site not answering") + '</b><span class="chip ' + (x.end ? "green" : "red") + '">' + (x.end ? "Resolved" : "Ongoing") + "</span></div>" +
        '<div class="meta"><span>' + esc(fmt(x.start)) + "</span><span>" + esc(fmt(x.start, true).split(" · ").pop()) + (x.end ? " – " + esc(fmt(x.end, true).split(" · ").pop()) : " – now") + "</span><span>" + esc(dur(end - Date.parse(x.start))) + "</span></div></div>";
    }).join("") : '<p class="st-empty">No incidents in the last 90 days.</p>';
  }

  // The offer's countdown.
  setInterval(function () {
    var box = $("st-offer"), c = box && box.getAttribute("data-closes");
    if (!c || box.hidden) return;
    var s = Math.max(0, Math.floor((Date.parse(c) - Date.now()) / 1000));
    var set = function (id, v, l) { var e = $(id); if (e) e.innerHTML = v + "<small>" + l + "</small>"; };
    set("cd-d", Math.floor(s / 86400), "DAYS"); set("cd-h", String(Math.floor((s % 86400) / 3600)).padStart(2, "0"), "HRS");
    set("cd-m", String(Math.floor((s % 3600) / 60)).padStart(2, "0"), "MIN"); set("cd-s", String(s % 60).padStart(2, "0"), "SEC");
    if (s === 0) render();
  }, 1000);
  setInterval(function () { var e = $("st-checked"); if (e && liveAt && live) e.textContent = "checked " + ago(liveAt); }, 5000);

  checkHistory().then(checkLive);
  setInterval(checkLive, 30000);
  setInterval(checkHistory, 5 * 60000);
})();
