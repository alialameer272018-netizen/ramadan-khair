const STORAGE_KEY = "ramadan_khair_state_v1";

const SECTION_LABELS = {
  special: "أعمال اليوم الخاصة",
  morning: "أعمال الصباح والسحر",
  daytime: "أعمال النهار والقرآن",
  night: "بعد العشائين والليل"
};

const DEFAULT_FIXED = [
  {
    id: "fixed-iftar",
    section: "night",
    tier: "core",
    title: "مستحبات الإفطار والدعاء",
    meta: "ص 23–29",
    text: "١- «يا عظيم يا عظيم يا عظيم، أنت الله الذي لا إله إلا أنت، اغفر لي الذنب العظيم، إنه لا يغفر الذنب العظيم إلا أنت يا عظيم».\n٢- «اللهم لك صمنا وعلى رزقك أفطرنا، فتقبله منا، ذهب الظمأ، وابتلت العروق، وبقي الأجر».\n٣- «اللهم لك صمنا وعلى رزقك أفطرنا، فتقبل منا إنك أنت السميع العليم».\n٤- عند أول لقمة: «اللهم يا واسع المغفرة، اغفر لي».\n٥- قراءة سورة القدر عند السحور وعند الإفطار."
  },
  {
    id: "fixed-iftitah",
    section: "night",
    tier: "full",
    title: "دعاء الافتتاح",
    meta: "كل ليلة • ص 36–46",
    text: "«اللَّهُمَّ إِنِّي أَفْتَتِحُ الثَّنَاءَ بِحَمْدِكَ، وَأَنْتَ مُسَدِّدٌ لِلصَّوَابِ بِمَنِّكَ...» (يُقرأ في كل ليلة من شهر رمضان؛ ويمكن استكمال بقية النصوص من ملفات البيانات المرفقة)."
  },
  {
    id: "fixed-quran",
    section: "daytime",
    tier: "core",
    title: "الورد القرآني اليومي",
    meta: "جزء يومياً",
    text: "تلاوة القرآن الكريم واستقبال الشهر به، والحرص على ختمة واحدة أو أكثر خلال شهر رمضان."
  },
  {
    id: "fixed-sahar",
    section: "morning",
    tier: "full",
    title: "أعمال السحر والصباح",
    meta: "قبل الفجر • ص 49–50",
    text: "• السحور ولو بجرع الماء.\n• الاستغفار بالأسحار.\n• قراءة «إنا أنزلناه في ليلة القدر» عند السحور وعند الإفطار."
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

function loadState() {
  try {
    return Object.assign({
      currentDay: 1,
      theme: "paper",
      font: "font-amiri",
      fontSize: 22,
      done: {},
      tasbih: 0,
      goals: { istighfar: 0, tahlil: 0, ikhlas: 0 },
      scrollPos: {}
    }, JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"));
  } catch {
    return {
      currentDay: 1,
      theme: "paper",
      font: "font-amiri",
      fontSize: 22,
      done: {},
      tasbih: 0,
      goals: { istighfar: 0, tahlil: 0, ikhlas: 0 },
      scrollPos: {}
    };
  }
}

function saveState() {
  state.currentDay = currentDay;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getDayItems(day) {
  const extraFixed = Array.isArray(window.RAMADAN_FIXED_EXTRA) ? window.RAMADAN_FIXED_EXTRA : [];
  const replacedIds = new Set(["fixed-iftar", "fixed-iftitah", "fixed-sahar", "fixed-daily-dua"]);
  const baseFixed = DEFAULT_FIXED.filter(x => !replacedIds.has(x.id));
  const items = [...baseFixed, ...extraFixed].map(x => ({ ...x, key: `d${day}-${x.id}` }));

  const dayEntries = (window.RAMADAN_DAYS && window.RAMADAN_DAYS[day]) || [];
  const hasDayDua = dayEntries.some(e => e.section === "daytime" && e.title.includes("دعاء اليوم"));

  if (!hasDayDua) {
    items.unshift({
      id: `daily-dua-${day}`,
      key: `d${day}-daily-dua`,
      section: "daytime",
      tier: "core",
      title: `دعاء اليوم ${day} من شهر رمضان`,
      meta: "أعمال شهر رمضان",
      text: "يُرجى التأكد من تحميل ملفات data-days.js وdata-days-2.js في index.html."
    });
  }

  const special = DAY_SPECIALS[day];
  if (special) {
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
    items.push({ ...c, key: `d${day}-custom-${idx}` });
  });

  return items;
}

function renderToday() {
  document.getElementById("dayTitle").textContent = `${currentDay} رمضان`;
  document.getElementById("daySubtitle").textContent = DAY_SPECIALS[currentDay]?.title || "أعمال اليوم والليلة";

  const container = document.getElementById("sectionsContainer");
  container.innerHTML = "";
  const items = getDayItems(currentDay).filter(item => {
    if (currentFilter !== "all" && item.tier !== currentFilter) return false;
    if (hideDone && state.done[item.key]) return false;
    return true;
  });

  Object.entries(SECTION_LABELS).forEach(([secKey, secTitle]) => {
    const group = items.filter(i => i.section === secKey);
    if (!group.length) return;
    const card = document.createElement("div");
    card.className = "section-card";
    card.innerHTML = `<h2 class="section-heading">${secTitle}</h2>`;

    group.forEach(item => {
      const done = !!state.done[item.key];
      const row = document.createElement("div");
      row.className = `item-row ${done ? "done" : ""}`;
      row.innerHTML = `
        <button class="check-btn" aria-label="إنجاز">${done ? "✓" : ""}</button>
        <button class="item-main">
          <span class="item-title">${item.title}</span>
          <span class="item-meta">${item.meta}</span>
        </button>
      `;
      row.querySelector(".check-btn").onclick = () => {
        state.done[item.key] = !state.done[item.key];
        saveState();
        renderToday();
        renderGrid();
      };
      row.querySelector(".item-main").onclick = () => openReader(item);
      card.appendChild(row);
    });
    container.appendChild(card);
  });
}

function renderGrid() {
  const grid = document.getElementById("daysGrid");
  grid.innerHTML = "";
  let completedDays = 0;

  for (let d = 1; d <= 30; d++) {
    const items = getDayItems(d);
    const doneCount = items.filter(i => state.done[i.key]).length;
    const isComplete = items.length > 0 && doneCount === items.length;
    if (isComplete) completedDays++;

    const cell = document.createElement("button");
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
  document.getElementById("monthProgressText").textContent = `إنجاز الشهر: ${pct}% (${completedDays}/30 يوم)`;
  document.getElementById("monthProgressBar").style.width = `${pct}%`;
}

function renderTasbih() {
  document.getElementById("tasbihCount").textContent = state.tasbih;
  document.getElementById("tasbihGoalLabel").textContent = `الهدف: ${activePresetGoal}`;
  document.getElementById("goalsList").innerHTML = `
    <div class="goal-row"><span>الاستغفار الشهري</span><strong>${state.goals.istighfar} / 1000</strong></div>
    <div class="goal-row"><span>التهليل الشهري</span><strong>${state.goals.tahlil} / 1000</strong></div>
    <div class="goal-row"><span>الإخلاص الشهري</span><strong>${state.goals.ikhlas} / 1000</strong></div>
  `;
}

function openReader(item) {
  const modal = document.getElementById("readerModal");
  const body = document.getElementById("readerBody");
  document.getElementById("readerTitle").textContent = item.title;
  body.textContent = item.text;
  readerCounter = 0;
  document.getElementById("readerCounterBtn").textContent = "عدّاد: 0";
  modal.classList.remove("hidden");
  body.scrollTop = state.scrollPos[item.key] || 0;
  body.onscroll = () => {
    state.scrollPos[item.key] = body.scrollTop;
    saveState();
  };
}

function switchTab(tab) {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  document.getElementById(`tab-${tab}`).classList.add("active");
}

function applySettings() {
  document.body.classList.toggle("theme-dark", state.theme === "dark");
  document.body.classList.remove("font-amiri", "font-noto", "font-system");
  document.body.classList.add(state.font);
  document.documentElement.style.setProperty("--reader-size", `${state.fontSize}px`);
  document.getElementById("fontSelect").value = state.font;
  document.getElementById("fontSizeRange").value = state.fontSize;
  document.getElementById("fontSizeVal").textContent = state.fontSize;
}

document.getElementById("prevDayBtn").onclick = () => {
  currentDay = currentDay > 1 ? currentDay - 1 : 30;
  saveState();
  renderToday();
};

document.getElementById("nextDayBtn").onclick = () => {
  currentDay = currentDay < 30 ? currentDay + 1 : 1;
  saveState();
  renderToday();
};

document.getElementById("themeToggleBtn").onclick = () => {
  state.theme = state.theme === "dark" ? "paper" : "dark";
  saveState();
  applySettings();
};

document.querySelectorAll(".nav-btn").forEach(b => {
  b.onclick = () => switchTab(b.dataset.tab);
});

document.querySelectorAll(".filter-btn[data-filter]").forEach(btn => {
  btn.onclick = () => {
    currentFilter = btn.dataset.filter;
    document.querySelectorAll(".filter-btn[data-filter]").forEach(b => b.classList.toggle("active", b === btn));
    renderToday();
  };
});

document.getElementById("hideDoneBtn").onclick = (e) => {
  hideDone = !hideDone;
  e.target.classList.toggle("active", hideDone);
  renderToday();
};

document.querySelectorAll(".tasbih-presets .chip").forEach((chip, idx) => {
  chip.onclick = () => {
    activePresetGoal = Number(chip.dataset.goal);
    activePresetType = idx === 0 ? "istighfar" : idx === 1 ? "tahlil" : "ikhlas";
    document.querySelectorAll(".tasbih-presets .chip").forEach(c => c.classList.toggle("active", c === chip));
    renderTasbih();
  };
});

document.getElementById
