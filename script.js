// Script Principal - Gerencia a aplicação Tempo Certo
// Variáveis de estado globais
window.currentTime = 0;
window.remainingTime = 0;
window.isRunning = false;
window.isPaused = false;
window.subjectName = "";
window.sessionStartTime = null;
window.pauseStartTime = null;
window.currentMode = "";
window.currentModeName = "";
window.elapsedBeforePause = 0;
window.pausedTime = 0;
window.activeSession = null;

// Histórico de sessões
window.sessionHistory =
  JSON.parse(localStorage.getItem("pomodoroHistory")) || [];
window.totalStudySeconds =
  parseInt(localStorage.getItem("totalStudySeconds")) || 0;
window.totalQuestionsSeconds =
  parseInt(localStorage.getItem("totalQuestionsSeconds")) || 0;
window.totalBreakSeconds =
  parseInt(localStorage.getItem("totalBreakSeconds")) || 0;

// Instâncias dos módulos
window.timerModule = null;
window.historyModule = null;

// Inicialização da aplicação
document.addEventListener("DOMContentLoaded", function () {
  // Inicializa os módulos
  window.timerModule = new TimerModule();
  window.historyModule = new HistoryModule();

  // Carrega estado salvo
  loadSavedState();

  // Configurar event listeners
  setupEventListeners();

  // Configurar tema
  setupTheme();

  // Configurar notificações de foco
  setupFocusNotifications();
});

// Carrega estado salvo
function loadSavedState() {
  const savedState = JSON.parse(localStorage.getItem("pomodoroState"));
  if (savedState) {
    window.currentMode = savedState.currentMode || "";
    window.currentModeName = savedState.currentModeName || "";
    window.currentTime = savedState.currentTime || 0;
    window.remainingTime = savedState.remainingTime || 0;
    window.isRunning = savedState.isRunning || false;
    window.isPaused = savedState.isPaused || false;
    window.subjectName = savedState.subjectName || "";
    window.elapsedBeforePause = savedState.elapsedBeforePause || 0;
    window.pausedTime = savedState.pausedTime || 0;

    if (window.currentMode) {
      const selectedBtn = document.querySelector(
        `[data-mode="${window.currentMode}"]`
      );
      if (selectedBtn) {
        const modeButtons = document.querySelectorAll(".mode-selector");
        modeButtons.forEach((btn) => btn.classList.remove("selected-mode"));
        selectedBtn.classList.add("selected-mode");

        const timerModeLabel = document.getElementById("timer-mode-label");
        timerModeLabel.textContent = `${window.currentModeName} (${Math.floor(
          window.currentTime / 60
        )} min)`;
      }
    }

    window.timerModule.updateDisplay();

    if (window.isRunning && !window.isPaused) {
      window.timerModule.startTimer();
    } else if (window.isPaused) {
      const pauseBtn = document.getElementById("pause-btn");
      const startBtn = document.getElementById("start-btn");

      pauseBtn.style.display = "inline-block";
      startBtn.style.display = "none";
      pauseBtn.innerHTML = '<i class="fas fa-play"></i> Retomar';
    }
  }

  // Define o filtro de data para hoje por padrão
  const today = new Date().toISOString().split("T")[0];
  const startDateFilter = document.getElementById("start-date-filter");
  const endDateFilter = document.getElementById("end-date-filter");

  startDateFilter.value = today;
  endDateFilter.value = today;

  window.historyModule.applyDateFilter();
}

