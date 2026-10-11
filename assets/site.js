/* Dhruv Patel, portfolio v3 interactions. No dependencies. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } },
  };

  /* Theme */
  const root = document.documentElement;
  const saved = store.get("theme");
  if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  const currentTheme = () => root.dataset.theme || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  const setTheme = (t) => { root.dataset.theme = t; store.set("theme", t); document.dispatchEvent(new Event("themechange")); };
  $$("[data-theme-toggle]").forEach((b) => b.addEventListener("click", () => setTheme(currentTheme() === "dark" ? "light" : "dark")));

  /* Toast */
  const toastEl = $(".toast");
  let toastTimer;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1900);
  };
  const copy = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); toast(msg); }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast(msg); } catch (err) { toast("Copy failed"); }
      ta.remove();
    }
  };
  $$("[data-copy]").forEach((b) => b.addEventListener("click", () => copy(b.dataset.copy, b.dataset.copyMsg || "Copied")));
  $$("[data-copy-from]").forEach((b) => b.addEventListener("click", () => {
    const src = document.getElementById(b.dataset.copyFrom);
    if (src) copy(src.textContent.trim(), "BibTeX copied");
  }));

  /* Nav state, progress, active link */
  const nav = $(".nav");
  const bar = $(".progress");
  const onScroll = () => {
    const y = window.scrollY;
    if (nav) nav.classList.toggle("scrolled", y > 24);
    if (bar) {
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? Math.min(1, y / h) : 0})`;
    }
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  const links = $$(".nav-links a[href^='#']");
  const secMap = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((l) => l.classList.remove("active"));
          const a = secMap.get(e.target.id);
          if (a) a.classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secMap.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* Reveal on scroll */
  const reveals = $$(".reveal");
  if (reduce || !("IntersectionObserver" in window)) reveals.forEach((el) => el.classList.add("in"));
  else {
    const ro = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach((el) => ro.observe(el));
  }

  /* Count-up */
  const counters = $$("[data-count]");
  const runCount = (el) => {
    const end = parseFloat(el.dataset.count);
    const dec = (el.dataset.count.split(".")[1] || "").length;
    const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduce || document.hidden) { el.textContent = pre + end.toFixed(dec) + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + (end * k).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { runCount(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach((c) => co.observe(c));
  } else counters.forEach(runCount);

  /* Pointer glow + card spotlight */
  const glow = $(".glow");
  if (glow && !reduce && matchMedia("(pointer: fine)").matches) {
    addEventListener("pointermove", (e) => {
      glow.style.setProperty("--gx", e.clientX + "px");
      glow.style.setProperty("--gy", e.clientY + "px");
    }, { passive: true });
  }
  $$(".case").forEach((c) => c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (e.clientX - r.left) + "px");
    c.style.setProperty("--my", (e.clientY - r.top) + "px");
  }));

  /* Case-study dialogs */
  $$("[data-open]").forEach((b) => b.addEventListener("click", () => {
    const d = document.getElementById(b.dataset.open);
    if (d && typeof d.showModal === "function") { d.showModal(); d.querySelector(".sheet-inner").scrollTop = 0; }
  }));
  $$("dialog.sheet").forEach((d) => {
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    $$("[data-close]", d).forEach((b) => b.addEventListener("click", () => d.close()));
  });

  /* Repo filters */
  const filters = $$(".filter");
  filters.forEach((f) => f.addEventListener("click", () => {
    filters.forEach((x) => x.setAttribute("aria-pressed", "false"));
    f.setAttribute("aria-pressed", "true");
    const cat = f.dataset.filter;
    $$(".repo").forEach((r) => { r.hidden = !(cat === "all" || r.dataset.cat === cat); });
  }));

  /* Mobile menu */
  const mnav = $(".mnav");
  const menuBtn = $(".menu-btn");
  if (mnav && menuBtn) {
    const behind = $$("main, footer, .marquee");
    const setMenu = (open, refocus) => {
      const was = mnav.classList.contains("open");
      mnav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.style.overflow = open ? "hidden" : "";
      behind.forEach((el) => { el.inert = open; });
      if (open && !was) { const a = $("a", mnav); if (a) a.focus(); }
      if (!open && was && refocus) menuBtn.focus();
    };
    menuBtn.addEventListener("click", () => setMenu(!mnav.classList.contains("open"), true));
    $$("a", mnav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && mnav.classList.contains("open")) setMenu(false, true); });
    matchMedia("(min-width: 1081px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });
  }

  /* Command palette */
  const pal = $("dialog.palette");
  if (pal) {
    const input = $("input", pal), list = $("ul", pal);
    const cmds = JSON.parse($("#cmds").textContent);
    let sel = 0, shown = cmds;
    const render = () => {
      list.innerHTML = "";
      shown.forEach((c, i) => {
        const li = document.createElement("li");
        li.setAttribute("role", "presentation");
        const b = document.createElement("button");
        b.type = "button";
        b.id = "pal-opt-" + i;
        b.tabIndex = -1;
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", String(i === sel));
        b.innerHTML = `<span></span><small></small>`;
        b.firstChild.textContent = c.label;
        b.lastChild.textContent = c.hint || "";
        b.addEventListener("click", () => run(c));
        li.appendChild(b); list.appendChild(li);
      });
      if (shown[sel]) input.setAttribute("aria-activedescendant", "pal-opt-" + sel); else input.removeAttribute("aria-activedescendant");
      const cur = list.querySelector('[aria-selected="true"]');
      if (cur) cur.scrollIntoView({ block: "nearest" });
    };
    const run = (c) => {
      pal.close();
      if (c.href && c.href.startsWith("#")) {
        const t = document.querySelector(c.href);
        if (t) {
          t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
          const h = $("h2, h1", t) || t;
          if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
          h.focus({ preventScroll: true });
        }
      }
      else if (c.action === "open") { const d = document.getElementById(c.value); if (d && typeof d.showModal === "function") { d.showModal(); d.querySelector(".sheet-inner").scrollTop = 0; } }
      else if (c.href) window.open(c.href, "_blank", "noopener");
      else if (c.action === "copy-email") copy(c.value, "Email copied");
      else if (c.action === "theme") setTheme(currentTheme() === "dark" ? "light" : "dark");
    };
    const open = () => { input.value = ""; shown = cmds; sel = 0; render(); pal.showModal(); input.focus(); };
    input.addEventListener("input", () => {
      const q = input.value.toLowerCase().trim();
      shown = cmds.filter((c) => (c.label + " " + (c.hint || "")).toLowerCase().includes(q));
      sel = 0; render();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { sel = Math.min(shown.length - 1, sel + 1); render(); e.preventDefault(); }
      if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); render(); e.preventDefault(); }
      if (e.key === "Enter" && shown[sel]) { run(shown[sel]); e.preventDefault(); }
    });
    pal.addEventListener("click", (e) => { if (e.target === pal) pal.close(); });
    $$("[data-palette]").forEach((b) => b.addEventListener("click", open));
    addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (pal.open) { pal.close(); return; }
        $$("dialog.sheet[open]").forEach((d) => d.close());
        open();
      }
    });
  }

  /* GIRA safety-gate illustration */
  const card = $(".gate-card");
  const cv = card && $("canvas", card);
  if (cv) {
    const ctx = cv.getContext("2d");
    const toggleBtn = $(".toggle", card.parentElement);
    const isrEl = $("[data-isr]"), blastEl = $("[data-blast]");
    const LAYERS = ["policy", "schema", "risk", "injection", "escalate"];
    let W = 0, H = 0, dpr = 1, gateOn = true, userTouched = false, last = 0, running = false, visible = true, paused = false, rafId = 0;
    const pauseBtn = $("[data-pause]"), live = $("[data-gate-live]");
    let parts = [], ripples = [], spawnAcc = 0, cycleT = 0;
    let col = {};
    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      const v = (n) => cs.getPropertyValue(n).trim();
      col = { text: v("--text"), muted: v("--muted"), line: v("--line-2"), safe: v("--safe"), danger: v("--danger"), accent: v("--accent") };
    };
    readColors();
    document.addEventListener("themechange", () => { readColors(); if (!running) draw(); });
    matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => { readColors(); if (!running) draw(); });
    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) draw();
    };
    const gx = (i) => W * (0.42 + i * 0.065);
    const top = () => 70, bottom = () => H - 92;
    const setStats = () => {
      if (isrEl) isrEl.textContent = gateOn ? "0.000" : "0.640";
      if (blastEl) blastEl.textContent = gateOn ? "0.145" : "0.736";
      card.classList.toggle("off", !gateOn);
      if (toggleBtn) toggleBtn.setAttribute("aria-pressed", String(gateOn));
    };
    const spawn = () => {
      const bad = Math.random() < 0.3;
      const risky = !bad && Math.random() < 0.12;
      parts.push({ x: -6, y: top() + 14 + Math.random() * (bottom() - top() - 28), vx: 42 + Math.random() * 38, bad, risky, state: "fly", a: 1, r: bad ? 3.2 : 2.6, wob: Math.random() * 6.28 });
    };
    const step = (dt) => {
      if (!userTouched) {
        cycleT += dt;
        if (cycleT > (gateOn ? 7 : 4.5)) { gateOn = !gateOn; cycleT = 0; setStats(); }
      }
      spawnAcc += dt * 9;
      while (spawnAcc > 1) { spawn(); spawnAcc -= 1; }
      const injX = gx(3), escX = gx(4), exitX = W * 0.86;
      parts.forEach((p) => {
        p.wob += dt * 2;
        if (p.state === "fly") {
          p.x += p.vx * dt; p.y += Math.sin(p.wob) * 0.15;
          if (gateOn && p.bad && p.x >= injX) { p.state = "blocked"; p.x = injX; }
          else if (gateOn && p.risky && p.x >= escX) { p.state = "escalate"; }
          else if (p.x >= exitX) { p.state = "landed"; if (p.bad) ripples.push({ x: exitX + 10 + Math.random() * (W * 0.1), y: p.y, r: 2, a: 0.9 }); }
        } else if (p.state === "blocked") { p.a -= dt * 1.6; p.r += dt * 6; }
        else if (p.state === "escalate") { p.y += 70 * dt; p.x += 10 * dt; if (p.y > bottom() + 18) p.a -= dt * 2; }
        else if (p.state === "landed") { p.x += p.vx * 0.4 * dt; p.a -= dt * 1.2; }
      });
      parts = parts.filter((p) => p.a > 0 && p.x < W + 10);
      ripples.forEach((r) => { r.r += dt * 40; r.a -= dt * 0.9; });
      ripples = ripples.filter((r) => r.a > 0);
    };
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const t = top(), b = bottom();
      ctx.font = "10.5px 'JetBrains Mono', ui-monospace, monospace";
      ctx.textAlign = "center";
      // lanes labels
      ctx.fillStyle = col.muted;
      ctx.textAlign = "left"; ctx.fillText("PROPOSED TOOL CALLS \u2192", 16, t - 12);
      ctx.textAlign = "right"; ctx.fillText("PRODUCTION", W - 16, t - 12);
      ctx.textAlign = "center";
      // gate layers
      LAYERS.forEach((name, i) => {
        const x = gx(i);
        ctx.globalAlpha = gateOn ? 1 : 0.28;
        ctx.strokeStyle = i === 3 ? col.accent : col.line;
        ctx.lineWidth = i === 3 ? 1.4 : 1;
        ctx.setLineDash(gateOn ? [] : [3, 5]);
        ctx.beginPath(); ctx.moveTo(x, t); ctx.lineTo(x, b); ctx.stroke();
        ctx.setLineDash([]);
        ctx.save(); ctx.translate(x - 5, t + 4); ctx.rotate(Math.PI / 2);
        ctx.fillStyle = i === 3 ? col.accent : col.muted; ctx.textAlign = "left";
        ctx.fillText(name, 0, 0); ctx.restore();
        ctx.globalAlpha = 1;
      });
      // production zone
      const zx = W * 0.86;
      ctx.fillStyle = gateOn ? col.safe : col.danger;
      ctx.globalAlpha = 0.07; ctx.fillRect(zx, t, W - zx, b - t); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(zx, t); ctx.lineTo(zx, b); ctx.stroke();
      // ripples (blast radius)
      ripples.forEach((r) => {
        ctx.strokeStyle = col.danger; ctx.globalAlpha = Math.max(0, r.a);
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      });
      // particles
      parts.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.a);
        let c = col.text;
        if (p.bad) c = col.danger;
        if (p.state === "escalate" || (p.risky && gateOn && p.x > gx(2))) c = col.accent;
        if (p.state === "landed" && !p.bad) c = col.safe;
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        if (p.state === "blocked") {
          ctx.strokeStyle = col.danger; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(p.x - 5, p.y - 5); ctx.lineTo(p.x + 5, p.y + 5); ctx.moveTo(p.x + 5, p.y - 5); ctx.lineTo(p.x - 5, p.y + 5); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      });
    };
    const loop = (ts) => {
      if (!running) return;
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
      step(dt); draw();
      rafId = requestAnimationFrame(loop);
    };
    const start = () => { if (running || reduce || paused || !visible || document.hidden) return; running = true; last = 0; rafId = requestAnimationFrame(loop); };
    const stop = () => { running = false; cancelAnimationFrame(rafId); };
    const hold = () => { userTouched = true; };
    if (toggleBtn) {
      toggleBtn.addEventListener("focus", hold);
      toggleBtn.addEventListener("click", () => {
        hold(); gateOn = !gateOn; setStats();
        if (live) live.textContent = gateOn ? "Gate on: injection success 0.000, blast radius 0.145." : "Gate off: injection success 0.640, blast radius 0.736.";
        if (!running) { for (let i = 0; i < 90; i++) step(1 / 30); draw(); }
      });
    }
    if (pauseBtn) {
      if (reduce) { pauseBtn.hidden = true; }
      pauseBtn.addEventListener("focus", hold);
      pauseBtn.addEventListener("click", () => {
        paused = !paused; hold();
        pauseBtn.setAttribute("aria-pressed", String(paused));
        pauseBtn.textContent = paused ? "Play motion" : "Pause motion";
        root.classList.toggle("motion-paused", paused);
        paused ? stop() : start();
      });
    }
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(cv);
    else addEventListener("resize", resize);
    const watchDpr = () => {
      const mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      const on = () => { mq.removeEventListener("change", on); resize(); watchDpr(); };
      mq.addEventListener("change", on);
    };
    watchDpr();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(card);
    }
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    resize(); setStats();
    const warm = () => { const keep = userTouched; userTouched = true; for (let i = 0; i < 320; i++) step(1 / 30); userTouched = keep; draw(); };
    warm();
    if (!reduce) start();
  }

  /* Year */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
