// History Module - Gerencia a lógica do histórico
class HistoryModule {
  constructor() {
    this.filteredHistory = [];
    this.currentFilter = {
      startDate: null,
      endDate: null,
      mode: "all",
    };
  }

  // Aplica filtro de data
  applyDateFilter() {
    const startDateFilter = document.getElementById("start-date-filter");
    const endDateFilter = document.getElementById("end-date-filter");
    const modeFilter = document.getElementById("mode-filter");

    // Criar datas de forma segura a partir dos inputs
    let startDate = null;
    let endDate = null;

    if (startDateFilter.value) {
      const [year, month, day] = startDateFilter.value.split("-").map(Number);
      startDate = new Date(year, month - 1, day); // month é 0-indexed
    }

    if (endDateFilter.value) {
      const [year, month, day] = endDateFilter.value.split("-").map(Number);
      endDate = new Date(year, month - 1, day); // month é 0-indexed
    }

    const selectedMode = modeFilter.value;

    this.currentFilter = {
      startDate,
      endDate,
      mode: selectedMode,
    };

    this.filteredHistory = window.sessionHistory.filter((session) => {
      const sessionDate = new Date(session.id);

      // Extrair apenas a data (ano, mês, dia) da sessão
      const sessionDateOnly = new Date(
        sessionDate.getFullYear(),
        sessionDate.getMonth(),
        sessionDate.getDate()
      );

      // Filtro por data
      if (startDate) {
        const startDateOnly = new Date(
          startDate.getFullYear(),
          startDate.getMonth(),
          startDate.getDate()
        );
        if (sessionDateOnly < startDateOnly) return false;
      }
      if (endDate) {
        const endDateOnly = new Date(
          endDate.getFullYear(),
          endDate.getMonth(),
          endDate.getDate()
        );
        if (sessionDateOnly > endDateOnly) return false;
      }

      // Filtro por modo (considera recordedType quando presente)
      const sessionTypeForFilter = session.recordedType || session.type;
      if (selectedMode !== "all" && sessionTypeForFilter !== selectedMode)
        return false;

      return true;
    });

    this.updateHistoryDisplay();
    this.updateTotals();
  }

  // Atualiza o histórico
  updateHistoryDisplay() {
    const historyList = document.getElementById("history-list");
    historyList.innerHTML = "";

    this.filteredHistory
      .slice()
      .reverse()
      .forEach((session) => {
        const card = document.createElement("div");
        card.className =
          "history-card p-4 rounded-lg bg-gray-50 dark:bg-gray-700";
        const displayType =
          session.recordedType ||
          (session.type === "free-study"
            ? "study"
            : session.type === "free-pause"
            ? "pause"
            : session.type === "free-questions"
            ? "questions"
            : session.type);
        const modeColor = {
          study: "bg-blue-100 text-blue-800 dark:bg-blue-900/30",
          questions: "bg-purple-100 text-purple-800 dark:bg-purple-900/30",
          "short-break": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30",
          "long-break": "bg-green-100 text-green-800 dark:bg-green-900/30",
          pause: "bg-gray-100 text-gray-800 dark:bg-gray-600/30",
        }[displayType];

        const modeLabel = {
          study: "Estudo",
          questions: "Questões",
          "short-break": "Pausa Curta",
          "long-break": "Pausa Longa",
          pause: "Pausa",
        }[displayType];

        card.innerHTML = `
                <div class="flex justify-between items-start">
                    <div>
                        <p class="font-medium text-black dark:text-white">${
                          session.subject
                        }</p>
                        ${
                          session.topic
                            ? `<p class="text-sm text-gray-500">Assunto: ${session.topic}</p>`
                            : ""
                        }
                        <p class="text-sm text-gray-500">${session.date}</p>
                    </div>
                    <span class="px-2 py-1 text-xs rounded-full ${modeColor}">${modeLabel}</span>
                </div>
                <div class="mt-2">
                    <p class="text-sm text-gray-500">Iniciado: ${
                      session.timeStarted
                    }</p>
                    ${
                      session.timeEnded
                        ? `<p class="text-sm text-gray-500">Finalizado: ${session.timeEnded}</p>`
                        : ""
                    }
                    ${
                      session.duration
                        ? `<p class="text-lg font-bold mt-1 text-black dark:text-white">${this.formatTimeForDisplay(
                            session.time
                          )}</p>`
                        : ""
                    }
                </div>
            `;

        historyList.appendChild(card);
      });
  }

  // Atualiza os totais baseado no histórico filtrado
  updateTotals() {
    let studySeconds = 0;
    let questionsSeconds = 0;
    let breakSeconds = 0;

    this.filteredHistory.forEach((session) => {
      const t =
        session.recordedType ||
        (session.type === "free-study"
          ? "study"
          : session.type === "free-pause"
          ? "pause"
          : session.type === "free-questions"
          ? "questions"
          : session.type);

      if (t === "study") {
        studySeconds += session.time || 0;
      } else if (t === "questions") {
        questionsSeconds += session.time || 0;
      } else if (["short-break", "long-break", "pause"].includes(t)) {
        breakSeconds += session.time || 0;
      }
    });

    const totalStudy = document.getElementById("total-study");
    const totalQuestions = document.getElementById("total-questions");
    const totalStudyQuestions = document.getElementById(
      "total-study-questions"
    );
    const totalBreaks = document.getElementById("total-breaks");
    const totalAll = document.getElementById("total-all");

    totalStudy.textContent = this.formatTimeForDisplay(studySeconds);
    totalQuestions.textContent = this.formatTimeForDisplay(questionsSeconds);
    totalStudyQuestions.textContent = this.formatTimeForDisplay(
      studySeconds + questionsSeconds
    );
    totalBreaks.textContent = this.formatTimeForDisplay(breakSeconds);
    totalAll.textContent = this.formatTimeForDisplay(
      studySeconds + questionsSeconds + breakSeconds
    );
  }

