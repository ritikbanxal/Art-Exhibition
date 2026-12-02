// =========================================================
// About page: everything comes from /api/about (data/about.json),
// edited in Admin → About Page.
// =========================================================
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s = "") =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const paras = (list) => (list || []).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("");
  const setText = (id, v) => { if (v) $(id).textContent = v; };
  const initials = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

  const ICONS = [
    // spark, open eye, links, seedling, people, award
    '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/>',
    '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.6 10.6 15.4 7.4M8.6 13.4l6.8 3.2"/>',
    '<path d="M12 21v-8"/><path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 15c0-3-2.5-5-6-5 0 3 2.5 5 6 5z"/>',
    '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M14 20a4.5 4.5 0 0 1 7.5-3.4"/>',
    '<circle cx="12" cy="9" r="6"/><path d="M8.5 13.8 7 22l5-3 5 3-1.5-8.2"/>',
  ];

  // ---------- Objectives: a 3D ring of colour-coded cards ----------
  const COLORS = ["#d7345d", "#7a4fd8", "#2b7de0", "#12a092", "#e3871b", "#3d9d58"];
  let ring = null;
  let artPool = [];
  const paintCardArt = () => {
    if (!artPool.length) return;
    document.querySelectorAll(".ab-card [data-art]").forEach((el, i) => {
      const a = artPool[(i * 2 + 3) % artPool.length];
      el.style.backgroundImage = `url("${a.image.replace(/"/g, "%22")}")`;
    });
  };

  function buildRing(items) {
    const stage = $("objectives");
    const n = items.length;
    if (!n) { $("objRing").closest("section").hidden = true; return; }
    const step = 360 / n;
    stage.innerHTML = items
      .map((it, i) => `
        <article class="ab-card" style="--c:${COLORS[i % COLORS.length]}" data-i="${i}">
          <div class="ab-card-head">
            <span class="ab-card-art" data-art></span>
            <span class="ab-card-icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[i % ICONS.length]}</svg></span>
            <span class="ab-card-num">${String(i + 1).padStart(2, "0")}</span>
          </div>
          <div class="ab-card-body">
            <h3>${esc(it.title)}</h3>
            <p>${esc(it.text)}</p>
          </div>
        </article>`)
      .join("");
    $("objDots").innerHTML = items.map((it, i) => `<button style="--c:${COLORS[i % COLORS.length]}" aria-label="${esc(it.title)}" data-go="${i}"></button>`).join("");

    const cards = [...stage.children];
    const dots = [...$("objDots").children];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0, radius = 300, dragging = false, startX = 0, startAngle = 0, lastMove = 0, visible = false;

    const layout = () => {
      const w = cards[0].offsetWidth;
      radius = Math.round(w / 2 / Math.tan(Math.PI / n) + (innerWidth < 700 ? 18 : 90));
      cards.forEach((c, i) => (c.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`));
    };
    const front = () => ((Math.round(-target / step) % n) + n) % n;
    // The browser animates between angles (CSS transition), so a turn always finishes
    const render = () => {
      stage.style.transform = `translateZ(${-radius}px) rotateY(${target}deg)`;
      cards.forEach((c, i) => {
        // how far each card is turned away from the viewer (0 = facing us)
        const rel = Math.abs((((i * step + target) % 360) + 540) % 360 - 180);
        const face = 1 - rel / 180;
        c.style.opacity = (0.18 + 0.82 * Math.pow(face, 2.2)).toFixed(3);
        c.classList.toggle("is-front", rel < step / 2);
      });
      const f = front();
      dots.forEach((d, i) => d.classList.toggle("on", i === f));
    };
    const go = (to) => { target = to; render(); };
    const snap = () => go(Math.round(target / step) * step);
    const turn = (dir) => { lastMove = Date.now(); go(Math.round(target / step) * step - dir * step); };

    $("objPrev").onclick = () => turn(-1);
    $("objNext").onclick = () => turn(1);
    $("objDots").onclick = (e) => {
      const i = Number(e.target.dataset?.go);
      if (Number.isNaN(i)) return;
      lastMove = Date.now();
      // shortest way round to card i
      let d = (-(i * step) - target) % 360;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      go(target + d);
    };

    // drag / swipe
    const ringEl = $("objRing");
    ringEl.addEventListener("pointerdown", (e) => {
      dragging = true; startX = e.clientX; startAngle = target; lastMove = Date.now();
      ringEl.setPointerCapture(e.pointerId); ringEl.classList.add("grabbing");
    });
    ringEl.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      target = startAngle + (e.clientX - startX) * (innerWidth < 700 ? 0.45 : 0.3);
      render();
    });
    const end = () => { if (!dragging) return; dragging = false; ringEl.classList.remove("grabbing"); lastMove = Date.now(); snap(); };
    ringEl.addEventListener("pointerup", end);
    ringEl.addEventListener("pointercancel", end);
    ringEl.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") turn(-1); if (e.key === "ArrowRight") turn(1); });

    // Drift slowly and continuously while on screen and idle. It pauses while the mouse
    // is over the ring (so a card can be read) and for a few seconds after any touch.
    new IntersectionObserver(([en]) => (visible = en.isIntersecting), { threshold: 0.25 }).observe(ringEl);
    let hovering = false, prev = 0;
    ringEl.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hovering = true; });
    ringEl.addEventListener("pointerleave", () => { hovering = false; });
    const SPEED = innerWidth < 700 ? 9 : 7; // degrees per second → one card every ~7–9 s
    const drift = (now) => {
      const dt = prev ? Math.min(now - prev, 60) / 1000 : 0;
      prev = now;
      const idle = visible && !dragging && !hovering && Date.now() - lastMove > 4000;
      ringEl.classList.toggle("drifting", idle);
      if (idle) { target -= SPEED * dt; render(); }
      requestAnimationFrame(drift);
    };
    if (!still) requestAnimationFrame(drift);

    addEventListener("resize", () => { layout(); render(); });
    layout();
    render();
    ring = { cards };
    paintCardArt();
  }

  fetch("/api/about")
    .then((r) => r.json())
    .then((a) => {
      // About
      const intro = a.intro || {};
      const ip = (intro.paragraphs || []).filter(Boolean);
      setText("introTitle", intro.title);
      if (intro.title) document.title = `${intro.title.replace(/^About\s+/i, "About – ")}`;
      $("introLead").textContent = ip[0] || "";
      $("introBody").innerHTML = paras(ip.slice(1));
      $("statement").textContent = intro.statement || "";
      $("statementSection").hidden = !intro.statement;
      if (intro.statementCredit) {
        $("statementCredit").textContent = `— ${intro.statementCredit.replace(/^\s*(by|—|-)\s*/i, "")}`;
        $("statementCredit").hidden = false;
      }

      // Mission + vision
      const m = a.mission || {}, v = a.vision || {};
      setText("missionTitle", m.title);
      $("missionBody").innerHTML = paras(m.paragraphs);
      setText("visionTitle", v.title);
      $("visionBody").innerHTML = paras(v.paragraphs);

      // Objectives
      const o = a.objectives || {};
      setText("objectivesTitle", o.title);
      buildRing(o.items || []);

      // Founder
      const f = a.founder || {};
      setText("founderHeading", f.heading);
      setText("founderName", f.name);
      setText("founderRole", f.role);
      $("founderBody").innerHTML = paras(f.paragraphs);
      const photo = $("founderPhoto");
      if (f.photo) {
        photo.innerHTML = `<img src="${esc(f.photo)}" alt="${esc(f.name || "")}" />`;
        photo.removeAttribute("aria-hidden");
      } else {
        photo.textContent = initials(f.name) || "";
      }

      // Founder's message
      const msg = a.message || {};
      setText("messageHeading", msg.heading);
      $("messageBody").innerHTML = paras(msg.paragraphs);
      setText("signature", msg.signature);
      setText("signatureRole", msg.signatureRole);

      window.revealAll?.();
    })
    .catch(() => {});

  // ---------- Pictures from the exhibition (strip, statement band, mission/vision) ----------
  Promise.all([
    fetch("/api/artworks").then((r) => r.json()),
    fetch("/api/exhibitions").then((r) => r.json()).catch(() => []),
  ]).then(([list, exs]) => {
    const current = exs[0];
    const stills = list.filter((a) => a.image && a.type !== "video");
    const pool = current ? stills.filter((a) => a.year === current.year) : stills;
    const works = (pool.length >= 6 ? pool : stills).slice(0, 14);
    if (!works.length) return;

    // Strip: two copies so the loop is seamless
    const tiles = works
      .map((a) => `<a class="ab-strip-item" href="/exhibition?year=${a.year}" title="${esc(a.title)}"><img src="${esc(a.image)}" alt="${esc(a.title)}" loading="lazy" /></a>`)
      .join("");
    $("abStripTrack").innerHTML = `<div>${tiles}</div><div aria-hidden="true">${tiles}</div>`;
    $("abStrip").hidden = works.length < 4;

    // Statement band: the exhibition's cover image behind the quote
    const cover = (current && current.cover) || works[0].image;
    $("statementSection").style.setProperty("--statement-img", `url("${cover.replace(/"/g, "%22")}")`);

    // Objective cards: a different artwork behind each colour header
    artPool = works;
    paintCardArt();

    // Mission / vision: one image each
    const pick = (i) => works[Math.min(i, works.length - 1)].image;
    $("missionImg").style.backgroundImage = `url("${pick(4).replace(/"/g, "%22")}")`;
    $("visionImg").style.backgroundImage = `url("${pick(1).replace(/"/g, "%22")}")`;
  }).catch(() => {});
})();
