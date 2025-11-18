// Timer Module - Gerencia a lógica do cronômetro
class TimerModule {
  constructor() {
    this.timerWorker = null;
    this.notificationAudio = new Audio("startup-sound-variation.mp3");
    this.initWorker();
  }

  // Inicializa o Web Worker
  initWorker() {
    this.timerWorker = new Worker("timer-worker.js");

    this.timerWorker.onmessage = (e) => {
      const data = e.data;

      switch (data.type) {
        case "TIME_UPDATE":
          window.remainingTime = data.remainingTime;
          this.updateDisplay();
          this.saveState();
          break;

        case "TIMER_COMPLETE":
          window.remainingTime = 0;
          this.updateDisplay();
          this.finishSession();
          break;
      }
    };
  }

  // Atualiza o display do timer
  updateDisplay() {
    const mins = Math.floor(window.remainingTime / 60)
      .toString()
      .padStart(2, "0");
    const secs = (window.remainingTime % 60).toString().padStart(2, "0");
    document.getElementById("main-timer").textContent = `${mins}:${secs}`;
  }

  // Inicia o timer
  startTimer() {
    if (window.isRunning) return;

    window.subjectName =
      document.getElementById("subject-input").value.trim() || "Sem disciplina";
    window.isRunning = true;
    window.isPaused = false;

    const startBtn = document.getElementById("start-btn");
    const pauseBtn = document.getElementById("pause-btn");
    const backgroundIndicator = document.getElementById("background-indicator");

    startBtn.style.display = "none";
    pauseBtn.style.display = "inline-block";
    pauseBtn.innerHTML = '<i class="fas fa-pause"></i> Pausar';
    backgroundIndicator.style.display = "block";

    if (!window.sessionStartTime) {
      window.sessionStartTime = new Date();
      window.activeSession = {
        id: Date.now(),
        type: window.currentMode,
        mode: window.currentModeName,
        subject: window.subjectName,
        date: window.sessionStartTime.toLocaleDateString("pt-BR"),
        timeStarted: window.sessionStartTime.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        timeEnded: "",
        duration: 0,
        time: 0,
      };
    }

    // Inicia o worker
    this.timerWorker.postMessage({
      type: "START",
      remainingTime: window.remainingTime,
    });

    this.saveState();
  }

  // Pausa o timer
  pauseTimer() {
    if (!window.isRunning) return;

    this.timerWorker.postMessage({ type: "PAUSE" });
    window.isRunning = false;
    window.isPaused = true;

    const pauseBtn = document.getElementById("pause-btn");
    const backgroundIndicator = document.getElementById("background-indicator");

    pauseBtn.innerHTML = '<i class="fas fa-play"></i> Retomar';
    window.pauseStartTime = new Date();
    backgroundIndicator.style.display = "none";

    // Salva o tempo decorrido antes da pausa
    window.elapsedBeforePause = window.currentTime - window.remainingTime;

    this.saveState();
  }

  // Retoma o timer principal
  resumeMainTimer() {
    // Registra a pausa no histórico
    if (window.pauseStartTime) {
      const pauseEndTime = new Date();
      const pauseDuration = Math.floor(
        (pauseEndTime - window.pauseStartTime) / 1000
      );

      const pauseSession = {
        id: Date.now(),
        type: "pause",
        mode: "Pausa",
        subject: window.subjectName,
        date: window.pauseStartTime.toLocaleDateString("pt-BR"),
        timeStarted: window.pauseStartTime.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        timeEnded: pauseEndTime.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        duration: this.formatTime(pauseDuration),
        time: pauseDuration,
      };

      window.sessionHistory.push(pauseSession);
      window.totalBreakSeconds += pauseDuration;
      window.historyModule.applyDateFilter();
      window.historyModule.updateTotals();
      this.saveState();
    }

    // Restaura o timer principal
    const timerModeLabel = document.getElementById("timer-mode-label");
    const pauseBtn = document.getElementById("pause-btn");
    const backgroundIndicator = document.getElementById("background-indicator");

    timerModeLabel.textContent = `${window.currentModeName} (${Math.floor(
      window.currentTime / 60
    )} min)`;
    window.isRunning = true;
    window.isPaused = false;
    pauseBtn.innerHTML = '<i class="fas fa-pause"></i> Pausar';
    backgroundIndicator.style.display = "block";

    this.timerWorker.postMessage({ type: "RESUME" });

    this.saveState();
  }

  // Finaliza a sessão
  finishSession() {
    window.isRunning = false;
    window.isPaused = false;
    document.getElementById("background-indicator").style.display = "none";

    // Registrar sessão
    const endTime = new Date();
    const sessionDuration = window.currentTime - window.remainingTime;

    if (window.activeSession) {
      window.activeSession.timeEnded = endTime.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      window.activeSession.duration = this.formatTime(sessionDuration);
      window.activeSession.time = sessionDuration;

      window.sessionHistory.push(window.activeSession);

      // Atualizar totais
      if (window.currentMode === "study") {
        window.totalStudySeconds += sessionDuration;
      } else if (window.currentMode === "questions") {
        window.totalQuestionsSeconds += sessionDuration;
      }

      window.historyModule.applyDateFilter();
      window.historyModule.updateTotals();
      this.saveState();
    }

    // Notificação sonora e modal
    this.showCompletionModal(window.currentModeName);

    // Resetar para próxima sessão
    this.resetTimer();
  }