  // Exporta para CSV apenas o histórico filtrado
  exportToCSV() {
    if (this.filteredHistory.length === 0) {
      alert("Nenhuma sessão encontrada com os filtros atuais");
      return;
    }

    const headers = [
      "Modo",
      "Disciplina",
      "Assunto",
      "Data",
      "Início",
      "Fim",
      "Duração",
    ];
    const rows = this.filteredHistory.map((session) => {
      const t =
        session.recordedType ||
        (session.type === "free-study"
          ? "study"
          : session.type === "free-pause"
          ? "pause"
          : session.type === "free-questions"
          ? "questions"
          : session.type);

      const modeLabel = {
        study: "Estudo",
        questions: "Questões",
        "short-break": "Pausa Curta",
        "long-break": "Pausa Longa",
        pause: "Pausa",
      }[t];

      return [
        modeLabel,
        session.subject,
        session.topic || "",
        session.date,
        session.timeStarted,
        session.timeEnded || "",
        this.formatTimeForExport(session.time),
      ];
    });

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += headers.join(";") + "\r\n";
    csvContent += rows.map((row) => row.join(";")).join("\r\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);

    // Nome do arquivo com período do filtro
    let fileName = "relatorio_estudo";
    if (this.currentFilter.startDate && this.currentFilter.endDate) {
      const start = this.currentFilter.startDate.toISOString().slice(0, 10);
      const end = this.currentFilter.endDate.toISOString().slice(0, 10);
      fileName += `_${start}_a_${end}`;
    } else {
      const today = new Date();
      const todayString =
        today.getFullYear() +
        "-" +
        String(today.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(today.getDate()).padStart(2, "0");
      fileName += `_${todayString}`;
    }

    link.setAttribute("download", `${fileName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Limpa todo o histórico
  clearAllHistory() {
    window.sessionHistory = [];
    window.totalStudySeconds = 0;
    window.totalQuestionsSeconds = 0;
    window.totalBreakSeconds = 0;

    localStorage.removeItem("pomodoroHistory");
    localStorage.removeItem("totalStudySeconds");
    localStorage.removeItem("totalQuestionsSeconds");
    localStorage.removeItem("totalBreakSeconds");

    this.applyDateFilter();
    this.updateTotals();
    window.timerModule.saveState();

    this.closeConfirmModal();
  }

  // Mostra modal de confirmação
  showConfirmModal() {
    const confirmModal = document.getElementById("confirm-modal");
    const confirmTitle = document.getElementById("confirm-title");
    const confirmMessage = document.getElementById("confirm-message");

    confirmTitle.textContent = "Confirmar Ação";
    confirmMessage.textContent =
      "Tem certeza que deseja limpar todo o histórico? Esta ação não pode ser desfeita.";

    confirmModal.classList.add("show");
    confirmModal.classList.remove("opacity-0");
    confirmModal.classList.remove("pointer-events-none");
  }

  // Fecha modal de confirmação
  closeConfirmModal() {
    const confirmModal = document.getElementById("confirm-modal");

    confirmModal.classList.remove("show");
    confirmModal.classList.add("opacity-0");
    confirmModal.classList.add("pointer-events-none");
  }

  // Alterna visibilidade dos filtros
  toggleFilters() {
    const filterContainer = document.getElementById("filter-container");
    filterContainer.classList.toggle("collapsed");
    filterContainer.classList.toggle("expanded");
  }

  // Reseta filtros para hoje
  resetFilters() {
    const startDateFilter = document.getElementById("start-date-filter");
    const endDateFilter = document.getElementById("end-date-filter");
    const modeFilter = document.getElementById("mode-filter");

    const today = new Date();
    const todayString =
      today.getFullYear() +
      "-" +
      String(today.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(today.getDate()).padStart(2, "0");
    startDateFilter.value = todayString;
    endDateFilter.value = todayString;
    modeFilter.value = "all";
    this.applyDateFilter();
  }

  // Mostra todo o período
  showAllPeriod() {
    const startDateFilter = document.getElementById("start-date-filter");
    const endDateFilter = document.getElementById("end-date-filter");
    const modeFilter = document.getElementById("mode-filter");

    startDateFilter.value = "";
    endDateFilter.value = "";
    modeFilter.value = "all";
    this.applyDateFilter();
  }

  // Formata tempo para exibição (segundos para HH:MM:SS ou MM:SS ou SS)
  formatTimeForDisplay(seconds) {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours.toString().padStart(2, "0")}:${mins
        .toString()
        .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    } else if (mins > 0) {
      return `${mins.toString().padStart(2, "0")}:${secs
        .toString()
        .padStart(2, "0")}`;
    } else {
      return `${secs}s`;
    }
  }

  // Formata tempo para exportação (segundos para minutos ou segundos)
  formatTimeForExport(seconds) {
    if (seconds >= 60) {
      return (seconds / 60).toFixed(2) + " min";
    } else {
      return seconds + " s";
    }
  }
}
