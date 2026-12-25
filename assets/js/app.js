(function () {
  const Tires = window.LurkmoarTires;
  const PRESETS = [
    {
      id: "s13",
      label: "S13/S14 240SX",
      stock: { size: "205/60R15", width: 6, offset: 40 },
      next: { size: "225/45R17", width: 8, offset: 35 },
    },
    {
      id: "honda",
      label: "90s Civic / Integra",
      stock: { size: "195/55R15", width: 5.5, offset: 45 },
      next: { size: "205/45R16", width: 7, offset: 40 },
    },
    {
      id: "miata",
      label: "NA/NB Miata",
      stock: { size: "185/60R14", width: 5.5, offset: 45 },
      next: { size: "205/45R16", width: 7, offset: 38 },
    },
    {
      id: "wrx",
      label: "GD WRX",
      stock: { size: "205/55R16", width: 6.5, offset: 55 },
      next: { size: "225/45R17", width: 8, offset: 45 },
    },
  ];

  const state = {
    repairs: [],
    torque: [],
    parts: [],
    news: null,
    activeRepair: null,
  };

  const $ = (id) => document.getElementById(id);

  function fmt(n, digits) {
    if (!Number.isFinite(n)) return "—";
    return n.toFixed(digits);
  }

  function signed(n, digits, unit) {
    if (!Number.isFinite(n)) return "—";
    const v = n.toFixed(digits);
    return (n > 0 ? "+" : "") + v + (unit || "");
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      el.hidden = true;
    }, 1400);
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      toast("Copied " + value);
    } catch (err) {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      toast("Copied " + value);
    }
  }

  function route() {
    const hash = (location.hash || "#home").replace("#", "");
    const [panel, extra] = hash.split("/");
    const known = ["home", "tires", "repairs", "torque", "parts", "harbor"];
    const name = known.includes(panel) ? panel : "home";
    document.querySelectorAll(".panel").forEach((el) => {
      const on = el.dataset.panel === name;
      el.hidden = !on;
      el.classList.toggle("is-active", on);
    });
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.nav === name);
    });
    $("site-nav").classList.remove("is-open");
    $("nav-toggle").setAttribute("aria-expanded", "false");
    if (name === "repairs") {
      if (extra) openRepair(extra);
      else closeRepair();
    }
    window.scrollTo(0, 0);
  }

  function fillSelect(select, values) {
    const current = select.value;
    const first = select.querySelector("option");
    select.innerHTML = "";
    select.appendChild(first);
    values.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = v;
      select.appendChild(opt);
    });
    if ([...select.options].some((o) => o.value === current)) select.value = current;
  }

  /* ---------- tires ---------- */
  function renderPresets() {
    const row = $("tire-presets");
    row.innerHTML = "";
    PRESETS.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = p.label;
      btn.dataset.preset = p.id;
      btn.addEventListener("click", () => applyPreset(p));
      row.appendChild(btn);
    });
  }

  function applyPreset(p) {
    $("stock-size").value = p.stock.size;
    $("stock-width").value = p.stock.width;
    $("stock-offset").value = p.stock.offset;
    $("new-size").value = p.next.size;
    $("new-width").value = p.next.width;
    $("new-offset").value = p.next.offset;
    document.querySelectorAll("#tire-presets button").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.preset === p.id);
    });
    updateTires();
  }

  function readWheel(prefix) {
    return {
      size: $(prefix + "-size").value,
      widthIn: $(prefix + "-width").value,
      offsetMm: $(prefix + "-offset").value,
    };
  }

  function drawDiagram(cmp) {
    const svg = $("tire-svg");
    const maxD = Math.max(cmp.stock.diameterMm, cmp.next.diameterMm);
    const scale = 200 / maxD;
    function tireGroup(metrics, x, label, color) {
      const d = metrics.diameterMm * scale;
      const rim = metrics.rimIn * 25.4 * scale;
      const cy = 230;
      const r = d / 2;
      const rr = rim / 2;
      return `
        <g>
          <circle cx="${x}" cy="${cy - r}" r="${r}" fill="#1b2129" stroke="${color}" stroke-width="3"/>
          <circle cx="${x}" cy="${cy - r}" r="${rr}" fill="#0c0e11" stroke="#9aa3ad" stroke-width="2"/>
          <text x="${x}" y="22" text-anchor="middle" fill="#f2efe6" font-size="14" font-family="ui-monospace, monospace">${label}</text>
          <text x="${x}" y="42" text-anchor="middle" fill="#9aa3ad" font-size="12" font-family="ui-monospace, monospace">${fmt(metrics.diameterIn, 2)} in / ${fmt(metrics.diameterMm, 1)} mm</text>
        </g>`;
    }
    svg.innerHTML =
      tireGroup(cmp.stock, 180, "STOCK " + cmp.stock.raw, "#9aa3ad") +
      tireGroup(cmp.next, 460, "NEW " + cmp.next.raw, "#d4a017") +
      `<line x1="40" y1="230" x2="600" y2="230" stroke="#2c3540" />`;
  }

  function updateTires() {
    const err = $("tire-error");
    const stockIn = readWheel("stock");
    const newIn = readWheel("new");
    const cmp = Tires.compareTires(stockIn.size, newIn.size);
    if (!cmp) {
      err.hidden = false;
      err.textContent = "Use a metric size like 205/55R16 on both sides.";
      return;
    }
    err.hidden = true;
    drawDiagram(cmp);

    const warn = $("tire-warn");
    if (cmp.warnDiameter) {
      warn.hidden = false;
      warn.textContent =
        "Overall diameter changed by " +
        fmt(cmp.diameterPct, 2) +
        "%. More than 3% throws off the speedometer, ABS, and gearing. Stay closer to stock unless you are correcting for a gear or tire-size plan.";
    } else {
      warn.hidden = true;
    }

    const rows = [
      ["Section width", cmp.stock.widthMm + " mm", cmp.next.widthMm + " mm", signed(cmp.next.widthMm - cmp.stock.widthMm, 0, " mm")],
      ["Sidewall height", fmt(cmp.stock.sidewallMm, 1) + " mm / " + fmt(cmp.stock.sidewallIn, 2) + " in", fmt(cmp.next.sidewallMm, 1) + " mm / " + fmt(cmp.next.sidewallIn, 2) + " in", signed(cmp.sidewallDeltaMm, 1, " mm")],
      ["Overall diameter", fmt(cmp.stock.diameterIn, 2) + " in / " + fmt(cmp.stock.diameterMm, 1) + " mm", fmt(cmp.next.diameterIn, 2) + " in / " + fmt(cmp.next.diameterMm, 1) + " mm", signed(cmp.diameterPct, 2, "%")],
      ["Circumference", fmt(cmp.stock.circumferenceIn, 2) + " in", fmt(cmp.next.circumferenceIn, 2) + " in", signed(cmp.circumferenceDeltaMm, 1, " mm")],
      ["Revs / mile", fmt(cmp.stock.revsPerMile, 1), fmt(cmp.next.revsPerMile, 1), signed(cmp.revsDelta, 1, "")],
    ];
    $("tire-results").querySelector("tbody").innerHTML = rows
      .map((r, i) => {
        const warnClass = i === 2 && cmp.warnDiameter ? "delta-warn" : i === 2 ? "delta-ok" : "";
        return `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="${warnClass}">${r[3]}</td></tr>`;
      })
      .join("");

    const speeds = Tires.speedometerTable(cmp.stock.diameterMm, cmp.next.diameterMm);
    $("speedo-table").querySelector("tbody").innerHTML = speeds
      .map((s) => `<tr><td>${s.indicated} mph</td><td>${fmt(s.actual, 1)} mph</td><td>${signed(s.error, 1, " mph")}</td></tr>`)
      .join("");

    const fit = Tires.wheelFitment(
      { widthIn: stockIn.widthIn, offsetMm: stockIn.offsetMm },
      { widthIn: newIn.widthIn, offsetMm: newIn.offsetMm }
    );
    const fitBody = $("fitment-table").querySelector("tbody");
    if (!fit) {
      fitBody.innerHTML = `<tr><td colspan="3">Enter wheel width and offset on both sides to see poke and inner clearance.</td></tr>`;
      return;
    }
    const pokeWord = fit.pokeMm > 0.05 ? "sticks out farther" : fit.pokeMm < -0.05 ? "tucks in" : "same outer position";
    const innerWord =
      fit.innerClearanceMm > 0.05
        ? "more room to strut / liner"
        : fit.innerClearanceMm < -0.05
          ? "less room to strut / liner"
          : "same inner clearance";
    fitBody.innerHTML = `
      <tr><td>Outer poke</td><td>${signed(fit.pokeMm, 1, " mm")}</td><td>${pokeWord}</td></tr>
      <tr><td>Inner clearance</td><td>${signed(fit.innerClearanceMm, 1, " mm")}</td><td>${innerWord}</td></tr>
      <tr><td>Wheel width</td><td>${signed(fit.widthDeltaMm, 1, " mm")}</td><td>Half of any width change moves each lip.</td></tr>
      <tr><td>Offset</td><td>${signed(fit.offsetDeltaMm, 1, " mm")}</td><td>Lower ET moves the wheel outboard.</td></tr>`;
  }

  /* ---------- repairs ---------- */
  function progressKey(id) {
    return "lurkmoar.repair." + id;
  }

  function loadProgress(id) {
    try {
      return JSON.parse(localStorage.getItem(progressKey(id)) || "[]");
    } catch (e) {
      return [];
    }
  }

  function saveProgress(id, done) {
    localStorage.setItem(progressKey(id), JSON.stringify(done));
  }

  function repairMatches(job, q, vehicle, system) {
    if (vehicle && job.vehicle !== vehicle) return false;
    if (system && job.system !== system) return false;
    if (!q) return true;
    const hay = [job.title, job.vehicle, job.chassis, job.engine, job.system, job.summary]
      .concat((job.tools || []).map((t) => t))
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  }

  function renderRepairList() {
    const q = $("repair-search").value.trim().toLowerCase();
    const vehicle = $("repair-vehicle").value;
    const system = $("repair-system").value;
    const list = $("repair-list");
    const jobs = state.repairs.filter((j) => repairMatches(j, q, vehicle, system));
    if (!jobs.length) {
      list.innerHTML = `<p class="muted">No walkthroughs match that filter.</p>`;
      return;
    }
    list.innerHTML = jobs
      .map((job) => {
        const done = loadProgress(job.id);
        const total = (job.steps || []).length;
        return `<button class="job-card" type="button" data-repair="${job.id}">
          <div class="meta"><span>${job.vehicle}</span><span>${job.system}</span><span>${job.difficulty}</span><span>${job.time}</span><span>${done.length}/${total} steps</span></div>
          <h2>${job.title}</h2>
          <p class="muted">${job.summary}</p>
        </button>`;
      })
      .join("");
  }

  function closeRepair() {
    state.activeRepair = null;
    $("repair-detail").hidden = true;
    $("repair-list").hidden = false;
    document.querySelector("#panel-repairs .toolbar").hidden = false;
    renderRepairList();
  }

  function openRepair(id) {
    const job = state.repairs.find((j) => j.id === id);
    if (!job) {
      closeRepair();
      return;
    }
    state.activeRepair = job;
    $("repair-list").hidden = true;
    document.querySelector("#panel-repairs .toolbar").hidden = true;
    const detail = $("repair-detail");
    detail.hidden = false;
    const done = new Set(loadProgress(job.id));
    const parts = (job.parts || [])
      .map((p) => {
        const oem = p.oem ? `<button class="copy-btn" type="button" data-copy="${p.oem}">OEM ${p.oem}</button>` : "";
        const am = p.aftermarket ? `<button class="copy-btn" type="button" data-copy="${p.aftermarket}">${p.aftermarket}</button>` : "";
        return `<li><strong>${p.name}</strong> ${oem} ${am} <span class="muted">${p.notes || ""}</span></li>`;
      })
      .join("");
    const steps = (job.steps || [])
      .map((step, idx) => {
        const checked = done.has(idx) ? "checked" : "";
        const torque = step.torque
          ? `<div class="inline-spec">Torque: ${step.torque}</div>`
          : "";
        const safety = step.safety ? `<div class="safety"><strong>Safety:</strong> ${step.safety}</div>` : "";
        return `<div class="step ${done.has(idx) ? "is-done" : ""}" data-step="${idx}">
          <label class="check"><input type="checkbox" data-step-check="${idx}" ${checked}> <span><strong>Step ${idx + 1}.</strong> ${step.text}</span></label>
          ${torque}${safety}
        </div>`;
      })
      .join("");
    const pct = job.steps.length ? Math.round((done.size / job.steps.length) * 100) : 0;
    detail.innerHTML = `
      <button class="back-link" type="button" id="repair-back">← All walkthroughs</button>
      <p class="kicker">${job.vehicle} · ${job.chassis} · ${job.engine}</p>
      <h1>${job.title}</h1>
      <div class="meta"><span>${job.system}</span><span>${job.difficulty}</span><span>${job.time}</span></div>
      <p>${job.summary}</p>
      <div class="safety"><strong>Safety:</strong> ${(job.safety || []).join(" ")}</div>
      <h2>Tools</h2>
      <p>${(job.tools || []).join(" · ")}</p>
      <h2>Parts</h2>
      <ul class="parts-inline">${parts}</ul>
      <h2>Steps</h2>
      <p class="muted" id="repair-progress-label">${done.size} of ${job.steps.length} steps checked · saved on this device</p>
      <div class="progress-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
      <div id="repair-steps">${steps}</div>
    `;
    $("repair-back").addEventListener("click", () => {
      location.hash = "#repairs";
    });
    detail.querySelectorAll("[data-step-check]").forEach((box) => {
      box.addEventListener("change", () => {
        const next = new Set(loadProgress(job.id));
        const idx = Number(box.dataset.stepCheck);
        if (box.checked) next.add(idx);
        else next.delete(idx);
        saveProgress(job.id, [...next].sort((a, b) => a - b));
        const wrap = box.closest(".step");
        wrap.classList.toggle("is-done", box.checked);
        const count = next.size;
        $("repair-progress-label").textContent = count + " of " + job.steps.length + " steps checked · saved on this device";
        detail.querySelector(".progress-bar span").style.width =
          Math.round((count / job.steps.length) * 100) + "%";
      });
    });
  }

  /* ---------- torque / parts ---------- */
  function renderTorque() {
    const q = $("torque-search").value.trim().toLowerCase();
    const vehicle = $("torque-vehicle").value;
    const rows = state.torque.filter((row) => {
      if (vehicle && row.vehicle !== vehicle) return false;
      if (!q) return true;
      return [row.vehicle, row.fastener, row.notes, row.system].join(" ").toLowerCase().includes(q);
    });
    $("torque-table").querySelector("tbody").innerHTML = rows
      .map(
        (r) =>
          `<tr><td>${r.vehicle}</td><td>${r.fastener}</td><td>${r.ftlb}</td><td>${r.nm}</td><td>${r.notes || ""}</td></tr>`
      )
      .join("");
    $("torque-count").textContent = rows.length + " fasteners";
  }

  function renderParts() {
    const q = $("parts-search").value.trim().toLowerCase();
    const vehicle = $("parts-vehicle").value;
    const type = $("parts-type").value;
    const rows = state.parts.filter((row) => {
      if (vehicle && row.vehicle !== vehicle) return false;
      if (type && row.type !== type) return false;
      if (!q) return true;
      return [row.vehicle, row.item, row.oem, row.aftermarket, row.notes, row.type]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    $("parts-table").querySelector("tbody").innerHTML = rows
      .map((r) => {
        const oem = r.oem
          ? `<button class="copy-btn" type="button" data-copy="${r.oem}">${r.oem}</button>`
          : "—";
        const am = r.aftermarket
          ? `<button class="copy-btn" type="button" data-copy="${r.aftermarket}">${r.aftermarket}</button>`
          : "—";
        return `<tr><td>${r.vehicle}</td><td>${r.item}</td><td>${oem}</td><td>${am}</td><td>${r.notes || ""}</td></tr>`;
      })
      .join("");
    $("parts-count").textContent = rows.length + " catalog rows";
  }

  /* ---------- news ---------- */
  function renderNews() {
    const news = state.news;
    if (!news) return;
    const bread = news.daily_bread || {};
    $("bread-title").textContent = bread.title || "Daily Bread";
    if (bread.url) $("bread-watch").href = bread.url;
    const harborBread = $("harbor-bread");
    const watchUrl = bread.url || bread.channel || "https://www.youtube.com/@DJDogcon";
    const thumb = bread.video_id
      ? `<a class="bread-thumb" href="${watchUrl}" target="_blank" rel="noopener noreferrer">
           <img src="https://i.ytimg.com/vi/${bread.video_id}/mqdefault.jpg" alt="${bread.title || "Daily Bread"}">
           <span>Watch on YouTube</span>
         </a>`
      : "";
    harborBread.innerHTML = `
      <p class="kicker">Daily Bread</p>
      <h2>${bread.title || "Daily Bread"}</h2>
      <p class="muted">${bread.blurb || "Live mix every day at 9 AM PT from DJ Dogcon in Aberdeen."}</p>
      ${thumb}
      <p style="margin-top:0.7rem"><a href="${bread.channel || "https://www.youtube.com/@DJDogcon"}" target="_blank" rel="noopener noreferrer">youtube.com/@DJDogcon</a></p>
    `;
    $("harbor-notes").innerHTML = (news.items || [])
      .map(
        (item) => `<article class="job-card" style="cursor:default">
          <div class="meta"><span>${item.date || ""}</span><span>${item.tag || "PNW"}</span></div>
          <h2>${item.title}</h2>
          <p class="muted">${item.body}</p>
        </article>`
      )
      .join("");
  }

  async function loadJSON(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error("Failed to load " + path);
    return res.json();
  }

  async function boot() {
    renderPresets();
    ["stock-size", "stock-width", "stock-offset", "new-size", "new-width", "new-offset"].forEach((id) => {
      $(id).addEventListener("input", updateTires);
    });
    updateTires();

    $("nav-toggle").addEventListener("click", () => {
      const nav = $("site-nav");
      const open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      $("nav-toggle").setAttribute("aria-expanded", String(open));
    });

    try {
      const [repairs, torque, parts, news] = await Promise.all([
        loadJSON("data/repairs.json"),
        loadJSON("data/torque_specs.json"),
        loadJSON("data/parts.json"),
        loadJSON("data/news.json"),
      ]);
      state.repairs = repairs.walkthroughs || repairs;
      state.torque = torque.specs || torque;
      state.parts = parts.parts || parts;
      state.news = news;

      fillSelect($("repair-vehicle"), [...new Set(state.repairs.map((j) => j.vehicle))].sort());
      fillSelect($("repair-system"), [...new Set(state.repairs.map((j) => j.system))].sort());
      fillSelect($("torque-vehicle"), [...new Set(state.torque.map((j) => j.vehicle))].sort());
      fillSelect($("parts-vehicle"), [...new Set(state.parts.map((j) => j.vehicle))].sort());
      fillSelect($("parts-type"), [...new Set(state.parts.map((j) => j.type))].sort());

      $("repair-search").addEventListener("input", renderRepairList);
      $("repair-vehicle").addEventListener("change", renderRepairList);
      $("repair-system").addEventListener("change", renderRepairList);
      $("torque-search").addEventListener("input", renderTorque);
      $("torque-vehicle").addEventListener("change", renderTorque);
      $("parts-search").addEventListener("input", renderParts);
      $("parts-vehicle").addEventListener("change", renderParts);
      $("parts-type").addEventListener("change", renderParts);

      $("repair-list").addEventListener("click", (event) => {
        const btn = event.target.closest("[data-repair]");
        if (btn) location.hash = "#repairs/" + btn.dataset.repair;
      });
      document.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-copy]");
        if (btn) copyText(btn.dataset.copy);
      });

      renderRepairList();
      renderTorque();
      renderParts();
      renderNews();
    } catch (err) {
      console.error(err);
      $("repair-list").innerHTML = `<p class="form-error">Could not load garage data. Serve this folder over HTTP so the JSON files can load.</p>`;
    }

    window.addEventListener("hashchange", route);
    route();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
