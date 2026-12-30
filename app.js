// Quit Smoking by SWC
// All data is stored locally using localStorage

const fmt = new Intl.NumberFormat("en-SG", {
  style: "currency",
  currency: "SGD",
  maximumFractionDigits: 2,
});

const els = {
  tabs: document.querySelectorAll(".tab"),
  panels: document.querySelectorAll(".panel"),
  timeSinceQuit: document.getElementById("timeSinceQuit"),
  moneySaved: document.getElementById("moneySaved"),
  cigsNotSmoked: document.getElementById("cigsNotSmoked"),
  streakDays: document.getElementById("streakDays"),
  streakProgress: document.getElementById("streakProgress"),
  milestones: document.getElementById("milestones"),
  badges: document.getElementById("badges"),
  btnCrave: document.getElementById("btnCrave"),
  btnCheckIn: document.getElementById("btnCheckIn"),
  btnSlip: document.getElementById("btnSlip"),
  slipDialog: document.getElementById("slipDialog"),
  slipNote: document.getElementById("slipNote"),
  confirmSlip: document.getElementById("confirmSlip"),
  cancelSlip: document.getElementById("cancelSlip"),
  breathCircle: document.getElementById("breathCircle"),
  startBreath: document.getElementById("startBreath"),
  stopBreath: document.getElementById("stopBreath"),
  craveSteps: document.getElementById("craveSteps"),
  craveNote: document.getElementById("craveNote"),
  logCrave: document.getElementById("logCrave"),
  checkinForm: document.getElementById("checkinForm"),
  wasSmokeFree: document.getElementById("wasSmokeFree"),
  mood: document.getElementById("mood"),
  trigger: document.getElementById("trigger"),
  entries: document.getElementById("entries"),
  settingsForm: document.getElementById("settingsForm"),
  quitDate: document.getElementById("quitDate"),
  baseline: document.getElementById("baseline"),
  price: document.getElementById("price"),
  packSize: document.getElementById("packSize"),
  support: document.getElementById("support"),
};

// Data access
const store = {
  getProfile() {
    const raw = localStorage.getItem("cb_profile");
    return raw ? JSON.parse(raw) : null;
  },
  saveProfile(data) {
    localStorage.setItem("cb_profile", JSON.stringify(data));
  },
  getLogs() {
    const raw = localStorage.getItem("cb_logs");
    return raw ? JSON.parse(raw) : [];
  },
  saveLogs(list) {
    localStorage.setItem("cb_logs", JSON.stringify(list));
  },
};

// Tabs
els.tabs.forEach((b) => {
  b.addEventListener("click", () => {
    els.tabs.forEach((t) => t.classList.remove("current"));
    b.classList.add("current");
    const tab = b.dataset.tab;
    els.panels.forEach((p) => p.classList.remove("visible"));
    document.getElementById(tab).classList.add("visible");
  });
});

// Initial state
const stepsList = [
  "Delay the decision, start the five minute breathe cycle",
  "Drink water",
  "Distract yourself, walk to a different room, stretch, do ten squats",
  "Dialogue with the thought, say out loud why you are quitting",
  "Dial your support contact if you need a voice",
];

function renderSteps() {
  els.craveSteps.innerHTML = stepsList.map((s) => `<li>${s}</li>`).join("");
}
renderSteps();

// Breathing guide: 4 in, 7 hold, 8 out, loop for 5 minutes
let breathTimer = null;
let breathEndAt = null;

function startBreath() {
  const durationMs = 5 * 60 * 1000;
  breathEndAt = Date.now() + durationMs;
  animateCycle();
}
function stopBreath() {
  clearTimeout(breathTimer);
  breathTimer = null;
  els.breathCircle.textContent = "Ready";
  els.breathCircle.style.transform = "scale(1)";
}