  // Mostra modal de conclusão
  showCompletionModal(mode) {
    const modal = document.getElementById("completion-modal");
    const modalTitle = document.getElementById("modal-title");
    const modalMessage = document.getElementById("modal-message");

    modalTitle.textContent = `${mode} Concluído!`;
    modalMessage.textContent = `Tempo de ${mode.toLowerCase()} finalizado com sucesso!`;

    // Toca o som
    this.notificationAudio.play();

    // Mostra o modal
    modal.classList.add("show");
    modal.classList.remove("opacity-0");
    modal.classList.remove("pointer-events-none");
  }

  // Fecha o modal
  closeModal() {
    const modal = document.getElementById("completion-modal");

    this.notificationAudio.pause();
    this.notificationAudio.currentTime = 0;

    modal.classList.remove("show");
    modal.classList.add("opacity-0");
    modal.classList.add("pointer-events-none");
  }

  // Reseta o timer
  resetTimer() {
    this.timerWorker.postMessage({
      type: "RESET",
      newTime: window.currentTime,
    });

    window.isRunning = false;
    window.isPaused = false;

    const startBtn = document.getElementById("start-btn");
    const pauseBtn = document.getElementById("pause-btn");
    const backgroundIndicator = document.getElementById("background-indicator");

    startBtn.style.display = "inline-block";
    pauseBtn.style.display = "none";
    window.elapsedBeforePause = 0;
    window.pausedTime = 0;
    window.sessionStartTime = null;
    window.activeSession = null;
    backgroundIndicator.style.display = "none";

    window.remainingTime = window.currentTime;
    this.updateDisplay();
    this.saveState();
  }

  // Define tempo personalizado
  setCustomTime() {
    const customTimeInput = document.getElementById("custom-time");
    const value = parseInt(customTimeInput.value);

    if (isNaN(value) || value < 1) {
      alert("Por favor, insira um valor válido maior que 0");
      return;
    }

    window.currentTime = value * 60;
    window.remainingTime = window.currentTime;

    this.timerWorker.postMessage({
      type: "SET_TIME",
      newTime: window.currentTime,
    });

    this.updateDisplay();

    if (window.currentMode !== "") {
      const timerModeLabel = document.getElementById("timer-mode-label");
      timerModeLabel.textContent = `${window.currentModeName} (${value} min)`;
    }

    this.saveState();
  }

  // Seleciona modo
  selectMode(mode, time, name) {
    const modeButtons = document.querySelectorAll(".mode-selector");

    // Remove seleção de todos os botões
    modeButtons.forEach((btn) => {
      btn.classList.remove("selected-mode");
      btn.classList.add("border");
    });

    // Adiciona seleção ao botão clicado
    const selectedBtn = document.querySelector(`[data-mode="${mode}"]`);
    selectedBtn.classList.add("selected-mode");
    selectedBtn.classList.remove("border");

    // Atualiza estado
    window.currentMode = mode;
    window.currentModeName = name;
    window.currentTime = time * 60;
    window.remainingTime = window.currentTime;

    // Atualiza display
    const timerModeLabel = document.getElementById("timer-mode-label");
    const customTimeInput = document.getElementById("custom-time");

    timerModeLabel.textContent = `${name} (${time} min)`;
    this.updateDisplay();

    // Atualiza input personalizado
    customTimeInput.value = time;

    // Atualiza o worker
    this.timerWorker.postMessage({
      type: "SET_TIME",
      newTime: window.currentTime,
    });

    this.saveState();
  }

  // Salva estado no localStorage
  saveState() {
    const state = {
      currentMode: window.currentMode,
      currentModeName: window.currentModeName,
      currentTime: window.currentTime,
      remainingTime: window.remainingTime,
      isRunning: window.isRunning,
      isPaused: window.isPaused,
      subjectName: window.subjectName,
      elapsedBeforePause: window.elapsedBeforePause,
      pausedTime: window.pausedTime,
    };

    localStorage.setItem("pomodoroState", JSON.stringify(state));
    localStorage.setItem(
      "pomodoroHistory",
      JSON.stringify(window.sessionHistory)
    );
    localStorage.setItem("totalStudySeconds", window.totalStudySeconds);
    localStorage.setItem("totalQuestionsSeconds", window.totalQuestionsSeconds);
    localStorage.setItem("totalBreakSeconds", window.totalBreakSeconds);
  }

  // Formata tempo (segundos para MM:SS)
  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  }
}
