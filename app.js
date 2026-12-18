const STORAGE_KEY = "ramadan_khair_state_v1";

const SECTION_LABELS = {
  special: "أعمال اليوم الخاصة",
  morning: "أعمال الصباح والسحر",
  daytime: "أعمال النهار والقرآن",
  night: "بعد العشائين والليل"
};

const DEFAULT_FIXED = [
  {
    id: "fixed-quran",
    section: "daytime",
    tier: "core",
    title: "الورد القرآني اليومي",
    meta: "جزء يومياً",
    text: "تلاوة القرآن الكريم واستقبال الشهر به، والحرص على ختمة واحدة أو أكثر خلال شهر رمضان."
  }
];

const DAY_SPECIALS = {
  1: { title: "الليلة الأولى — الاستهلال وزيارة الحسين (ع)", tier: "core", text: "الغسل، زيارة الإمام الحسين (ع)، ودعاء الجوشن الكبير ودعاء دخول الشهر." },
  6: { title: "اليوم السادس — بيعة الإمام الرضا (ع)", tier: "full", text: "الصدقة والمبرة وصلاة ركعتين." },
  12: { title: "اليوم الثاني عشر — يوم المؤاخاة", tier: "full", text: "ذكرى المؤاخاة ونزول الإنجيل." },
  15: { title: "ليلة النصف — ولادة الإمام الحسن (ع)", tier: "core", text: "الغسل، زيارة الحسين (ع)، صلاة الليالي البيض، وصلاة مائة ركعة." },
  17: { title: "اليوم السابع عشر — معركة بدر", tier: "full", text: "الغسل وإحياء الليلة." },
  19: { title: "ليلة القدر الأولى (19)", tier: "core", text: "الغسل، الإحياء، الاستغفار 100، اللعن 100، ودعاء الجوشن الكبير." },
  21: { title: "ليلة القدر الثانية (21) — شهادة أمير المؤمنين (ع)", tier: "core", text: "الغسل، الإحياء، الصلاة، ودعاء ليلة القدر." },
  23: { title: "ليلة القدر الثالثة (23) — ليلة الجهني", tier: "core", text: "الغسل، الإحياء، زيارة الحسين (ع)، السور الأربع، وأدعية الليلة." },
  30: { title: "الليلة الأخيرة ووداع الشهر", tier: "core", text: "الغسل، التكبير، دعاء ختم القرآن، ووداع شهر رمضان." }
};

const state = loadState();
let currentDay = state.currentDay || 1;
let currentFilter = "all";
let hideDone = false;
let activePresetGoal = 100;
let activePresetType = "istighfar";
let readerCounter = 0;
let activeReaderItem = null;

function showDebugNotice(msg) {
  const main = document.getElementById("appMain");
  if (!main) return;
  let box = document.getElementById("debugNotice");
  if (!box) {
    box = document.createElement("div");
    box.id = "debugNotice";
    box.style.cssText = "margin:0 0 12px;padding:10px 12px;border-radius:10px;border:1px solid #9e2a2b;background:#fff5f5;color:#7a1c1d;font-size:0.9rem;";
    main.prepend(box);
  }
  box.textContent = msg;
}

window.addEventListener("error", (e) => {
  if (e && e.message) {
    showDebugNotice(`تنبيه برمجي: ${e.message}`);
  }
});

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      currentDay: Number(parsed.currentDay) || 1,
      theme: parsed.theme === "dark" ? "dark" : "paper",
      font: parsed.font || "font-amiri",
      fontSize: Number(parsed.fontSize) || 22,
      done: parsed.done && typeof parsed.done === "object" ? parsed.done : {},
      tasbih: Number(parsed.tasbih) || 0,
      goals: Object.assign({ istighfar: 0, tahlil: 0, ikhlas: 0 }, parsed.goals || {}),
      scrollPos: parsed.scrollPos && typeof parsed.scrollPos === "object" ? parsed.scrollPos : {}
    };
  } catch {
    return {
      currentDay: 1, theme: "paper", font: "font-amiri", fontSize: 22,
      done: {}, tasbih: 0, goals: { istighfar: 0, tahlil: 0, ikhlas: 0 }, scrollPos: {}
    };
  }
}

