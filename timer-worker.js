let timerInterval;
let remainingTime = 0;
let isRunning = false;
let lastUpdateTime = Date.now();

self.onmessage = function (e) {
  const data = e.data;

  switch (data.type) {
    case "START":
      remainingTime = data.remainingTime;
      isRunning = true;
      lastUpdateTime = Date.now();
      startTimer();
      break;

    case "PAUSE":
      isRunning = false;
      clearInterval(timerInterval);
      self.postMessage({
        type: "TIME_UPDATE",
        remainingTime: remainingTime,
        isRunning: false,
      });
      break;

    case "RESUME":
      isRunning = true;
      lastUpdateTime = Date.now();
      startTimer();
      break;

    case "RESET":
      isRunning = false;
      clearInterval(timerInterval);
      remainingTime = data.newTime || 0;
      self.postMessage({
        type: "TIME_UPDATE",
        remainingTime: remainingTime,
        isRunning: false,
      });
      break;

    case "SET_TIME":
      remainingTime = data.newTime;
      self.postMessage({
        type: "TIME_UPDATE",
        remainingTime: remainingTime,
        isRunning: isRunning,
      });
      break;
  }
};

function startTimer() {
  clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    if (!isRunning) return;

    const now = Date.now();
    const elapsedSeconds = Math.floor((now - lastUpdateTime) / 1000);

    if (elapsedSeconds > 0) {
      remainingTime -= elapsedSeconds;
      lastUpdateTime = now;

      if (remainingTime <= 0) {
        remainingTime = 0;
        isRunning = false;
        clearInterval(timerInterval);
        self.postMessage({
          type: "TIMER_COMPLETE",
          remainingTime: 0,
        });
      } else {
        self.postMessage({
          type: "TIME_UPDATE",
          remainingTime: remainingTime,
          isRunning: true,
        });
      }
    }
  }, 100);
}
