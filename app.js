const starterTasks = ["Add your first task in the path designer"];

const defaultPathData = {
  love: {
    icon: "♡",
    name: "Love",
    level: 1,
    title: "Design Your First Milestone",
    progress: 0,
    color: "#ff4c9d",
    quote: '"Start by designing the relationships you want to nurture."',
    why: "I want to build deeper, warmer, more intentional relationships.",
    milestones: [
      {
        level: "Level 1",
        title: "Design Your First Milestone",
        state: "current",
        rewardIcon: "♡",
        reward: "Choose your first reward",
        tasks: starterTasks
      }
    ]
  },
  health: {
    icon: "♙",
    name: "Health",
    level: 1,
    title: "Design Your First Milestone",
    progress: 0,
    color: "#39ff72",
    quote: '"Start by designing the body and energy you want to build."',
    why: "I want the energy and confidence to show up fully.",
    milestones: [
      {
        level: "Level 1",
        title: "Design Your First Milestone",
        state: "current",
        rewardIcon: "♙",
        reward: "Choose your first reward",
        tasks: starterTasks
      }
    ]
  },
  wealth: {
    icon: "£",
    name: "Wealth",
    level: 1,
    title: "Design Your First Milestone",
    progress: 0,
    color: "#ffb322",
    quote: '"Start by designing the money habits you want to live by."',
    why: "I want freedom, stability, and options.",
    milestones: [
      {
        level: "Level 1",
        title: "Design Your First Milestone",
        state: "current",
        rewardIcon: "£",
        reward: "Choose your first reward",
        tasks: starterTasks
      }
    ]
  },
  happiness: {
    icon: "☺",
    name: "Happiness",
    level: 1,
    title: "Design Your First Milestone",
    progress: 0,
    color: "#27a5ff",
    quote: '"Start by designing the everyday joy you want to notice."',
    why: "I want my life to feel lighter, meaningful, and alive.",
    milestones: [
      {
        level: "Level 1",
        title: "Design Your First Milestone",
        state: "current",
        rewardIcon: "☺",
        reward: "Choose your first reward",
        tasks: starterTasks
      }
    ]
  }
};

const defaultSettings = {
  creatorName: "Disciplined Creator",
  creatorLevel: "Level 27",
  xp: 7450,
  xpTarget: 10000,
  streak: "23 Day Streak",
  crystals: "2,450",
  completedBase: 0,
  motion: true,
  sound: true,
  motionSpeed: 48,
  cloudSync: false,
  syncEndpoint: "",
  syncKey: "",
  paths: {
    love: { name: "Love", icon: "♡", color: "#ff4c9d", why: "I want to build deeper, warmer, more intentional relationships." },
    health: { name: "Health", icon: "♙", color: "#39ff72", why: "I want the energy and confidence to show up fully." },
    wealth: { name: "Wealth", icon: "£", color: "#ffb322", why: "I want freedom, stability, and options." },
    happiness: { name: "Happiness", icon: "☺", color: "#27a5ff", why: "I want my life to feel lighter, meaningful, and alive." }
  }
};

const pathStorageKey = "lifeMindmapPathsV6";
const settingsStorageKey = "lifeMindmapSettingsV2";
const stateStorageKey = "lifeMindmapStateV1";
const journalStorageKey = "lifeMindmapJournalV1";
const storage = new URLSearchParams(location.search).has("test") ? sessionStorage : localStorage;

const savedPaths = storage.getItem(pathStorageKey);
const savedSettings = storage.getItem(settingsStorageKey);
const savedState = storage.getItem(stateStorageKey);
const pathData = savedPaths ? JSON.parse(savedPaths) : structuredClone(defaultPathData);
let settings = savedSettings ? mergeSettings(JSON.parse(savedSettings)) : structuredClone(defaultSettings);
let currentPath = savedState ? JSON.parse(savedState).currentPath || "love" : "love";

