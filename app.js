const sessionStatus = document.getElementById("sessionStatus");
const clickCountEl = document.getElementById("clickCount");
const currentCpsEl = document.getElementById("currentCps");
const peakCpsEl = document.getElementById("peakCps");
const avgResponseEl = document.getElementById("avgResponse");
const fastestGapEl = document.getElementById("fastestGap");
const slowestGapEl = document.getElementById("slowestGap");
const clickPad = document.getElementById("clickPad");
const resetBtn = document.getElementById("resetBtn");
const idleTimeoutSelect = document.getElementById("idleTimeout");
const sessionHistory = document.getElementById("sessionHistory");

const state = {
  active: false,
  startAt: 0,
  lastClickAt: 0,
  clickCount: 0,
  intervals: [],
  peakCps: 0,
  idleTimer: null,
  history: []
};

function formatMs(ms) {
  return `${Math.round(ms)} ms`;
}

function updateStats() {
  clickCountEl.textContent = String(state.clickCount);

  const durationMs = state.active ? Math.max(performance.now() - state.startAt, 1) : 0;
  const currentCps = state.active ? (state.clickCount / durationMs) * 1000 : 0;
  currentCpsEl.textContent = currentCps.toFixed(2);
  peakCpsEl.textContent = state.peakCps.toFixed(2);

  if (state.intervals.length === 0) {
    avgResponseEl.textContent = "0 ms";
    fastestGapEl.textContent = "—";
    slowestGapEl.textContent = "—";
    return;
  }

  const totalGap = state.intervals.reduce((sum, n) => sum + n, 0);
  const avgGap = totalGap / state.intervals.length;
  const fastest = Math.min(...state.intervals);
  const slowest = Math.max(...state.intervals);

  avgResponseEl.textContent = formatMs(avgGap);
  fastestGapEl.textContent = formatMs(fastest);
  slowestGapEl.textContent = formatMs(slowest);
}

function startSession(now) {
  state.active = true;
  state.startAt = now;
  state.lastClickAt = now;
  state.clickCount = 0;
  state.intervals = [];
  state.peakCps = 0;
  sessionStatus.textContent = "Measuring...";
}

function stopSession(reason) {
  if (!state.active) return;

  state.active = false;
  clearTimeout(state.idleTimer);

  const lastResult = {
    clicks: state.clickCount,
    avg: state.intervals.length
      ? `${Math.round(state.intervals.reduce((a, b) => a + b, 0) / state.intervals.length)} ms`
      : "n/a",
    peak: state.peakCps.toFixed(2),
    reason
  };

  state.history.unshift(lastResult);
  state.history = state.history.slice(0, 8);
  renderHistory();

  sessionStatus.textContent = `Stopped (${reason})`;
  updateStats();
}

function renderHistory() {
  sessionHistory.innerHTML = "";

  if (!state.history.length) {
    const li = document.createElement("li");
    li.textContent = "No sessions yet.";
    sessionHistory.append(li);
    return;
  }

  state.history.forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = `${entry.clicks} clicks • avg ${entry.avg} • peak ${entry.peak} CPS • ${entry.reason}`;
    sessionHistory.append(li);
  });
}

function queueIdleStop() {
  clearTimeout(state.idleTimer);
  const timeout = Number(idleTimeoutSelect.value);
  state.idleTimer = setTimeout(() => stopSession("idle timeout"), timeout);
}

function handleClickAction() {
  const now = performance.now();

  if (!state.active) {
    startSession(now);
  } else {
    state.intervals.push(now - state.lastClickAt);
  }

  state.clickCount += 1;
  state.lastClickAt = now;

  const elapsed = Math.max(now - state.startAt, 1);
  const cps = (state.clickCount / elapsed) * 1000;
  state.peakCps = Math.max(state.peakCps, cps);

  clickPad.classList.add("is-clicked");
  setTimeout(() => clickPad.classList.remove("is-clicked"), 90);

  queueIdleStop();
  updateStats();
}

function resetAll() {
  clearTimeout(state.idleTimer);
  state.active = false;
  state.startAt = 0;
  state.lastClickAt = 0;
  state.clickCount = 0;
  state.intervals = [];
  state.peakCps = 0;
  sessionStatus.textContent = "Waiting to start";
  updateStats();
}

clickPad.addEventListener("click", handleClickAction);
resetBtn.addEventListener("click", resetAll);
idleTimeoutSelect.addEventListener("change", () => {
  if (state.active) queueIdleStop();
});

document.addEventListener("keydown", (event) => {
  if (event.code !== "Space") return;
  event.preventDefault();
  handleClickAction();
});

setInterval(() => {
  if (state.active) updateStats();
}, 200);

renderHistory();
updateStats();