function saveState() {
  state.currentDay = currentDay;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function getFullIftitahText() {
  const rawParts = [
    window.RAMADAN_IFTITAH_TEXT,
    window.RAMADAN_IFTITAH_PART_2,
    window.RAMADAN_IFTITAH_PART_3,
    window.RAMADAN_IFTITAH_PART_4
  ]
    .map(p => (typeof p === "string" ? p.trim() : ""))
    .filter(Boolean);

  if (!rawParts.length) return "";

  const base = rawParts[0];
  const extras = rawParts.slice(1).filter(part => {
    const probe = part.slice(0, 45).trim();
    return probe && !base.includes(probe);
  });

  return [base, ...extras].join("\n\n").trim();
}

function isIftitahItem(item) {
  if (!item) return false;
  return (
    item.id === "fixed-iftitah-full" ||
    item.id === "fixed-iftitah" ||
    (typeof item.title === "string" && item.title.includes("دعاء الافتتاح"))
  );
}

function resolveItemText(item) {
  if (isIftitahItem(item)) {
    const full = getFullIftitahText();
    if (full) return full;
  }
  return item && typeof item.text === "string" ? item.text : "";
}

function getDayItems(day) {
  const extraFixed = Array.isArray(window.RAMADAN_FIXED_EXTRA) ? window.RAMADAN_FIXED_EXTRA : [];
  const mergedFixed = [...DEFAULT_FIXED, ...extraFixed].map(entry => {
    if (!entry || typeof entry !== "object") return null;
    if (isIftitahItem(entry)) {
      const full = getFullIftitahText();
      return full ? { ...entry, text: full } : { ...entry };
    }
    return { ...entry };
  }).filter(Boolean);

  const items = mergedFixed.map((x, idx) => ({
    ...x,
    key: `d${day}-${x.id || "extra"}-${idx}`
  }));

  const dayEntries = (window.RAMADAN_DAYS && Array.isArray(window.RAMADAN_DAYS[day]))
    ? window.RAMADAN_DAYS[day]
    : [];

  const hasCustomSpecial = dayEntries.some(e => e && e.section === "special");
  const special = DAY_SPECIALS[day];
  if (special && !hasCustomSpecial) {
    items.unshift({
      id: `special-${day}`,
      key: `d${day}-special`,
      section: "special",
      tier: special.tier,
      title: special.title,
      meta: "من ملف ramadan.pdf",
      text: special.text
    });
  }

  dayEntries.forEach((c, idx) => {
    if (c && typeof c === "object") {
      items.push({ ...c, key: `d${day}-custom-${idx}` });
    }
  });

  return items;
}

function renderToday() {
  try {
    const dayTitle = document.getElementById("dayTitle");
    const daySubtitle = document.getElementById("daySubtitle");
    const container = document.getElementById("sectionsContainer");
    if (!container) return;

    if (dayTitle) dayTitle.textContent = `${currentDay} رمضان`;
    if (daySubtitle) {
      daySubtitle.textContent = (DAY_SPECIALS[currentDay] && DAY_SPECIALS[currentDay].title) || "أعمال اليوم والليلة";
    }

    container.innerHTML = "";
    const items = getDayItems(currentDay).filter(item => {
      if (currentFilter !== "all" && item.tier !== currentFilter) return false;
      if (hideDone && state.done[item.key]) return false;
      return true;
    });

    Object.keys(SECTION_LABELS).forEach(secKey => {
      const group = items.filter(i => i.section === secKey);
      if (!group.length) return;

      const card = document.createElement("div");
      card.className = "section-card";

      const heading = document.createElement("h2");
      heading.className = "section-heading";
      heading.textContent = SECTION_LABELS[secKey];
      card.appendChild(heading);

      group.forEach(item => {
        const done = !!state.done[item.key];
        const row = document.createElement("div");
        row.className = `item-row ${done ? "done" : ""}`;

        const checkBtn = document.createElement("button");
        checkBtn.type = "button";
        checkBtn.className = "check-btn";
        checkBtn.setAttribute("aria-label", "إنجاز");
        checkBtn.textContent = done ? "✓" : "";
        checkBtn.onclick = () => {
          state.done[item.key] = !state.done[item.key];
          saveState();
          renderToday();
          renderGrid();
        };

        const mainBtn = document.createElement("button");
        mainBtn.type = "button";
        mainBtn.className = "item-main";
        mainBtn.innerHTML = `<span class="item-title"></span><span class="item-meta"></span>`;
        mainBtn.querySelector(".item-title").textContent = item.title || "عمل عبادي";
        mainBtn.querySelector(".item-meta").textContent = item.meta || "";
        mainBtn.onclick = () => openReader(item);

        row.appendChild(checkBtn);
        row.appendChild(mainBtn);
        card.appendChild(row);
      });

      container.appendChild(card);
    });
  } catch (err) {
    showDebugNotice(`تعذر رسم البطاقات: ${err.message}`);
  }
}

function renderGrid() {
  const grid = document.getElementById("daysGrid");
  if (!grid) return;
  grid.innerHTML = "";
  let completedDays = 0;

  for (let d = 1; d <= 30; d++) {
    const items = getDayItems(d);
    const doneCount = items.filter(i => state.done[i.key]).length;
    const isComplete = items.length > 0 && doneCount === items.length;
    if (isComplete) completedDays++;

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = `day-cell ${isComplete ? "complete" : ""}`;
    cell.innerHTML = `<strong>${d}</strong><br><small>${doneCount}/${items.length}</small>`;
    cell.onclick = () => {
      currentDay = d;
      saveState();
      switchTab("today");
      renderToday();
    };
    grid.appendChild(cell);
  }

  const pct = Math.round((completedDays / 30) * 100);
  const txt = document.getElementById("monthProgressText");
  const bar = document.getElementById("monthProgressBar");
  if (txt) txt.textContent = `إنجاز الشهر: ${pct}% (${completedDays}/30 يوم)`;
  if (bar) bar.style.width = `${pct}%`;
}

function renderTasbih() {
  const countEl = document.getElementById("tasbihCount");
  const goalEl = document.getElementById("tasbihGoalLabel");
  const goalsEl = document.getElementById("goalsList");
  if (countEl) countEl.textContent = String(state.tasbih);
  if (goalEl) goalEl.textContent = `الهدف: ${activePresetGoal}`;
  if (goalsEl) {
    goalsEl.innerHTML = `
      <div class="goal-row"><span>الاستغفار الشهري</span><strong>${state.goals.istighfar} / 1000</strong></div>
      <div class="goal-row"><span>التهليل الشهري</span><strong>${state.goals.tahlil} / 1000</strong></div>
      <div class="goal-row"><span>الإخلاص الشهري</span><strong>${state.goals.ikhlas} / 1000</strong></div>
    `;
  }
}

function openReader(item) {
  const modal = document.getElementById("readerModal");
  const body = document.getElementById("readerBody");
  const title = document.getElementById("readerTitle");
  const counterBtn = document.getElementById("readerCounterBtn");
  if (!modal || !body) return;

  activeReaderItem = item;
  if (title) title.textContent = item.title || "";
  body.textContent = resolveItemText(item);
  readerCounter = 0;
  if (counterBtn) counterBtn.textContent = "عدّاد: 0";
  modal.classList.remove("hidden");

  body.scrollTop = Number(state.scrollPos[item.key]) || 0;
  body.onscroll = () => {
    state.scrollPos[item.key] = body.scrollTop;
    saveState();
  };
}

function refreshOpenReaderIfNeeded() {
  if (!activeReaderItem || !isIftitahItem(activeReaderItem)) return;
  const modal = document.getElementById("readerModal");
  const body = document.getElementById("readerBody");
  if (!modal || !body || modal.classList.contains("hidden")) return;
  const full = getFullIftitahText();
  if (full && body.textContent !== full) {
    body.textContent = full;
  }
}

function switchTab(tab) {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  const target = document.getElementById(`tab-${tab}`);
  if (target) target.classList.add("active");
}

function applySettings() {
  document.body.classList.toggle("theme-dark", state.theme === "dark");
  document.body.classList.remove("font-amiri", "font-noto", "font-system");
  document.body.classList.add(state.font);
  document.documentElement.style.setProperty("--reader-size", `${state.fontSize}px`);

  const fontSelect = document.getElementById("fontSelect");
  const range = document.getElementById("fontSizeRange");
  const val = document.getElementById("fontSizeVal");
  if (fontSelect) fontSelect.value = state.font;
  if (range) range.value = String(state.fontSize);
  if (val) val.textContent = String(state.fontSize);
}

const prevBtn = document.getElementById("prevDayBtn");
const nextBtn = document.getElementById("nextDayBtn");
const themeBtn = document.getElementById("themeToggleBtn");
const hideBtn = document.getElementById("hideDoneBtn");
const tapBtn = document.getElementById("tasbihTapBtn");
const resetBtn = document.getElementById("tasbihResetBtn");
const closeReaderBtn = document.getElementById("closeReaderBtn");
const readerCounterBtn = document.getElementById("readerCounterBtn");
const fontSelect = document.getElementById("fontSelect");
const fontSizeRange = document.getElementById("fontSizeRange");
const exportBtn = document.getElementById("exportBtn");
const importInput = document.getElementById("importInput");
const clearAllBtn = document.getElementById("clearAllBtn");

if (prevBtn) prevBtn.onclick = () => { currentDay = currentDay > 1 ? currentDay - 1 : 30; saveState(); renderToday(); };
if (nextBtn) nextBtn.onclick = () => { currentDay = currentDay < 30 ? currentDay + 1 : 1; saveState(); renderToday(); };
if (themeBtn) themeBtn.onclick = () => { state.theme = state.theme === "dark" ? "paper" : "dark"; saveState(); applySettings(); };

document.querySelectorAll(".nav-btn").forEach(b => { b.onclick = () => switchTab(b.dataset.tab); });

document.querySelectorAll(".filter-btn[data-filter]").forEach(btn => {
  btn.onclick = () => {
    currentFilter = btn.dataset.filter;
    document.querySelectorAll(".filter-btn[data-filter]").forEach(b => b.classList.toggle("active", b === btn));
    renderToday();
  };
});

if (hideBtn) {
  hideBtn.onclick = () => {
    hideDone = !hideDone;
    hideBtn.classList.toggle("active", hideDone);
    renderToday();
  };
}

document.querySelectorAll(".tasbih-presets .chip").forEach((chip, idx) => {
  chip.onclick = () => {
    activePresetGoal = Number(chip.dataset.goal) || 100;
    activePresetType = idx === 0 ? "istighfar" : idx === 1 ? "tahlil" : "ikhlas";
    document.querySelectorAll(".tasbih-presets .chip").forEach(c => c.classList.toggle("active", c === chip));
    renderTasbih();
  };
});

if (tapBtn) {
  tapBtn.onclick = () => {
    state.tasbih++;
    state.goals[activePresetType] = (state.goals[activePresetType] || 0) + 1;
    if (navigator.vibrate) navigator.vibrate(18);
    saveState();
    renderTasbih();
  };
}

if (resetBtn) resetBtn.onclick = () => { state.tasbih = 0; saveState(); renderTasbih(); };
if (closeReaderBtn) {
  closeReaderBtn.onclick = () => {
    activeReaderItem = null;
    document.getElementById("readerModal").classList.add("hidden");
  };
}
if (readerCounterBtn) readerCounterBtn.onclick = () => { readerCounter++; readerCounterBtn.textContent = `عدّاد: ${readerCounter}`; };

if (fontSelect) fontSelect.onchange = (e) => { state.font = e.target.value; saveState(); applySettings(); };
if (fontSizeRange) fontSizeRange.oninput = (e) => { state.fontSize = Number(e.target.value) || 22; saveState(); applySettings(); };

if (exportBtn) {
  exportBtn.onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ramadan-khair-backup.json";
    a.click();
  };
}

if (importInput) {
  importInput.onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const data = JSON.parse(await file.text());
    Object.assign(state, data);
    saveState();
    applySettings();
    renderToday();
    renderGrid();
    renderTasbih();
  };
}

if (clearAllBtn) {
  clearAllBtn.onclick = () => {
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  };
}

function bootApp() {
  applySettings();
  renderToday();
  renderGrid();
  renderTasbih();
  refreshOpenReaderIfNeeded();
}

bootApp();
window.addEventListener("load", bootApp);
setTimeout(bootApp, 400);