const timeline = document.querySelector("#timeline");
const taskList = document.querySelector("#taskList");
const nextMilestones = document.querySelector("#nextMilestones");
const rewardCards = document.querySelector("#rewardCards");
const pathName = document.querySelector("#pathName");
const pathIcon = document.querySelector("#pathIcon");
const pathSubtitle = document.querySelector("#pathSubtitle");
const rewardTitle = document.querySelector("#rewardTitle");
const pathProgress = document.querySelector("#pathProgress");
const pathProgressBar = document.querySelector("#pathProgressBar");
const pathQuote = document.querySelector("#pathQuote");
const designerModal = document.querySelector("#designerModal");
const designerTitle = document.querySelector("#designerTitle");
const designerList = document.querySelector("#designerList");
const settingsModal = document.querySelector("#settingsModal");
const saveIndicator = document.querySelector("#saveIndicator");
const completedCount = document.querySelector("#completedCount");
const dailyFocusTitle = document.querySelector("#dailyFocusTitle");
const dailyFocusList = document.querySelector("#dailyFocusList");
const syncStatus = document.querySelector("#syncStatus");
const universe = document.querySelector(".universe");
const toast = document.querySelector("#toast");
const root = document.documentElement;
let universeScale = 1;
let saveTimer;
let toastTimer;
let physicsBodies = [];
let physicsReady = false;
let lastFrame = 0;
let cloudTimer;

function mergeSettings(saved) {
  const merged = structuredClone(defaultSettings);
  Object.assign(merged, saved);
  merged.paths = structuredClone(defaultSettings.paths);
  Object.entries(saved.paths || {}).forEach(([key, path]) => {
    merged.paths[key] = { ...merged.paths[key], ...path };
  });
  return merged;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function markSaving() {
  saveIndicator.textContent = "Saving";
  saveIndicator.classList.add("saving");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveIndicator.textContent = "Saved";
    saveIndicator.classList.remove("saving");
  }, 450);
}

function savePaths() {
  storage.setItem(pathStorageKey, JSON.stringify(pathData));
  markSaving();
  queueCloudSync();
}

function saveSettings() {
  storage.setItem(settingsStorageKey, JSON.stringify(settings));
  markSaving();
  queueCloudSync();
}

function saveState() {
  storage.setItem(stateStorageKey, JSON.stringify({ currentPath }));
  markSaving();
}

function buildSyncPayload() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    pathData,
    settings,
    state: { currentPath },
    journal: JSON.parse(storage.getItem(journalStorageKey) || "[]")
  };
}

function applySyncPayload(payload) {
  if (!payload || typeof payload !== "object") return;
  if (payload.pathData) {
    Object.keys(pathData).forEach((key) => delete pathData[key]);
    Object.assign(pathData, payload.pathData);
  }
  if (payload.settings) {
    settings = mergeSettings(payload.settings);
  }
  if (payload.state?.currentPath) {
    currentPath = payload.state.currentPath;
  }
  if (payload.journal) {
    storage.setItem(journalStorageKey, JSON.stringify(payload.journal));
  }
  normalizeAllPaths();
  applySettings();
  renderPath(currentPath);
  setupCirclePhysics();
}

function queueCloudSync() {
  if (!settings.cloudSync || !settings.syncEndpoint || new URLSearchParams(location.search).has("test")) return;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => syncCloud({ silent: true, pullFirst: false }), 1600);
}

async function syncCloud({ silent = false, pullFirst = true } = {}) {
  if (!settings.syncEndpoint) {
    syncStatus.textContent = "Local only";
    if (!silent) showToast("Add a sync endpoint in settings first.");
    return;
  }

  syncStatus.textContent = "Syncing...";
  const headers = { "Content-Type": "application/json" };
  if (settings.syncKey) headers.Authorization = `Bearer ${settings.syncKey}`;

  try {
    if (pullFirst) {
      const response = await fetch(settings.syncEndpoint, { headers });
      if (response.ok) {
        const payload = await response.json();
        applySyncPayload(payload);
      }
    }

    const pushResponse = await fetch(settings.syncEndpoint, {
      method: "PUT",
      headers,
      body: JSON.stringify(buildSyncPayload())
    });

    if (!pushResponse.ok) throw new Error("Sync endpoint rejected the update.");
    syncStatus.textContent = "Synced";
    if (!silent) showToast("Cloud sync complete.");
  } catch (error) {
    syncStatus.textContent = "Sync failed";
    if (!silent) showToast("Cloud sync failed. Check the endpoint/key.");
  }
}

function normalizedTasks(tasks) {
  return (tasks || starterTasks).map((task) => {
    if (typeof task === "string") {
      return { title: task, done: false };
    }
    return { title: task.title || "Untitled task", done: Boolean(task.done) };
  });
}