function animateCycle() {
  if (Date.now() > breathEndAt) {
    stopBreath();
    return;
  }
  phase("Breathe in", 4000, 1.0, 1.25, () => {
    phase("Hold", 7000, 1.25, 1.25, () => {
      phase("Breathe out", 8000, 1.25, 0.9, () => {
        setTimeout(animateCycle, 250);
      });
    });
  });
}
function phase(text, ms, from, to, done) {
  const start = performance.now();
  const el = els.breathCircle;
  el.textContent = text;
  function tick(now) {
    const t = Math.min(1, (now - start) / ms);
    const scale = from + (to - from) * t;
    el.style.transform = `scale(${scale})`;
    if (t < 1) {
      breathTimer = requestAnimationFrame(tick);
    } else {
      done();
    }
  }
  breathTimer = requestAnimationFrame(tick);
}

els.startBreath.addEventListener("click", startBreath);
els.stopBreath.addEventListener("click", stopBreath);

// Log craving
els.logCrave.addEventListener("click", () => {
  const logs = store.getLogs();
  logs.push({
    type: "craving",
    at: new Date().toISOString(),
    note: els.craveNote.value.trim(),
  });
  store.saveLogs(logs);
  els.craveNote.value = "";
  alert("Craving logged");
  refresh();
});

// Buttons
els.btnCrave.addEventListener("click", () => {
  document.querySelector('[data-tab="crave"]').click();
  startBreath();
});

els.btnCheckIn.addEventListener("click", () => {
  document.querySelector('[data-tab="journal"]').click();
  els.wasSmokeFree.focus();
});

els.btnSlip.addEventListener("click", () => {
  if (typeof els.slipDialog.showModal === "function") {
    els.slipDialog.showModal();
  } else {
    alert(
      "Your browser does not support dialogs. Log a slip in the Journal instead."
    );
  }
});

els.cancelSlip.addEventListener("click", () => els.slipDialog.close());

els.confirmSlip.addEventListener("click", () => {
  const note = els.slipNote.value.trim();
  const logs = store.getLogs();
  logs.push({ type: "slip", at: new Date().toISOString(), note });
  store.saveLogs(logs);
  els.slipNote.value = "";
  els.slipDialog.close();
  // reset streak
  localStorage.setItem("cb_streakStart", new Date().toISOString());
  refresh();
});

// Settings
els.settingsForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    quitDate: els.quitDate.value,
    baseline: Number(els.baseline.value || 0),
    price: Number(els.price.value || 0),
    packSize: Number(els.packSize.value || 20),
    support: els.support.value.trim(),
  };
  store.saveProfile(data);
  if (!localStorage.getItem("cb_streakStart")) {
    localStorage.setItem("cb_streakStart", new Date().toISOString());
  }
  alert("Plan saved");
  refresh();
});

// Journal check in
els.checkinForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const logs = store.getLogs();
  logs.push({
    type: "checkin",
    at: new Date().toISOString(),
    smokeFree: els.wasSmokeFree.checked,
    mood: els.mood.value.trim(),
    trigger: els.trigger.value.trim(),
  });
  store.saveLogs(logs);
  els.mood.value = "";
  els.trigger.value = "";
  els.wasSmokeFree.checked = false;
  refresh();
});

// Computations
function diffHuman(fromIso) {
  if (!fromIso) return null;
  const from = new Date(fromIso);
  const now = new Date();
  const ms = now - from;
  const secs = Math.floor(ms / 1000);
  const mins = Math.floor(secs / 60);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  const parts = [];
  if (days) parts.push(days + " days");
  if (hours % 24) parts.push((hours % 24) + " hours");
  if (mins % 60 && days < 1) parts.push((mins % 60) + " minutes");
  return parts.length ? parts.join(" ") : "just now";
}

function computeMoneySaved(profile) {
  if (!profile || !profile.quitDate) return 0;
  const start = new Date(profile.quitDate + "T00:00:00");
  const now = new Date();
  const days = Math.max(0, Math.floor((now - start) / 86400000));
  if (!profile.packSize || !profile.price) return 0;
  const packsAvoided = (profile.baseline * days) / profile.packSize;
  return packsAvoided * profile.price;
}

function computeCigsNotSmoked(profile) {
  if (!profile || !profile.quitDate) return 0;
  const start = new Date(profile.quitDate + "T00:00:00");
  const now = new Date();
  const days = Math.max(0, Math.floor((now - start) / 86400000));
  return profile.baseline * days;
}

