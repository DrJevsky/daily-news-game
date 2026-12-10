// Toppliste for nyhetsspill.no, shared by every game. Talks to Supabase's REST API with plain fetch (no library).
// The database side is in supabase/leaderboard.sql. Until SUPABASE_URL and SUPABASE_KEY are filled in, nothing shows.
//
// Use in a game (see CLAUDE.md):
//   <script src="../leaderboard.js"></script>
//   Leaderboard.init({ game: '<slug>', format: n => fmt(n) + ' poeng' });  // once
//   Leaderboard.start();                                                  // when a round starts
//   Leaderboard.finish(score);                                            // in the game over function
(function () {
  'use strict';
  // Supabase → Project Settings → API. The publishable (or legacy "anon") key is meant to be public.
  var SUPABASE_URL = 'https://zvdessdvhgukrqigicyt.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_gw6mehvrf3rx_3EYLtEAwg_Q9vO1Mc1';

  var cfg = null, run = null, runP = null, lastScore = null, period = 'day', box = null, panel = null, posting = false;
  var on = !!(SUPABASE_URL && SUPABASE_KEY);

  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
    });
  }
  function player() {
    var p = store('nsPlayer');
    if (!p || !/^[0-9a-f-]{36}$/i.test(p)) { p = uuid(); store('nsPlayer', p); }
    return p;
  }
  function nick() { return store('nsNick') || ''; }

  function rpc(fn, body) {
    var h = { 'Content-Type': 'application/json', apikey: SUPABASE_KEY };
    if (/^eyJ/.test(SUPABASE_KEY)) h.Authorization = 'Bearer ' + SUPABASE_KEY; // legacy JWT anon key
    var ctl = window.AbortController ? new AbortController() : null;
    var t = ctl && setTimeout(function () { ctl.abort(); }, 8000);
    return fetch(SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: h, body: JSON.stringify(body), signal: ctl && ctl.signal
    }).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function fmt(n) { return cfg && cfg.format ? cfg.format(n) : Math.round(n).toLocaleString('nb-NO'); }
  // Keep typing in our inputs away from the game's own key handlers (space/Enter restart, arrows steer).
  function shield(el) {
    ['keydown', 'keyup', 'keypress'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }); });
  }

  var TROPHY = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="currentColor"/>' +
    '<path d="M7 5H4v2a4 4 0 0 0 4 4M17 5h3v2a4 4 0 0 1-4 4" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M10.5 13h3v4h-3zM8 18h8v3H8z" fill="currentColor"/></svg>';

  var CSS =
    '.lb{margin:10px auto 0;max-width:330px;width:100%;font-size:.9rem;line-height:1.3}' +
    '.lb form{display:flex;gap:6px}' +
    '.lb input{flex:1;min-width:0;min-height:44px;padding:0 14px;border-radius:999px;border:2px solid rgba(255,255,255,.3);background:rgba(0,0,0,.35);color:#fff;font:inherit;font-weight:600}' +
    '.lb input::placeholder{color:rgba(255,255,255,.55)}' +
    '.lb input:focus{outline:none;border-color:#fff}' +
    '.lb .lb-go{min-height:44px;padding:0 16px;border-radius:999px;border:0;background:#fff;color:#111;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap}' +
    '.lb .lb-go:disabled{opacity:.6;cursor:default}' +
    '.lb-line{display:flex;align-items:center;justify-content:center;gap:4px 10px;flex-wrap:wrap;min-height:44px}' +
    '.lb-line b{color:#ffd76a}' +
    '.lb-link{background:none;border:0;color:inherit;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:44px;padding:0 4px;display:inline-flex;align-items:center;gap:6px}' +
    '.lb-err{color:#ffb3a1;font-size:.82rem;margin-top:4px;min-height:1em}' +
    '.lb-hd{display:inline-flex;align-items:center;gap:6px;background:none;border:0;color:inherit;font:inherit;font-size:.92rem;font-weight:600;cursor:pointer;padding:8px 4px;min-height:44px;opacity:.85}' +
    '.lb-panel.hidden{display:none}' +
    '.lb-hd:hover,.lb-hd:focus-visible{opacity:1}' +
    '.lb-panel{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(3,8,14,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}' +
    '.lb-card{width:100%;max-width:360px;max-height:100%;overflow:auto;background:#f3eee2;color:#1d1a14;border-radius:14px;padding:16px 16px 12px;box-shadow:0 20px 50px rgba(0,0,0,.6);text-align:left}' +
    '.lb-top{display:flex;align-items:center;justify-content:space-between;gap:8px}' +
    '.lb-card h2{margin:0;font:800 1.45rem/1.1 "Source Serif 4",Georgia,serif;display:flex;align-items:center;gap:8px;color:#1d1a14;background:none;-webkit-text-fill-color:currentColor}' +
    '.lb-card h2 svg{color:#c08a00}' +
    '.lb-x{width:44px;height:44px;border-radius:50%;border:0;background:rgba(0,0,0,.07);color:#1d1a14;font-size:1.4rem;line-height:1;cursor:pointer}' +
    '.lb-tabs{display:flex;gap:6px;margin:12px 0 8px;background:rgba(0,0,0,.07);padding:4px;border-radius:999px}' +
    '.lb-tabs button{flex:1;min-height:38px;border:0;border-radius:999px;background:none;font:inherit;font-weight:700;color:#5f574a;cursor:pointer}' +
    '.lb-tabs button[aria-selected=true]{background:#fff;color:#1d1a14;box-shadow:0 1px 4px rgba(0,0,0,.15)}' +
    '.lb-list{list-style:none;margin:0;padding:0;font:600 .95rem system-ui,-apple-system,sans-serif}' +
    '.lb-list li{display:grid;grid-template-columns:2.2em 1fr auto;gap:8px;align-items:center;padding:8px 6px;border-bottom:1px solid #ddd5c3}' +
    '.lb-list li:last-child{border-bottom:0}' +
    '.lb-list .r{font-weight:800;color:#7a7262;text-align:right}' +
    '.lb-list .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.lb-list .s{font-variant-numeric:tabular-nums;font-weight:800}' +
    '.lb-list li.p1 .r{color:#c08a00}.lb-list li.p2 .r{color:#8a96a3}.lb-list li.p3 .r{color:#b0683a}' +
    '.lb-list li.me{background:#ffe9a8;border-radius:8px}' +
    '.lb-list li.gap{display:block;text-align:center;color:#7a7262;padding:2px;border:0}' +
    '.lb-empty{padding:18px 6px;color:#5f574a;text-align:center;font:500 .92rem/1.4 system-ui,sans-serif}' +
    '.lb-foot{margin:10px 0 0;font:500 .75rem/1.35 system-ui,sans-serif;color:#7a7262}' +
    '@container (max-height:620px){.lb{margin-top:6px;font-size:.84rem}.lb input,.lb .lb-go{min-height:40px}.lb-line{min-height:40px}}';

  function injectCss() {
    if (document.getElementById('lb-css')) return;
    var st = document.createElement('style'); st.id = 'lb-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  // ---------- game over: name + result line ----------
  function renderBox(state, data) {
    if (!box) return;
    var html = '';
    if (state === 'ask') {
      html = '<form class="lb-form" novalidate><input name="n" maxlength="16" autocomplete="nickname" enterkeyhint="send" placeholder="Kallenavn" aria-label="Kallenavn til topplisten" value="' + esc(nick()) + '">' +
        '<button class="lb-go" type="submit">Til topplisten</button></form><div class="lb-err" aria-live="polite">' + esc(data || '') + '</div>';
    } else if (state === 'busy') {
      html = '<div class="lb-line">Sender til topplisten …</div>';
    } else if (state === 'done') {
      var r = data;
      var lead = r.rank === 1 ? '<b>Nr. 1 i dag!</b>' : 'Nr. <b>' + r.rank + '</b> av ' + r.total + ' i dag';
      if (!r.improved) lead = 'Din beste i dag: <b>' + esc(fmt(r.best)) + '</b> (nr. ' + r.rank + ')';
      html = '<div class="lb-line"><span>' + lead + '</span><button class="lb-link" type="button" data-lb-open>' + TROPHY + 'Se topplisten</button></div>';
    } else if (state === 'view') {
      html = '<div class="lb-line"><span>' + esc(data || '') + '</span><button class="lb-link" type="button" data-lb-open>' + TROPHY + 'Se topplisten</button></div>';
    }
    box.innerHTML = html;
    var f = box.querySelector('form');
    if (f) {
      var inp = f.querySelector('input'); shield(inp);
      f.addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value.trim(); if (v) { store('nsNick', v); send(); } else inp.focus(); });
    }
    var o = box.querySelector('[data-lb-open]'); if (o) o.addEventListener('click', function () { open('day'); });
  }

  function send() {
    if (posting || lastScore == null) return;
    var name = nick();
    if (!name) { renderBox('ask'); return; }
    posting = true; renderBox('busy');
    var score = lastScore;
    (runP || Promise.resolve(null)).then(function (id) {
      if (!id) throw new Error('no run');
      return rpc('lb_submit', { p_run: id, p_player: player(), p_name: name, p_score: Math.max(0, Math.round(score)) });
    }).then(function (r) {
      posting = false;
      if (r && r.ok) { run = null; runP = null; lastScore = null; renderBox('done', r); return; }
      var why = r && r.reason;
      if (why === 'name') { store('nsNick', ''); renderBox('ask', 'Velg et annet kallenavn (2–16 tegn).'); return; }
      run = null; runP = null; lastScore = null;
      renderBox('view', why === 'score' ? 'Denne runden kunne ikke telles.' : 'Runden ble ikke registrert.');
    }).catch(function () {
      posting = false; run = null; runP = null; lastScore = null;
      renderBox('view', 'Fikk ikke kontakt med topplisten.');
    });
  }

  // ---------- the top list panel ----------
  function open(p) {
    if (!cfg) return;
    period = p || period;
    if (!panel) {
      panel = document.createElement('div'); panel.className = 'lb-panel hidden'; panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Toppliste');
      panel.addEventListener('click', function (e) { if (e.target === panel) close(); });
      panel.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') close(); });
      panel.addEventListener('keyup', function (e) { e.stopPropagation(); });
      (cfg.stage || document.body).appendChild(panel);
    }
    panel.innerHTML = '<div class="lb-card"><div class="lb-top"><h2>' + TROPHY + 'Toppliste</h2><button class="lb-x" type="button" aria-label="Lukk">×</button></div>' +
      '<div class="lb-tabs" role="tablist"><button type="button" role="tab" data-p="day" aria-selected="' + (period === 'day') + '">I dag</button>' +
      '<button type="button" role="tab" data-p="all" aria-selected="' + (period === 'all') + '">Alle tider</button></div>' +
      '<ol class="lb-list" aria-live="polite"><li class="gap">Henter …</li></ol>' +
      '<p class="lb-foot">Beste runde per spiller. «I dag» følger norsk dato.' + (nick() ? ' Du spiller som <b>' + esc(nick()) + '</b> <button class="lb-link" type="button" data-lb-rename style="min-height:0;padding:0;font-size:inherit">bytt navn</button>' : '') + '</p></div>';
    panel.classList.remove('hidden');
    panel.querySelector('.lb-x').addEventListener('click', close);
    panel.querySelectorAll('.lb-tabs button').forEach(function (b) { b.addEventListener('click', function () { open(b.getAttribute('data-p')); }); });
    var rn = panel.querySelector('[data-lb-rename]');
    if (rn) rn.addEventListener('click', function () { store('nsNick', ''); close(); if (lastScore != null) renderBox('ask'); });
    panel.querySelector('.lb-x').focus();
    var list = panel.querySelector('.lb-list');
    var asked = period;
    rpc('lb_top', { p_game: cfg.game, p_period: period, p_player: store('nsPlayer') || null, p_limit: 10 }).then(function (rows) {
      if (asked !== period || !panel) return;
      if (!rows || !rows.length) {
        list.innerHTML = '<li class="lb-empty" style="display:block;border:0">' + (period === 'day' ? 'Ingen på listen i dag ennå. Bli den første!' : 'Ingen på listen ennå.') + '</li>';
        return;
      }
      var html = '', prev = 0;
      rows.forEach(function (r, i) {
        if (i && r.rank > prev + 1 && r.me) html += '<li class="gap">⋯</li>';
        prev = r.rank;
        html += '<li class="' + (r.rank <= 3 ? 'p' + r.rank : '') + (r.me ? ' me' : '') + '"><span class="r">' + r.rank + '.</span>' +
          '<span class="n">' + esc(r.name) + (r.me ? ' (deg)' : '') + '</span><span class="s">' + esc(fmt(r.score)) + '</span></li>';
      });
      list.innerHTML = html;
    }).catch(function () {
      if (asked === period) list.innerHTML = '<li class="lb-empty" style="display:block;border:0">Fikk ikke hentet topplisten. Prøv igjen senere.</li>';
    });
  }
  function close() {
    if (!panel || panel.classList.contains('hidden')) return;
    panel.classList.add('hidden');
    var b = document.getElementById('againBtn'); if (b && b.offsetParent) b.focus();
  }

  window.Leaderboard = {
    enabled: on,
    init: function (opts) {
      if (!on) return;
      cfg = opts || {};
      cfg.stage = cfg.stage || document.getElementById('stage');
      injectCss();
      var end = document.getElementById(cfg.overlay || 'endOv');
      if (end) {
        box = document.createElement('div'); box.className = 'lb';
        var btns = end.querySelector('.btns'), fact = end.querySelector('.fact');
        end.insertBefore(box, fact || btns || null);
      }
      var hdr = document.querySelector('header');
      if (hdr && !hdr.querySelector('.lb-hd')) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'lb-hd'; b.innerHTML = TROPHY + 'Toppliste';
        b.addEventListener('click', function () { open('day'); });
        var date = hdr.querySelector('.date'); hdr.insertBefore(b, date || null);
      }
    },
    // Call when a round starts: asks the server for a run id so it can time the round.
    start: function () {
      if (!on || !cfg) return;
      close(); lastScore = null; posting = false;
      if (box) box.innerHTML = '';
      runP = rpc('lb_start_run', { p_game: cfg.game, p_player: player() }).then(function (id) { run = id; return id; }, function () { return null; });
    },
    // Call at game over with the final score (a whole number; higher is better).
    finish: function (score) {
      if (!on || !cfg || !runP) return;
      lastScore = score;
      if (nick()) send(); else renderBox('ask');
    },
    open: open,
    close: close
  };
})();