function coerceMilestone(item, fallbackIcon) {
  if (Array.isArray(item)) {
    return {
      level: item[0] || "Level 1",
      title: item[1] || "Design Your First Milestone",
      state: item[2] || "locked",
      rewardIcon: fallbackIcon,
      reward: item[3] || "Choose your reward",
      tasks: normalizedTasks(starterTasks)
    };
  }

  return {
    level: item.level || "Level 1",
    title: item.title || "Design Your First Milestone",
    state: item.state || "locked",
    rewardIcon: item.rewardIcon || fallbackIcon,
    reward: item.reward || "Choose your reward",
    tasks: normalizedTasks(item.tasks)
  };
}

function normalizeAllPaths() {
  Object.entries(defaultPathData).forEach(([key, defaults]) => {
    pathData[key] ||= structuredClone(defaults);
  });

  Object.values(pathData).forEach((path) => {
    const defaultKey = Object.keys(defaultPathData).find((key) => pathData[key] === path) || "love";
    path.why ||= defaultPathData[defaultKey].why;
    path.milestones = (path.milestones || []).map((item) => coerceMilestone(item, path.icon));
    if (!path.milestones.length) {
      path.milestones = structuredClone(defaultPathData.love.milestones).map((item) => coerceMilestone(item, path.icon));
    }
    if (!path.milestones.some((item) => item.state === "current")) {
      path.milestones[0].state = "current";
    }
  });
}

function applySettings() {
  document.querySelector("#creatorName").textContent = settings.creatorName;
  document.querySelector("#creatorLevel").textContent = settings.creatorLevel;
  const resources = document.querySelectorAll(".resource strong");
  resources[0].textContent = settings.streak;
  resources[1].textContent = settings.crystals;
  const xpTarget = Math.max(1, Number(settings.xpTarget) || 1);
  const xp = Math.max(0, Number(settings.xp) || 0);
  document.querySelector(".xp-copy strong").textContent = `${xp.toLocaleString()} / ${xpTarget.toLocaleString()}`;
  document.querySelector(".xp-copy .progress-track span").style.setProperty("--fill", `${Math.min(100, (xp / xpTarget) * 100)}%`);
  document.body.classList.toggle("sound-on", settings.sound);
  syncStatus.textContent = settings.cloudSync && settings.syncEndpoint ? "Cloud ready" : "Local only";

  Object.entries(settings.paths).forEach(([key, custom]) => {
    const path = pathData[key];
    if (!path) return;
    path.name = custom.name;
    path.icon = custom.icon;
    path.color = custom.color;
    path.why = custom.why || defaultSettings.paths[key].why;
    const node = document.querySelector(`.life-node[data-path="${key}"]`);
    if (!node) return;
    node.querySelector("span").textContent = custom.icon;
    node.querySelector("strong").textContent = custom.name;
  });

  root.style.setProperty("--pink", settings.paths.love.color);
  root.style.setProperty("--green", settings.paths.health.color);
  root.style.setProperty("--gold", settings.paths.wealth.color);
  root.style.setProperty("--blue", settings.paths.happiness.color);
  updateCompletedCounter();
}

function currentMilestone(path) {
  return path.milestones.find((milestone) => milestone.state === "current") || path.milestones[0];
}

function calculateProgress(path) {
  const done = path.milestones.filter((milestone) => milestone.state === "done").length;
  const milestoneProgress = Math.round((done / path.milestones.length) * 100);
  const active = currentMilestone(path);
  const tasks = normalizedTasks(active.tasks);
  const taskProgress = tasks.length ? Math.round((tasks.filter((task) => task.done).length / tasks.length) * (100 / path.milestones.length)) : 0;
  return Math.min(100, milestoneProgress + taskProgress);
}

function countCompletedTasks() {
  return Object.values(pathData).reduce((total, path) => {
    return total + path.milestones.reduce((sum, milestone) => {
      return sum + normalizedTasks(milestone.tasks).filter((task) => task.done).length;
    }, 0);
  }, 0);
}

function updateCompletedCounter() {
  const total = Math.max(0, Number(settings.completedBase) || 0) + countCompletedTasks();
  completedCount.textContent = `${total} ${total === 1 ? "Task" : "Tasks"}`;
}

function updateNodes() {
  Object.entries(pathData).forEach(([key, path]) => {
    const node = document.querySelector(`.life-node[data-path="${key}"]`);
    if (!node) return;
    node.querySelector("small").textContent = `Level ${path.level}`;
    node.querySelector("em").textContent = `${path.progress}%`;
  });
}