// Configura todos os event listeners
function setupEventListeners() {
  // Elementos DOM
  const startBtn = document.getElementById("start-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const resetBtn = document.getElementById("reset-btn");
  const setBtn = document.getElementById("set-time-btn");
  const exportBtn = document.getElementById("export-btn");
  const toggleTheme = document.getElementById("toggle-theme");
  const timerTab = document.getElementById("timer-tab");
  const historyTab = document.getElementById("history-tab");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const confirmYes = document.getElementById("confirm-yes");
  const confirmNo = document.getElementById("confirm-no");
  const toggleFilter = document.getElementById("toggle-filter");
  const applyFilter = document.getElementById("apply-filter");
  const resetFilter = document.getElementById("reset-filter");
  const allPeriod = document.getElementById("all-period");
  const clearHistory = document.getElementById("clear-history");
  const modeButtons = document.querySelectorAll(".mode-selector");

  // Event Listeners principais
  startBtn.addEventListener("click", () => window.timerModule.startTimer());

  // Controle do select do cronômetro livre
  modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const isFreeMode = button.dataset.mode === "free";
      const selectContainer = document.getElementById("free-select-container");

      // Mostra ou oculta o select com base no modo
      if (isFreeMode) {
        selectContainer.style.display = "block";
        document.getElementById("free-mode-select").focus();
      } else {
        selectContainer.style.display = "none";
        document.getElementById("free-mode-select").value = "";
      }
    });
  });

  pauseBtn.addEventListener("click", () => {
    if (window.isPaused) {
      window.timerModule.resumeMainTimer();
    } else {
      window.timerModule.pauseTimer();
    }
  });

  resetBtn.addEventListener("click", () => window.timerModule.resetTimer());
  setBtn.addEventListener("click", () => window.timerModule.setCustomTime());
  exportBtn.addEventListener("click", () => window.historyModule.exportToCSV());

  toggleTheme.addEventListener("click", () => {
    document.documentElement.classList.toggle("dark");
    localStorage.setItem(
      "theme",
      document.documentElement.classList.contains("dark") ? "dark" : "light"
    );
  });

  timerTab.addEventListener("click", () => switchTab("timer"));
  historyTab.addEventListener("click", () => switchTab("history"));
  modalCloseBtn.addEventListener("click", () =>
    window.timerModule.closeModal()
  );
  confirmYes.addEventListener("click", () =>
    window.historyModule.clearAllHistory()
  );
  confirmNo.addEventListener("click", () =>
    window.historyModule.closeConfirmModal()
  );
  toggleFilter.addEventListener("click", () =>
    window.historyModule.toggleFilters()
  );
  applyFilter.addEventListener("click", () =>
    window.historyModule.applyDateFilter()
  );

  resetFilter.addEventListener("click", () => {
    window.historyModule.resetFilters();
  });

  allPeriod.addEventListener("click", () => {
    window.historyModule.showAllPeriod();
  });

  clearHistory.addEventListener("click", () =>
    window.historyModule.showConfirmModal()
  );

  // Listeners para os botões de modo
  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      const time = parseInt(btn.dataset.time);
      const name = btn.textContent.split("(")[0].trim();
      window.timerModule.selectMode(mode, time, name);
    });
  });
}

// Alterna entre abas
function switchTab(tab) {
  const timerTab = document.getElementById("timer-tab");
  const historyTab = document.getElementById("history-tab");
  const timerSection = document.getElementById("timer-section");
  const historySection = document.getElementById("history-section");

  if (tab === "timer") {
    timerTab.classList.add("active-tab");
    historyTab.classList.remove("active-tab");
    timerSection.classList.remove("hidden");
    historySection.classList.add("hidden");
  } else {
    timerTab.classList.remove("active-tab");
    historyTab.classList.add("active-tab");
    timerSection.classList.add("hidden");
    historySection.classList.remove("hidden");
    window.historyModule.applyDateFilter();
  }
}

// Configura o tema
function setupTheme() {
  if (
    localStorage.getItem("theme") === "dark" ||
    (!localStorage.getItem("theme") &&
      window.matchMedia("(prefers-color-scheme: dark)").matches)
  ) {
    document.documentElement.classList.add("dark");
  }
}

// Configura notificações de foco
function setupFocusNotifications() {
  const backgroundIndicator = document.getElementById("background-indicator");

  // Notificação quando a página ganha foco
  window.addEventListener("focus", () => {
    if (window.isRunning) {
      backgroundIndicator.style.display = "none";
    }
  });

  // Notificação quando a página perde foco
  window.addEventListener("blur", () => {
    if (window.isRunning) {
      backgroundIndicator.style.display = "block";
    }
  });
}
