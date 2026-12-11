(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------ music */
  const audio = $("#music");
  const musicBtn = $("#musicBtn");
  let wantMusic = true;

  const VOLUME = 0.8;
  let fadeTimer = null;
  let retried = false;

  // Fade with setInterval (not requestAnimationFrame: phones pause rAF in the
  // background, which used to leave the song playing at volume 0), and always
  // finish at full volume. iOS ignores .volume, which is fine.
  function fadeIn(ms = 1500) {
    clearInterval(fadeTimer);
    const t0 = Date.now();
    try { audio.volume = 0.15; } catch (_) {}
    fadeTimer = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      try { audio.volume = 0.15 + (VOLUME - 0.15) * k; } catch (_) {}
      if (k >= 1) clearInterval(fadeTimer);
    }, 50);
    setTimeout(() => { clearInterval(fadeTimer); try { audio.volume = VOLUME; } catch (_) {} }, ms + 300);
  }

  // If the browser blocks playback, start it on the guest's next tap anywhere.
  function playOnNextTouch() {
    const go = () => {
      ["pointerdown", "touchend", "keydown"].forEach((t) => removeEventListener(t, go, true));
      if (wantMusic && audio.paused) play();
    };
    ["pointerdown", "touchend", "keydown"].forEach((t) => addEventListener(t, go, { capture: true, passive: true }));
  }

  function play() {
    if (audio.readyState === 0 && audio.networkState === 3) audio.load(); // nothing loaded: try again
    let p;
    try { p = audio.play(); } catch (e) { p = Promise.reject(e); }
    if (!p || !p.then) { fadeIn(); return; }
    p.then(() => { retried = false; fadeIn(); }).catch((err) => {
      if (!wantMusic) return;
      if (err && err.name === "NotAllowedError") { playOnNextTouch(); return; }
      // network hiccup or interrupted load: reload the file once and try again
      if (!retried) {
        retried = true;
        audio.load();
        audio.addEventListener("canplay", () => { if (wantMusic && audio.paused) play(); }, { once: true });
      } else playOnNextTouch();
    });
  }
  function setPaused(paused) {
    musicBtn.classList.toggle("paused", paused);
    musicBtn.setAttribute("aria-pressed", String(!paused));
    musicBtn.setAttribute("aria-label", paused ? "Play music" : "Pause music");
  }
  // the button always shows what the audio is really doing
  audio.addEventListener("playing", () => setPaused(false));
  audio.addEventListener("pause", () => setPaused(true));
  audio.addEventListener("error", () => { if (wantMusic && gateOpened && !retried) { retried = true; audio.load(); play(); } });
  // backup for browsers that drop the loop flag
  audio.addEventListener("ended", () => { if (wantMusic) { audio.currentTime = 0; play(); } });

  musicBtn.addEventListener("click", () => {
    if (audio.paused) { wantMusic = true; play(); }
    else { wantMusic = false; audio.pause(); }
  });
  let pausedByHide = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (!audio.paused) { pausedByHide = true; audio.pause(); } }
    else if (pausedByHide && wantMusic && gateOpened) { pausedByHide = false; play(); }
  });
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: "Rogy & Rinu",
      artist: "16 · 01 · 2027",
      artwork: [{ src: "assets/img/og.jpg", sizes: "1200x630", type: "image/jpeg" }],
    });
  }

  /* ------------------------------------------------------------ gate */
  const gate = $("#gate");
  let gateOpened = false;
  function openGate() {
    if (gateOpened) return;
    gateOpened = true;
    play();
    gate.classList.add("open");
    document.body.classList.remove("locked");
    setTimeout(() => {
      $$(".hero .reveal").forEach((el, i) => setTimeout(() => el.classList.add("in"), i * 160));
      petals.burst();
    }, 650);
    setTimeout(() => { gate.classList.add("gone"); musicBtn.classList.add("show"); }, 2300);
  }
  $("#seal").addEventListener("click", openGate);
  gate.addEventListener("click", (e) => { if (e.target === gate || e.target.closest(".gate-inner")) openGate(); });
  window.scrollTo(0, 0);

  /* ------------------------------------------------------------ reveal on scroll */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      if (e.target.closest(".hero") && !gateOpened) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal").forEach((el) => { if (!el.closest(".hero")) io.observe(el); });

  // stagger gallery tiles a touch
  $$("#masonry figure").forEach((f, i) => (f.style.transitionDelay = `${(i % 3) * 90}ms`));

  /* ------------------------------------------------------------ countdown */
  const WEDDING = new Date("2027-01-16T11:00:00+05:30");
  const cells = { d: $('[data-u="d"]'), h: $('[data-u="h"]'), m: $('[data-u="m"]'), s: $('[data-u="s"]') };
  const pad = (n) => String(n).padStart(2, "0");
  function setCell(k, v) {
    const el = cells[k];
    if (el.textContent === v) return;
    el.textContent = v;
    el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick");
  }
  function tick() {
    const now = new Date();
    let diff = WEDDING - now;
    if (diff <= 0) {
      $("#cdTitle").textContent = "and so it begins";
      ["d", "h", "m", "s"].forEach((k) => setCell(k, "00"));
      return;
    }
    const s = Math.floor(diff / 1000);
    setCell("d", pad(Math.floor(s / 86400)));
    setCell("h", pad(Math.floor((s % 86400) / 3600)));
    setCell("m", pad(Math.floor((s % 3600) / 60)));
    setCell("s", pad(s % 60));
  }
  tick();
  setInterval(tick, 1000);

  /* ------------------------------------------------------------ parallax for countdown photo */
  const cdImg = $(".cd-bg img");
  const cdSec = $(".countdown");
  let ticking = false;
  function parallax() {
    ticking = false;
    const r = cdSec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; // -1..1
    cdImg.style.transform = `translate3d(0, ${(-12 + k * 12).toFixed(2)}%, 0)`;
  }
  if (!reduceMotion) {
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });
    parallax();
  }

  /* ------------------------------------------------------------ add to calendar */
  const EVENTS = {
    engagement: {
      title: "Rogy & Rinu — Engagement",
      start: "20261226T053000Z", end: "20261226T090000Z",
      location: "Sophia Church, Chathangottunada, Kozhikode",
      details: "Engagement of Rogy Philip & Rinu Sajan, 11:00 AM. Followed by reception at the Parish Hall. Map: https://maps.app.goo.gl/RvvKRLES7mvq4qoH9",
    },
    wedding: {
      title: "Rogy & Rinu — Wedding",
      start: "20270116T053000Z", end: "20270116T090000Z",
      location: "St. Sebastian's Church, Ayarkunnam, Kottayam",
      details: "Wedding of Rogy Philip & Rinu Sajan, 11:00 AM. Followed by reception at the Parish Hall. Map: https://maps.app.goo.gl/5KMiBdtzaqwbTm6h6",
    },
  };
  const sheet = $("#sheet");
  let icsUrl = null;
  function openSheet(key) {
    const ev = EVENTS[key];
    $("#sheetTitle").textContent = key === "wedding" ? "Save the wedding" : "Save the engagement";
    const q = new URLSearchParams({ action: "TEMPLATE", text: ev.title, dates: `${ev.start}/${ev.end}`, details: ev.details, location: ev.location });
    $("#gcal").href = `https://calendar.google.com/calendar/render?${q}`;
    const esc = (t) => t.replace(/([,;\\])/g, "\\$1");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rogy & Rinu//Invitation//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${key}-rogy-rinu@invite`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`,
      `DTSTART:${ev.start}`, `DTEND:${ev.end}`,
      `SUMMARY:${esc(ev.title)}`, `LOCATION:${esc(ev.location)}`, `DESCRIPTION:${esc(ev.details)}`,
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Reminder", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    if (icsUrl) URL.revokeObjectURL(icsUrl);
    icsUrl = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = $("#ics");
    a.href = icsUrl;
    a.download = `rogy-rinu-${key}.ics`;
    sheet.hidden = false;
  }
  $$("[data-cal]").forEach((b) => b.addEventListener("click", () => openSheet(b.dataset.cal)));
  $("#sheetClose").addEventListener("click", () => (sheet.hidden = true));
  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.hidden = true; });

  /* ------------------------------------------------------------ lightbox */
  const lb = $("#lightbox");
  const lbImg = $("img", lb);
  const pics = $$("#masonry img");
  let cur = 0;
  function show(i) {
    cur = (i + pics.length) % pics.length;
    lbImg.src = pics[cur].src;
    lbImg.alt = pics[cur].alt;
    lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
  }
  pics.forEach((img, i) => img.parentElement.addEventListener("click", () => { show(i); lb.hidden = false; }));
  $(".lb-close", lb).addEventListener("click", () => (lb.hidden = true));
  $(".lb-prev", lb).addEventListener("click", (e) => { e.stopPropagation(); show(cur - 1); });
  $(".lb-next", lb).addEventListener("click", (e) => { e.stopPropagation(); show(cur + 1); });
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.hidden = true; });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { lb.hidden = true; sheet.hidden = true; }
    if (lb.hidden) return;
    if (e.key === "ArrowLeft") show(cur - 1);
    if (e.key === "ArrowRight") show(cur + 1);
  });
  let tx = 0, ty = 0;
  lb.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1));
    else if (dy > 90) lb.hidden = true;
  });

  /* ------------------------------------------------------------ falling petals */
  const petals = (() => {
    const cv = $("#petals");
    const ctx = cv.getContext("2d");
    const COLORS = [["#f2d4c8", "#d9a796"], ["#f6e5d6", "#e0bfa4"], ["#efc9c0", "#c98f83"], ["#f8efe2", "#e6d0b5"]];
    let W = 0, H = 0, dpr = 1, list = [], running = false, trickle = null, last = 0;
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(fromTop = true) {
      const s = 7 + Math.random() * 9;
      return {
        x: Math.random() * W, y: fromTop ? -20 - Math.random() * H * 0.6 : Math.random() * H,
        s, vy: 0.5 + Math.random() * 0.9 + s * 0.03, vx: -0.2 + Math.random() * 0.4,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.03,
        flip: Math.random() * 6.28, vf: 0.02 + Math.random() * 0.04,
        sway: Math.random() * 6.28, c: COLORS[(Math.random() * COLORS.length) | 0],
      };
    }
    function drawPetal(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(Math.cos(p.flip) * 0.9 + 0.1, 1);
      const g = ctx.createLinearGradient(0, -p.s, 0, p.s);
      g.addColorStop(0, p.c[0]); g.addColorStop(1, p.c[1]);
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -p.s);
      ctx.bezierCurveTo(p.s * 0.9, -p.s * 0.7, p.s * 0.75, p.s * 0.6, 0, p.s);
      ctx.bezierCurveTo(-p.s * 0.75, p.s * 0.6, -p.s * 0.9, -p.s * 0.7, 0, -p.s);
      ctx.fill();
      ctx.restore();
    }
    function frame(t) {
      const dt = Math.min(3, (t - last) / 16.7 || 1); last = t;
      ctx.clearRect(0, 0, W, H);
      list = list.filter((p) => p.y < H + 30);
      for (const p of list) {
        p.sway += 0.02 * dt;
        p.x += (p.vx + Math.sin(p.sway) * 0.6) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.flip += p.vf * dt;
        drawPetal(p);
      }
      if (list.length || trickle) requestAnimationFrame(frame);
      else { running = false; ctx.clearRect(0, 0, W, H); }
    }
    function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
    function burst() {
      if (reduceMotion) return;
      size();
      const n = W > 900 ? 70 : 42;
      for (let i = 0; i < n; i++) list.push(make(true));
      start();
      trickle = setInterval(() => {
        if (document.hidden || list.length > 10) return;
        list.push(make(true));
        list[list.length - 1].y = -20;
        start();
      }, 1900);
    }
    addEventListener("resize", size);
    size();
    return { burst };
  })();
})();