function renderPath(key) {
  const path = pathData[key] || pathData.love;
  const milestone = currentMilestone(path);
  currentPath = key in pathData ? key : "love";
  milestone.tasks = normalizedTasks(milestone.tasks);
  path.level = Number.parseInt(milestone.level.replace(/\D/g, ""), 10) || 1;
  path.title = milestone.title;
  path.progress = calculateProgress(path);

  root.style.setProperty("--active", path.color);
  document.querySelectorAll(".life-node").forEach((node) => {
    node.classList.toggle("active", node.dataset.path === currentPath);
  });

  pathName.textContent = `${path.name} Path`;
  pathIcon.textContent = path.icon;
  pathSubtitle.textContent = `${milestone.level}: ${milestone.title}`;
  rewardTitle.textContent = `${milestone.level} Reward`;
  pathProgress.textContent = `${path.progress}%`;
  pathProgressBar.style.setProperty("--fill", `${path.progress}%`);
  pathQuote.textContent = `Why: ${path.why || path.quote}`;

  timeline.innerHTML = path.milestones
    .map((item, index) => {
      const symbol = item.state === "done" ? "✓" : item.state === "current" ? "▶" : "▣";
      return `<article class="milestone ${item.state}" data-milestone-index="${index}">
        <div><strong>${item.level}</strong><span>${item.title}</span></div>
        <button title="Open milestone">${symbol}</button>
      </article>`;
    })
    .join("");

  taskList.innerHTML = milestone.tasks
    .map((task, index) => `<article class="task ${task.done ? "done" : ""}">
      <span class="task-icon">${path.icon}</span>
      <div><strong>${task.title}</strong><span>${milestone.title}</span></div>
      <em>${task.done ? "Done" : "Custom"}</em>
      <button title="Complete task" data-task-index="${index}">✓</button>
    </article>`)
    .join("");

  nextMilestones.innerHTML = path.milestones
    .filter((item) => item.state === "locked")
    .slice(0, 3)
    .map((item) => `<article class="next-item"><span>${path.icon}</span><strong>${item.level}: ${item.title}</strong><span>▣</span></article>`)
    .join("") || `<article class="next-item"><span>${path.icon}</span><strong>Add your next level</strong><span>＋</span></article>`;

  rewardCards.innerHTML = `<article class="reward-card"><span>${milestone.rewardIcon || path.icon}</span><strong>${milestone.reward}</strong></article>`;
  const allTasksDone = milestone.tasks.length > 0 && milestone.tasks.every((task) => task.done);
  const banner = document.querySelector("#claimBanner");
  banner.querySelector("strong").textContent = allTasksDone ? "All Tasks Completed! 🎉" : "Complete Tasks To Claim";
  banner.querySelector("span").textContent = allTasksDone ? "Claim your reward and unlock next level" : "Tick off every task in this milestone";

  updateNodes();
  updateCompletedCounter();
  renderDailyFocus();
  saveState();
}

function renderDailyFocus() {
  const path = pathData[currentPath];
  const milestone = currentMilestone(path);
  const unfinished = normalizedTasks(milestone.tasks).filter((task) => !task.done);
  const tasks = unfinished.length ? unfinished : normalizedTasks(milestone.tasks);

  dailyFocusTitle.textContent = `${path.name}: ${milestone.title}`;
  dailyFocusList.innerHTML = tasks
    .slice(0, 3)
    .map((task) => `<li>${task.title}</li>`)
    .join("") || "<li>Add your first task in the designer</li>";
}

function renderDesigner() {
  const path = pathData[currentPath];
  designerTitle.textContent = `${path.name} Path Designer`;
  designerList.innerHTML = path.milestones
    .map((item) => {
      const tasks = normalizedTasks(item.tasks);
      return `<article class="designer-row">
        <strong>${item.level}</strong>
        <div>${item.title}<small>${tasks.length} task${tasks.length === 1 ? "" : "s"}</small></div>
        <span>${item.state === "locked" ? "🔒 " : ""}${item.rewardIcon || path.icon} ${item.reward}</span>
      </article>`;
    })
    .join("");
}

