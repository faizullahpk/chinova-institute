/* ════════════════════════════════════════════════════════════════════
   Chinova Institute · app.js  (shared by index.html + founder.html)
   Theme switcher + living canvas background + interactions
   ════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var DESKTOP = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  var REDUCED = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  var isMobile = function () { return window.innerWidth < 760; };

  /* ─────────────── Theme data ─────────────── */
  var THEMES = [
    { id: "imperial",  name: "Imperial Red", zh: "宫廷红 · gold lanterns",  sw: ["#A4161A", "#D4A017", "#13213d"] },
    { id: "jade",      name: "Jade Garden",  zh: "翡翠 · bamboo drift",     sw: ["#1f7a5a", "#C9A227", "#0f3a2c"] },
    { id: "ink",       name: "Ink Wash",     zh: "水墨 · plum blossom",     sw: ["#34507e", "#C0A04A", "#1a2230"] },
    { id: "porcelain", name: "Blue Porcelain", zh: "青花 · cloud & wave",   sw: ["#1f5fa8", "#C9A227", "#123257"] },
    { id: "dynasty",   name: "Gold Dynasty", zh: "鎏金 · night & embers",   sw: ["#E6B844", "#C8352B", "#0c0b0f"] }
  ];

  // decorative palette per theme for the canvas
  var MOTIF = {
    imperial:  { wash: ["#FBF6EC", "#F1E7D2"], cloud: "212,160,23", clA: .10, lantern: ["#A4161A", "#D4A017"], leaf: null, petal: null, mote: "212,160,23", up: true },
    jade:      { wash: ["#F4F7F1", "#E2EEE4"], cloud: "255,255,255", clA: .42, lantern: null, leaf: ["#2f8f63", "#5aa57c"], petal: null, mote: "31,122,90", up: false },
    ink:       { wash: ["#F2F3F5", "#E3E6EC"], cloud: "120,135,160", clA: .22, lantern: null, leaf: null, petal: ["#d79aa6", "#ffffff"], mote: "120,135,160", up: false, moon: true },
    porcelain: { wash: ["#F3F7FC", "#DEEAF6"], cloud: "31,95,168", clA: .16, lantern: null, leaf: null, petal: ["#ffffff", "#cfe0f2"], mote: "31,95,168", up: false },
    dynasty:   { wash: ["#141318", "#0E0D12"], cloud: "230,184,68", clA: .07, lantern: ["#7c1f19", "#E6B844"], leaf: null, petal: null, mote: "230,184,68", up: true, dark: true }
  };

  function saveTheme(id) { try { localStorage.setItem("chinova-theme", id); } catch (e) {} }
  function loadTheme() { try { return localStorage.getItem("chinova-theme"); } catch (e) { return null; } }

  /* ─────────────── Canvas background ─────────────── */
  var canvas = document.getElementById("bg");
  var ctx = canvas ? canvas.getContext("2d") : null;
  var W = 0, H = 0, DPR = 1, parts = [], wash = null, motif = MOTIF.imperial, rafId = null, last = 0;

  function rgba(rgb, a) { return "rgba(" + rgb + "," + a + ")"; }

  function sizeCanvas() {
    if (!canvas) return;
    W = window.innerWidth; H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, isMobile() ? 1.5 : 2);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    wash = ctx.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, motif.wash[0]);
    wash.addColorStop(1, motif.wash[1]);
  }

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function makeParticles() {
    parts = [];
    var area = Math.max(.45, Math.min(1, (W * H) / (1280 * 800)));
    var m = isMobile() ? .55 : 1;
    var f = area * m;
    function push(n, fn) { n = Math.round(n * f); for (var i = 0; i < n; i++) parts.push(fn()); }

    // clouds (drift sideways)
    push(5, function () {
      var dir = Math.random() < .5 ? 1 : -1;
      return { t: "cloud", x: rnd(0, W), y: rnd(H * .05, H * .7), s: rnd(34, 70), vx: dir * rnd(.05, .14), vy: rnd(-.02, .02), a: motif.clA * rnd(.7, 1.2) };
    });
    // lanterns (rise) — only some themes
    if (motif.lantern) push(4, function () {
      return { t: "lantern", x: rnd(0, W), y: rnd(0, H), s: rnd(11, 20), vx: rnd(-.05, .05), vy: -rnd(.12, .26), sway: rnd(0, 6.28), sw: rnd(.006, .014), a: rnd(.5, .85) };
    });
    // falling leaves
    if (motif.leaf) push(15, function () {
      return { t: "leaf", x: rnd(0, W), y: rnd(-H, H), s: rnd(7, 13), vx: rnd(-.25, -.05), vy: rnd(.35, .8), rot: rnd(0, 6.28), vr: rnd(-.02, .02), c: motif.leaf[Math.floor(Math.random() * motif.leaf.length)], a: rnd(.5, .85) };
    });
    // falling petals
    if (motif.petal) push(15, function () {
      return { t: "petal", x: rnd(0, W), y: rnd(-H, H), s: rnd(5, 10), vx: rnd(-.3, -.05), vy: rnd(.3, .7), rot: rnd(0, 6.28), vr: rnd(-.03, .03), c: motif.petal[Math.floor(Math.random() * motif.petal.length)], a: rnd(.55, .9) };
    });
    // motes (rise/float)
    push(12, function () {
      return { t: "mote", x: rnd(0, W), y: rnd(0, H), s: rnd(1, 2.6), vx: rnd(-.06, .06), vy: -rnd(.08, .22), a: rnd(.25, .6), tw: rnd(0, 6.28), tws: rnd(.02, .05) };
    });
  }

  function drawCloud(p) {
    ctx.globalAlpha = p.a; ctx.fillStyle = rgba(motif.cloud, 1);
    var s = p.s;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s * .6, 0, 7);
    ctx.arc(p.x + s * .72, p.y + s * .12, s * .46, 0, 7);
    ctx.arc(p.x - s * .72, p.y + s * .12, s * .46, 0, 7);
    ctx.arc(p.x + s * .3, p.y + s * .26, s * .5, 0, 7);
    ctx.arc(p.x - s * .3, p.y + s * .26, s * .5, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  function drawLantern(p) {
    var x = p.x + Math.sin(p.sway) * 8, y = p.y, s = p.s, body = motif.lantern[0], gold = motif.lantern[1];
    ctx.globalAlpha = p.a;
    ctx.strokeStyle = gold; ctx.lineWidth = Math.max(1, s * .06);
    ctx.beginPath(); ctx.moveTo(x, y - s * 1.15); ctx.lineTo(x, y - s * .82); ctx.stroke();
    ctx.fillStyle = gold;
    ctx.fillRect(x - s * .36, y - s * .84, s * .72, s * .16);
    ctx.fillRect(x - s * .36, y + s * .68, s * .72, s * .16);
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(x, y, s * .62, s * .8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,221,150,.55)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y - s * .72); ctx.lineTo(x, y + s * .72); ctx.stroke();
    ctx.strokeStyle = gold;
    ctx.beginPath(); ctx.moveTo(x, y + s * .84); ctx.lineTo(x, y + s * 1.2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function drawLeaf(p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
    var s = p.s;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * .42, 0, 0, s);
    ctx.quadraticCurveTo(-s * .42, 0, 0, -s);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = .7;
    ctx.beginPath(); ctx.moveTo(0, -s * .8); ctx.lineTo(0, s * .8); ctx.stroke();
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawPetal(p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
    var s = p.s;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * .8, -s * .25, 0, s);
    ctx.quadraticCurveTo(-s * .8, -s * .25, 0, -s);
    ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawMote(p) {
    var a = p.a * (.6 + .4 * Math.sin(p.tw));
    ctx.globalAlpha = a; ctx.fillStyle = rgba(motif.mote, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill();
    ctx.globalAlpha = a * .35;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 2.4, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function drawMoon() {
    var x = W - Math.min(160, W * .18), y = Math.min(130, H * .16), r = 44;
    ctx.globalAlpha = .5; ctx.fillStyle = "rgba(245,245,235,1)";
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = motif.wash[0];
    ctx.beginPath(); ctx.arc(x + r * .42, y - r * .2, r * .92, 0, 7); ctx.fill();
  }

  function step(p) {
    p.x += p.vx; p.y += p.vy;
    if (p.t === "leaf" || p.t === "petal") { p.rot += p.vr; }
    if (p.t === "lantern") { p.sway += p.sw; }
    if (p.t === "mote") { p.tw += p.tws; }
    // wrap / respawn
    var pad = 80;
    if (p.x < -pad) p.x = W + pad; else if (p.x > W + pad) p.x = -pad;
    if (p.vy < 0 && p.y < -pad) { p.y = H + pad; p.x = rnd(0, W); }
    else if (p.vy >= 0 && p.y > H + pad) { p.y = -pad; p.x = rnd(0, W); }
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = wash; ctx.fillRect(0, 0, W, H);
    if (motif.moon) drawMoon();
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.t === "cloud") drawCloud(p);
      else if (p.t === "lantern") drawLantern(p);
      else if (p.t === "leaf") drawLeaf(p);
      else if (p.t === "petal") drawPetal(p);
      else drawMote(p);
    }
  }

  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    if (isMobile()) { if (ts - last < 33) return; last = ts; }   // ~30fps on phones
    for (var i = 0; i < parts.length; i++) step(parts[i]);
    render();
  }

  function startBg() {
    if (!ctx) return;
    sizeCanvas(); makeParticles();
    if (REDUCED) { render(); return; }              // static frame, no animation
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  document.addEventListener("visibilitychange", function () {
    if (!ctx || REDUCED) return;
    if (document.hidden) { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }
    else if (!rafId) { rafId = requestAnimationFrame(loop); }
  });

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(startBg, 200); });

  /* ─────────────── Apply theme ─────────────── */
  function applyTheme(id, persist) {
    if (!MOTIF[id]) id = "imperial";
    document.documentElement.dataset.theme = id;
    motif = MOTIF[id];
    if (persist) saveTheme(id);
    // refresh background visuals for the new palette
    if (ctx) { sizeCanvas(); makeParticles(); if (REDUCED) render(); }
    // update panel state
    var opts = document.querySelectorAll(".theme-opt");
    for (var i = 0; i < opts.length; i++) opts[i].setAttribute("aria-checked", opts[i].dataset.id === id ? "true" : "false");
  }

  /* ─────────────── Theme switcher UI ─────────────── */
  function buildSwitcher() {
    var fab = document.getElementById("themeFab");
    var panel = document.getElementById("themePanel");
    if (!fab || !panel) return;
    var html = '<h5>Choose a theme</h5><div class="tp-sub">Each one brings its own living backdrop.</div>';
    THEMES.forEach(function (t) {
      html += '<button class="theme-opt" role="radio" aria-checked="false" data-id="' + t.id + '">' +
        '<span class="sw" style="background:linear-gradient(135deg,' + t.sw[0] + ' 0 50%,' + t.sw[1] + ' 50% 100%)"></span>' +
        '<span><span class="nm">' + t.name + '</span><br><span class="zh">' + t.zh + '</span></span>' +
        '<span class="chk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M20 6L9 17l-5-5"/></svg></span>' +
        '</button>';
    });
    panel.innerHTML = html;
    panel.querySelectorAll(".theme-opt").forEach(function (b) {
      b.addEventListener("click", function () { applyTheme(b.dataset.id, true); });
    });
    function toggle(open) {
      panel.classList.toggle("open", open);
      fab.setAttribute("aria-expanded", open ? "true" : "false");
    }
    fab.addEventListener("click", function (e) { e.stopPropagation(); toggle(!panel.classList.contains("open")); });
    document.addEventListener("click", function (e) {
      if (panel.classList.contains("open") && !panel.contains(e.target) && e.target !== fab) toggle(false);
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") toggle(false); });
  }

  /* ─────────────── Generic interactions ─────────────── */
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }

  ready(function () {
    // theme first (no flash)
    buildSwitcher();
    applyTheme(loadTheme() || document.documentElement.dataset.theme || "imperial", false);
    startBg();

    // year
    var yr = document.getElementById("yr"); if (yr) yr.textContent = new Date().getFullYear();

    // header shadow + back to top + scroll progress
    var hdr = document.querySelector(".hdr");
    var totop = document.getElementById("totop");
    var bar = document.getElementById("scrollBar");
    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      if (hdr) hdr.classList.toggle("scrolled", y > 12);
      if (totop) totop.classList.toggle("show", y > 600);
      if (bar) { var h = document.documentElement.scrollHeight - window.innerHeight; bar.style.width = (h > 0 ? (y / h * 100) : 0) + "%"; }
    }
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    if (totop) totop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

    // mobile menu
    var mm = document.getElementById("mobileMenu"), ov = document.getElementById("mmOverlay"), hamb = document.getElementById("hamb");
    function closeM() { if (mm) mm.classList.remove("open"); if (ov) ov.classList.remove("open"); if (hamb) hamb.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; }
    function openM() { if (mm) mm.classList.add("open"); if (ov) ov.classList.add("open"); if (hamb) hamb.setAttribute("aria-expanded", "true"); document.body.style.overflow = "hidden"; }
    if (hamb) hamb.addEventListener("click", openM);
    var closeBtn = document.getElementById("closeMenu"); if (closeBtn) closeBtn.addEventListener("click", closeM);
    if (ov) ov.addEventListener("click", closeM);
    if (mm) mm.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeM); });

    // reveal on scroll
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll(".reveal:not(.in)").forEach(function (el) { io.observe(el); });

    // flip deck (index only)
    var deck = document.getElementById("deck");
    if (deck) {
      var phrases = [
        { zh: "你好", py: "Nǐ hǎo", en: "Hello", tag: "greeting" },
        { zh: "谢谢", py: "Xièxiè", en: "Thank you", tag: "polite" },
        { zh: "再见", py: "Zàijiàn", en: "Goodbye", tag: "greeting" },
        { zh: "加油", py: "Jiāyóu", en: "You can do it!", tag: "cheer" },
        { zh: "老师", py: "Lǎoshī", en: "Teacher", tag: "people" },
        { zh: "朋友", py: "Péngyǒu", en: "Friend", tag: "people" },
        { zh: "学习", py: "Xuéxí", en: "To study / learn", tag: "verb" },
        { zh: "中国", py: "Zhōngguó", en: "China", tag: "place" }
      ];
      phrases.forEach(function (p, i) {
        var card = document.createElement("div");
        card.className = "flip reveal" + (i % 2 ? " d2" : "");
        card.setAttribute("tabindex", "0"); card.setAttribute("role", "button");
        card.setAttribute("aria-label", p.en + " — tap to reveal pronunciation");
        card.innerHTML =
          '<div class="flip-in">' +
            '<div class="face front"><span class="corner">' + p.tag + '</span><span class="zh">' + p.zh + '</span><span class="lbl">tap to hear it</span></div>' +
            '<div class="face back"><span class="py">' + p.py + '</span><span class="en">' + p.en + '</span><span class="small">' + p.zh + '</span></div>' +
          '</div>';
        function tog() { card.classList.toggle("flipped"); }
        card.addEventListener("click", tog);
        card.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); tog(); } });
        deck.appendChild(card); io.observe(card);
      });
    }

    // contact -> WhatsApp compose (index only)
    var waSend = document.getElementById("waSend");
    if (waSend) {
      waSend.addEventListener("click", function () {
        var name = (document.getElementById("cName").value || "").trim();
        var need = document.getElementById("cNeed").value;
        var msg = (document.getElementById("cMsg").value || "").trim();
        var text = "Assalam o Alaikum Chinova Institute!";
        if (name) text += " My name is " + name + ".";
        text += " I am interested in: " + need + ".";
        if (msg) text += " " + msg;
        window.open("https://wa.me/923140688242?text=" + encodeURIComponent(text), "_blank", "noopener");
      });
    }

    // desktop-only: tilt + magnetic + click ripple
    if (DESKTOP && !REDUCED) {
      document.querySelectorAll(".course,.feat-c,.card,.connect,.svc,.hero-card,.focus-card").forEach(function (card) {
        card.addEventListener("pointermove", function (e) {
          var r = card.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
          card.style.transform = "perspective(900px) rotateY(" + (px * 6.5) + "deg) rotateX(" + (-py * 6.5) + "deg) translateY(-4px)";
        });
        card.addEventListener("pointerleave", function () { card.style.transform = ""; });
      });
      document.querySelectorAll(".btn-gold,.btn-red").forEach(function (b) {
        b.addEventListener("pointermove", function (e) {
          var r = b.getBoundingClientRect();
          b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .12) + "px," + ((e.clientY - r.top - r.height / 2) * .22) + "px)";
        });
        b.addEventListener("pointerleave", function () { b.style.transform = ""; });
      });
      document.addEventListener("click", function (e) {
        var t = e.target;
        if (t.closest && (t.closest("a,button,.flip,.theme-opt"))) return;
        var r = document.createElement("span"); r.className = "ripple";
        r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
        document.body.appendChild(r); setTimeout(function () { r.remove(); }, 650);
      });
    }
  });
})();
