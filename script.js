(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------ music */
  const audio = $("#music");
  const musicBtn = $("#musicBtn");
  let wantMusic = true;

  function fadeTo(target, ms = 1800) {
    const start = audio.volume, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      audio.volume = start + (target - start) * k;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function play() {
    audio.volume = 0;
    const p = audio.play();
    if (p) p.then(() => fadeTo(0.75)).catch(() => setPaused(true));
    else fadeTo(0.75);
    setPaused(false);
  }
  function setPaused(paused) {
    musicBtn.classList.toggle("paused", paused);
    musicBtn.setAttribute("aria-pressed", String(!paused));
    musicBtn.setAttribute("aria-label", paused ? "Play music" : "Pause music");
  }
  musicBtn.addEventListener("click", () => {
    if (audio.paused) { wantMusic = true; play(); }
    else { wantMusic = false; audio.pause(); setPaused(true); }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.pause();
    else if (wantMusic && gateOpened) play();
  });
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: "A Waltz for Rogy & Rinu",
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
  const ENGAGEMENT = new Date("2026-12-26T11:00:00+05:30");
  const cells = { d: $('[data-u="d"]'), h: $('[data-u="h"]'), m: $('[data-u="m"]'), s: $('[data-u="s"]') };
  const note = $("#cdNote");
  const pad = (n) => String(n).padStart(2, "0");
  const dayWord = (n) => (n === 1 ? "day" : "days");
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
      note.textContent = "Happily married · 16 January 2027";
      return;
    }
    const s = Math.floor(diff / 1000);
    setCell("d", pad(Math.floor(s / 86400)));
    setCell("h", pad(Math.floor((s % 86400) / 3600)));
    setCell("m", pad(Math.floor((s % 3600) / 60)));
    setCell("s", pad(s % 60));

    const toEng = ENGAGEMENT - now;
    const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (toEng > 0) {
      const days = Math.round((midnight(ENGAGEMENT) - midnight(now)) / 864e5);
      note.textContent = days === 0 ? "The engagement is today!" : `…and the engagement is just ${days} ${dayWord(days)} away`;
    } else if (now - ENGAGEMENT < 864e5 / 2) {
      note.textContent = "The engagement is today!";
    } else {
      note.textContent = "Engaged · 26 December 2026";
    }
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
      details: "Wedding of Rogy Philip & Rinu Sajan, 11:00 AM. Followed by reception at the Parish Hall. Map: https://maps.app.goo.gl/P9gL7pNy48zggSno9",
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