function populateSettingsForm() {
  document.querySelector("#settingName").value = settings.creatorName;
  document.querySelector("#settingLevel").value = settings.creatorLevel;
  document.querySelector("#settingXp").value = settings.xp;
  document.querySelector("#settingXpTarget").value = settings.xpTarget;
  document.querySelector("#settingStreak").value = settings.streak;
  document.querySelector("#settingCrystals").value = settings.crystals;
  document.querySelector("#settingCompleted").value = settings.completedBase;
  document.querySelector("#settingMotion").checked = settings.motion;
  document.querySelector("#settingSound").checked = settings.sound;
  document.querySelector("#settingMotionSpeed").value = settings.motionSpeed;
  document.querySelector("#settingCloudSync").checked = settings.cloudSync;
  document.querySelector("#settingSyncEndpoint").value = settings.syncEndpoint;
  document.querySelector("#settingSyncKey").value = settings.syncKey;

  document.querySelectorAll("[data-setting-path]").forEach((row) => {
    const key = row.dataset.settingPath;
    row.querySelector('[data-field="name"]').value = settings.paths[key].name;
    row.querySelector('[data-field="icon"]').value = settings.paths[key].icon;
    row.querySelector('[data-field="color"]').value = settings.paths[key].color;
    row.querySelector('[data-field="why"]').value = settings.paths[key].why;
  });
}

function readSettingsForm() {
  settings.creatorName = document.querySelector("#settingName").value.trim() || defaultSettings.creatorName;
  settings.creatorLevel = document.querySelector("#settingLevel").value.trim() || defaultSettings.creatorLevel;
  settings.xp = Number(document.querySelector("#settingXp").value) || 0;
  settings.xpTarget = Math.max(1, Number(document.querySelector("#settingXpTarget").value) || defaultSettings.xpTarget);
  settings.streak = document.querySelector("#settingStreak").value.trim() || defaultSettings.streak;
  settings.crystals = document.querySelector("#settingCrystals").value.trim() || defaultSettings.crystals;
  settings.completedBase = Math.max(0, Number(document.querySelector("#settingCompleted").value) || 0);
  settings.motion = document.querySelector("#settingMotion").checked;
  settings.sound = document.querySelector("#settingSound").checked;
  settings.motionSpeed = Number(document.querySelector("#settingMotionSpeed").value) || defaultSettings.motionSpeed;
  settings.cloudSync = document.querySelector("#settingCloudSync").checked;
  settings.syncEndpoint = document.querySelector("#settingSyncEndpoint").value.trim();
  settings.syncKey = document.querySelector("#settingSyncKey").value.trim();

  document.querySelectorAll("[data-setting-path]").forEach((row) => {
    const key = row.dataset.settingPath;
    settings.paths[key] = {
      name: row.querySelector('[data-field="name"]').value.trim() || defaultSettings.paths[key].name,
      icon: row.querySelector('[data-field="icon"]').value.trim() || defaultSettings.paths[key].icon,
      color: row.querySelector('[data-field="color"]').value || defaultSettings.paths[key].color,
      why: row.querySelector('[data-field="why"]').value.trim() || defaultSettings.paths[key].why
    };
  });
}

function claimCurrentReward() {
  const path = pathData[currentPath];
  const active = currentMilestone(path);
  const activeIndex = path.milestones.indexOf(active);
  active.tasks = normalizedTasks(active.tasks);
  const allTasksDone = active.tasks.every((task) => task.done);

  if (!allTasksDone) {
    showToast("Finish the current milestone tasks before claiming the reward.");
    renderPath(currentPath);
    return;
  }

  active.state = "done";
  const next = path.milestones[activeIndex + 1];
  if (next) {
    next.state = "current";
    showToast(`${next.level} unlocked.`);
  } else {
    showToast("Reward claimed. Add the next level when you are ready.");
  }

  savePaths();
  renderPath(currentPath);
}

function openDesigner() {
  renderDesigner();
  designerModal.showModal();
}

function addRandomQuest() {
  const quests = [
    "Spend 10 focused minutes on this path",
    "Write one sentence about why this matters",
    "Take one visible action before the day ends",
    "Remove one small blocker",
    "Create a tiny win you can finish today"
  ];
  const path = pathData[currentPath];
  const milestone = currentMilestone(path);
  milestone.tasks = normalizedTasks(milestone.tasks);
  const task = quests[Math.floor(Math.random() * quests.length)];
  milestone.tasks.push({ title: task, done: false });
  savePaths();
  renderPath(currentPath);
  showToast("Random quest added.");
}