function getStreakDays() {
  const s = localStorage.getItem("cb_streakStart");
  if (!s) return 0;
  const start = new Date(s);
  const days = Math.floor((Date.now() - start.getTime()) / 86400000);
  return Math.max(0, days);
}

function badgesFor(days) {
  const map = [
    { d: 1, label: "Day one" },
    { d: 3, label: "Three days" },
    { d: 7, label: "One week" },
    { d: 14, label: "Two weeks" },
    { d: 30, label: "One month" },
    { d: 90, label: "Three months" },
    { d: 180, label: "Six months" },
    { d: 365, label: "One year" },
  ];
  return map.filter((m) => days >= m.d);
}

function milestoneItems(profile) {
  if (!profile || !profile.quitDate) return [];
  const start = new Date(profile.quitDate + "T00:00:00");
  const now = new Date();
  const hours = Math.floor((now - start) / 3600000);
  const days = Math.floor(hours / 24);
  const ms = [];
  ms.push({
    label: "20 minutes, heart rate starts to normalise",
    ok: hours >= 0.33,
  });
  ms.push({ label: "1 day, carbon monoxide levels drop", ok: days >= 1 });
  ms.push({
    label: "2 days, senses of taste and smell improve",
    ok: days >= 2,
  });
  ms.push({
    label: "1 to 3 months, lung function begins to improve",
    ok: days >= 30,
  });
  ms.push({ label: "1 year, heart disease risk reduced", ok: days >= 365 });
  return ms;
}

// Render
function refresh() {
  const profile = store.getProfile();
  if (profile) {
    els.quitDate.value = profile.quitDate || "";
    els.baseline.value = profile.baseline || "";
    els.price.value = profile.price || "";
    els.packSize.value = profile.packSize || "";
    els.support.value = profile.support || "";
  }

  els.timeSinceQuit.textContent =
    profile && profile.quitDate
      ? diffHuman(profile.quitDate + "T00:00:00")
      : "Set your quit date in Settings";
  const money = computeMoneySaved(profile);
  els.moneySaved.textContent = fmt.format(money);
  els.cigsNotSmoked.textContent = computeCigsNotSmoked(profile);

  const streak = getStreakDays();
  els.streakDays.textContent = streak + " days";
  els.streakProgress.style.width =
    Math.min(100, Math.floor((streak / 7) * 100)) + "%";

  // milestones
  const ms = milestoneItems(profile);
  els.milestones.innerHTML = ms
    .map((m) => `<li class="${m.ok ? "ok" : ""}">${m.label}</li>`)
    .join("");

  // badges
  els.badges.innerHTML = badgesFor(streak)
    .map((b) => `<span class="badge">${b.label}</span>`)
    .join("");

  // entries list
  const logs = store.getLogs().slice().reverse();
  els.entries.innerHTML = logs
    .map((log) => {
      const date = new Date(log.at).toLocaleString();
      if (log.type === "checkin") {
        return `<div class="entry"><strong>${date}</strong><br>${
          log.smokeFree ? "Smoke free" : "Slip or unsure"
        } • Mood: ${escapeHtml(log.mood)} • Triggers: ${escapeHtml(
          log.trigger
        )}</div>`;
      }
      if (log.type === "slip") {
        return `<div class="entry"><strong>${date}</strong><br>Slip • Note: ${escapeHtml(
          log.note
        )}</div>`;
      }
      if (log.type === "craving") {
        return `<div class="entry"><strong>${date}</strong><br>Craving • Note: ${escapeHtml(
          log.note
        )}</div>`;
      }
      return `<div class="entry"><strong>${date}</strong><br>${escapeHtml(
        JSON.stringify(log)
      )}</div>`;
    })
    .join("");
}

function escapeHtml(s) {
  return (s || "").replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
        m
      ])
  );
}

// Kick off
refresh();
setInterval(refresh, 60 * 1000); // keep timers fresh

{
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  document.getElementById('quitDate').max = today.toISOString().slice(0, 10);
}