function boostCurrentPath() {
  const path = pathData[currentPath];
  const milestone = currentMilestone(path);
  milestone.tasks = normalizedTasks(milestone.tasks);
  const nextTask = milestone.tasks.find((task) => !task.done);
  if (nextTask) {
    nextTask.done = true;
    showToast("Boost completed one task.");
  } else {
    showToast("This milestone is already boosted.");
  }
  savePaths();
  renderPath(currentPath);
}

function setupCirclePhysics() {
  physicsBodies = Array.from(document.querySelectorAll(".universe .life-node")).map((el, index) => {
    el.style.right = "auto";
    el.style.translate = "0 0";
    return {
      el,
      anchorX: el.offsetLeft,
      anchorY: el.offsetTop,
      x: el.offsetLeft,
      y: el.offsetTop,
      vx: 0,
      vy: 0,
      radius: el.offsetWidth / 2,
      phase: index * 1.7,
      ampX: index === 4 ? 5 : 12 + (index % 2) * 4,
      ampY: index === 4 ? 4 : 9 + (index % 3) * 3
    };
  });
  physicsReady = true;
}

function runCirclePhysics(timestamp) {
  if (!physicsReady) setupCirclePhysics();
  const dt = Math.min(2, (timestamp - lastFrame || 16) / 16);
  lastFrame = timestamp;
  const rect = universe.getBoundingClientRect();
  const speed = 0.25 + Number(settings.motionSpeed) / 220;

  physicsBodies.forEach((body, index) => {
    if (settings.motion) {
      const floatX = Math.sin(timestamp / 2600 + body.phase) * body.ampX;
      const floatY = Math.cos(timestamp / 3200 + body.phase) * body.ampY;
      const targetX = body.anchorX + floatX;
      const targetY = body.anchorY + floatY;
      body.vx += (targetX - body.x) * 0.006 * dt;
      body.vy += (targetY - body.y) * 0.006 * dt;
    } else {
      body.vx += (body.anchorX - body.x) * 0.018 * dt;
      body.vy += (body.anchorY - body.y) * 0.018 * dt;
    }
  });

  for (let i = 0; i < physicsBodies.length; i += 1) {
    for (let j = i + 1; j < physicsBodies.length; j += 1) {
      const a = physicsBodies[i];
      const b = physicsBodies[j];
      const ax = a.x + a.radius;
      const ay = a.y + a.radius;
      const bx = b.x + b.radius;
      const by = b.y + b.radius;
      const dx = bx - ax || 0.1;
      const dy = by - ay || 0.1;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius + 10;

      if (dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;
        const ease = Math.min(0.24, overlap / minDist);
        a.x -= nx * overlap * ease;
        a.y -= ny * overlap * ease;
        b.x += nx * overlap * ease;
        b.y += ny * overlap * ease;

        const relVx = b.vx - a.vx;
        const relVy = b.vy - a.vy;
        const impact = relVx * nx + relVy * ny;
        if (impact < -0.02) {
          const bounce = -impact * 0.18 + 0.015;
          a.vx -= nx * bounce;
          a.vy -= ny * bounce;
          b.vx += nx * bounce;
          b.vy += ny * bounce;
        }
      }
    }
  }

  physicsBodies.forEach((body) => {
    const velocity = Math.hypot(body.vx, body.vy);
    const maxVelocity = 1.25;
    if (velocity > maxVelocity) {
      body.vx = (body.vx / velocity) * maxVelocity;
      body.vy = (body.vy / velocity) * maxVelocity;
    }

    body.x += body.vx * dt * speed;
    body.y += body.vy * dt * speed;
    body.vx *= 0.9;
    body.vy *= 0.9;

    const maxX = rect.width - body.radius * 2 - 8;
    const maxY = rect.height - body.radius * 2 - 8;
    if (body.x < 8 || body.x > maxX) {
      body.x = Math.min(Math.max(body.x, 8), maxX);
      body.vx *= -0.7;
    }
    if (body.y < 8 || body.y > maxY) {
      body.y = Math.min(Math.max(body.y, 8), maxY);
      body.vy *= -0.7;
    }

    body.el.style.translate = `${body.x - body.anchorX}px ${body.y - body.anchorY}px`;
  });

  requestAnimationFrame(runCirclePhysics);
}

document.querySelectorAll(".life-node[data-path]").forEach((node) => {
  node.addEventListener("click", () => {
    renderPath(node.dataset.path);
    document.querySelector(".path-board").scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

taskList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-task-index]");
  if (!button) return;

  const path = pathData[currentPath];
  const milestone = currentMilestone(path);
  milestone.tasks = normalizedTasks(milestone.tasks);
  const task = milestone.tasks[Number(button.dataset.taskIndex)];
  task.done = !task.done;
  savePaths();
  renderPath(currentPath);
});

timeline.addEventListener("click", (event) => {
  const row = event.target.closest("[data-milestone-index]");
  if (!row) return;
  const path = pathData[currentPath];
  const milestone = path.milestones[Number(row.dataset.milestoneIndex)];
  showToast(`${milestone.level}: ${milestone.title}`);
});

document.querySelector("#claimBanner").addEventListener("click", claimCurrentReward);
document.querySelector(".claim-reward").addEventListener("click", claimCurrentReward);
document.querySelector(".wide-button").addEventListener("click", openDesigner);
nextMilestones.addEventListener("click", openDesigner);

document.querySelector("#addMilestone").addEventListener("click", () => {
  const levelInput = document.querySelector("#newLevel");
  const milestoneInput = document.querySelector("#newMilestone");
  const rewardIconInput = document.querySelector("#newRewardIcon");
  const rewardInput = document.querySelector("#newReward");
  const tasksInput = document.querySelector("#newTasks");
  const level = levelInput.value.trim();
  const title = milestoneInput.value.trim();
  const rewardIcon = rewardIconInput.value.trim() || pathData[currentPath].icon;
  const reward = rewardInput.value.trim();
  const tasks = tasksInput.value
    .split("\n")
    .map((task) => task.trim())
    .filter(Boolean);

  if (!level || !title || !reward || !tasks.length) {
    showToast("Add a level, milestone, reward, and at least one task.");
    return;
  }

  pathData[currentPath].milestones.push({
    level,
    title,
    state: "locked",
    rewardIcon,
    reward,
    tasks: tasks.map((task) => ({ title: task, done: false }))
  });

  savePaths();
  renderPath(currentPath);
  renderDesigner();
  levelInput.value = "";
  milestoneInput.value = "";
  rewardIconInput.value = "";
  rewardInput.value = "";
  tasksInput.value = "";
  showToast(`${level} added and saved.`);
});

document.querySelectorAll(".zoom-controls button").forEach((button, index) => {
  button.addEventListener("click", () => {
    if (index === 0) universeScale = Math.min(1.18, universeScale + 0.08);
    if (index === 1) universeScale = Math.max(0.82, universeScale - 0.08);
    if (index === 2) universeScale = 1;
    universe.style.setProperty("--universe-scale", universeScale);
    showToast(`Universe zoom ${Math.round(universeScale * 100)}%.`);
  });
});

document.querySelector(".back-button").addEventListener("click", () => {
  universe.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelector(".view-universe").addEventListener("click", () => {
  universeScale = 1;
  universe.style.setProperty("--universe-scale", universeScale);
  universe.scrollIntoView({ behavior: "smooth", block: "center" });
  showToast("Universe centered.");
});

document.querySelector(".how-to").addEventListener("click", () => {
  showToast("Choose a life area, design levels in milestones, complete tasks, then claim rewards.");
});

document.querySelector("#settingsButton").addEventListener("click", () => {
  populateSettingsForm();
  settingsModal.showModal();
});

document.querySelector("#musicButton").addEventListener("click", (event) => {
  event.currentTarget.classList.toggle("active");
  showToast(event.currentTarget.classList.contains("active") ? "Music ambience on." : "Music ambience off.");
});

document.querySelector("#soundButton").addEventListener("click", () => {
  settings.sound = !settings.sound;
  saveSettings();
  applySettings();
  showToast(settings.sound ? "Sound enabled." : "Sound muted.");
});

document.querySelector("#applySettings").addEventListener("click", () => {
  readSettingsForm();
  saveSettings();
  applySettings();
  renderPath(currentPath);
  setupCirclePhysics();
  settingsModal.close();
  showToast("Settings saved automatically.");
});

document.querySelector("#syncNow").addEventListener("click", async () => {
  readSettingsForm();
  saveSettings();
  applySettings();
  await syncCloud({ silent: false, pullFirst: true });
});

document.querySelector("#resetSettings").addEventListener("click", () => {
  settings = structuredClone(defaultSettings);
  populateSettingsForm();
  saveSettings();
  applySettings();
  renderPath(currentPath);
  setupCirclePhysics();
  showToast("Settings reset.");
});

document.querySelectorAll(".tabs button").forEach((button, index) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    if (index === 0) document.querySelector(".journey-panel").scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (index === 1) document.querySelector(".tasks-panel").scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (index === 2) document.querySelector(".journey-panel").scrollIntoView({ behavior: "smooth", block: "nearest" });
    showToast(`${button.textContent.trim()} opened.`);
  });
});

document.querySelectorAll(".quick-actions button").forEach((button, index) => {
  button.addEventListener("click", () => {
    if (index === 0) openDesigner();
    if (index === 1) toggleFocusMode();
    if (index === 2) {
      const entries = JSON.parse(storage.getItem(journalStorageKey) || "[]");
      entries.push({ date: new Date().toISOString(), path: currentPath, note: `Quick reflection for ${pathData[currentPath].name}` });
      storage.setItem(journalStorageKey, JSON.stringify(entries));
      markSaving();
      showToast("Quick journal note saved.");
    }
    if (index === 3) addRandomQuest();
    if (index === 4) boostCurrentPath();
  });
});

document.querySelector("#focusSprint").addEventListener("click", () => {
  document.body.classList.add("focus-on");
  const path = pathData[currentPath];
  const task = normalizedTasks(currentMilestone(path).tasks).find((item) => !item.done);
  showToast(task ? `Focus sprint: ${task.title}` : "Focus sprint ready. Add your next task.");
});

function toggleFocusMode() {
  const input = document.querySelector(".focus-mode input");
  input.checked = !input.checked;
  document.body.classList.toggle("focus-on", input.checked);
  document.querySelector(".focus-mode label").lastChild.textContent = input.checked ? "On" : "Off";
  showToast(input.checked ? "Focus mode on." : "Focus mode off.");
}

document.querySelector(".focus-mode label").addEventListener("click", (event) => {
  event.preventDefault();
  toggleFocusMode();
});

document.querySelectorAll(".sidebar button").forEach((button, index) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".sidebar button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");

    if (index === 0) universe.scrollIntoView({ behavior: "smooth", block: "start" });
    if (index === 1) openDesigner();
    if (index === 2) document.querySelector(".tasks-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    if (index === 3) showToast(`${completedCount.textContent} completed so far.`);
    if (index === 4) openDesigner();
    if (index === 5) document.querySelector(".reward-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    if (index === 6) showToast(`${pathData[currentPath].name} is ${pathData[currentPath].progress}% complete.`);
    if (index === 7) {
      const entries = JSON.parse(storage.getItem(journalStorageKey) || "[]");
      showToast(entries.length ? `${entries.length} journal notes saved.` : "No journal notes yet.");
    }
  });
});

function paintStars() {
  const canvas = document.querySelector("#starfield");
  const ctx = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;
  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, rect.width, rect.height);

  const gradient = ctx.createRadialGradient(rect.width * 0.5, rect.height * 0.3, 20, rect.width * 0.5, rect.height * 0.3, rect.width * 0.7);
  gradient.addColorStop(0, "rgba(255, 55, 165, 0.25)");
  gradient.addColorStop(0.35, "rgba(64, 33, 147, 0.16)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, rect.width, rect.height);

  for (let i = 0; i < 190; i += 1) {
    const x = Math.random() * rect.width;
    const y = Math.random() * rect.height;
    const size = Math.random() * 1.8 + 0.4;
    const hue = [205, 280, 315, 145][Math.floor(Math.random() * 4)];
    ctx.beginPath();
    ctx.fillStyle = `hsla(${hue}, 100%, ${65 + Math.random() * 20}%, ${0.35 + Math.random() * 0.6})`;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 16; i += 1) {
    const x = Math.random() * rect.width;
    const y = Math.random() * rect.height * 0.9;
    const length = Math.random() * 34 + 18;
    ctx.strokeStyle = "rgba(210, 92, 255, 0.55)";
    ctx.lineWidth = 1;
    ctx.shadowColor = "#b53cff";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(x - length, y);
    ctx.lineTo(x + length, y);
    ctx.moveTo(x, y - length);
    ctx.lineTo(x, y + length);
    ctx.stroke();
  }
}

window.addEventListener("resize", () => {
  paintStars();
  setupCirclePhysics();
});

normalizeAllPaths();
applySettings();
paintStars();
renderPath(currentPath);
setupCirclePhysics();
requestAnimationFrame(runCirclePhysics);

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
