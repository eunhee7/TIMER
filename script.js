(() => {
  const CIRCUMFERENCE = 2 * Math.PI * 135;

  const timeDisplay = document.getElementById('timeDisplay');
  const statusText = document.getElementById('statusText');
  const ringProgress = document.getElementById('ringProgress');
  const startBtn = document.getElementById('startBtn');
  const resetBtn = document.getElementById('resetBtn');
  const presets = document.querySelectorAll('.preset-btn');
  const modePills = document.querySelectorAll('.mode-pill');
  const minusBtn = document.getElementById('minusBtn');
  const plusBtn = document.getElementById('plusBtn');
  const customMinutesEl = document.getElementById('customMinutes');
  const sessionCountEl = document.getElementById('sessionCount');

  ringProgress.style.strokeDasharray = String(CIRCUMFERENCE);

  let mode = 'focus';
  let totalSeconds = 15 * 60;
  let remainingSeconds = totalSeconds;
  let running = false;
  let intervalId = null;
  let sessionCount = Number(localStorage.getItem('focus.sessionCount') || 0);

  sessionCountEl.textContent = sessionCount;

  function formatTime(sec) {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function render() {
    timeDisplay.textContent = formatTime(remainingSeconds);
    const ratio = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
    ringProgress.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - ratio));
    document.title = running
      ? `${formatTime(remainingSeconds)} · ${mode === 'focus' ? '집중' : '휴식'} — Focus`
      : 'Focus — 집중 타이머';
  }

  function setMinutesDisplay(min) {
    customMinutesEl.textContent = min;
  }

  function syncPresetActive(min) {
    presets.forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.min) === min);
    });
  }

  function setDuration(minutes, { keepRunningState = false } = {}) {
    if (!keepRunningState) stopTimer();
    minutes = Math.max(1, Math.min(180, minutes));
    totalSeconds = minutes * 60;
    remainingSeconds = totalSeconds;
    setMinutesDisplay(minutes);
    syncPresetActive(minutes);
    statusText.textContent = '시작할 준비가 됐어요';
    render();
  }

  function stopTimer() {
    running = false;
    clearInterval(intervalId);
    intervalId = null;
    startBtn.textContent = '시작';
    startBtn.classList.remove('is-running');
  }

  function startTimer() {
    running = true;
    startBtn.textContent = '일시정지';
    startBtn.classList.add('is-running');
    statusText.textContent = mode === 'focus' ? '집중하는 중...' : '휴식하는 중...';
    intervalId = setInterval(() => {
      remainingSeconds -= 1;
      if (remainingSeconds <= 0) {
        remainingSeconds = 0;
        render();
        completeTimer();
        return;
      }
      render();
    }, 1000);
  }

  function completeTimer() {
    stopTimer();
    playChime();
    statusText.textContent = mode === 'focus' ? '수고했어요! 휴식할 시간이에요' : '휴식 완료! 다시 집중해볼까요';

    if (mode === 'focus') {
      sessionCount += 1;
      sessionCountEl.textContent = sessionCount;
      localStorage.setItem('focus.sessionCount', String(sessionCount));
    }

    document.title = '⏰ 타이머 종료! — Focus';
    flashRing();
  }

  function flashRing() {
    ringProgress.style.transition = 'none';
    ringProgress.style.strokeDashoffset = '0';
    requestAnimationFrame(() => {
      ringProgress.style.transition = 'stroke-dashoffset 1s linear, stroke 0.4s ease';
    });
  }

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      const freqs = [880, 1108.73, 1318.51];
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = now + i * 0.18;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.25, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.55);
      });
    } catch (e) {
      /* audio not available */
    }
  }

  startBtn.addEventListener('click', () => {
    if (remainingSeconds <= 0) {
      setDuration(totalSeconds / 60);
    }
    running ? stopTimer() : startTimer();
    if (!running) statusText.textContent = '일시정지됨';
  });

  resetBtn.addEventListener('click', () => {
    setDuration(totalSeconds / 60);
  });

  presets.forEach(btn => {
    btn.addEventListener('click', () => {
      setDuration(Number(btn.dataset.min));
    });
  });

  minusBtn.addEventListener('click', () => {
    const current = Number(customMinutesEl.textContent);
    setDuration(current - 1);
  });

  plusBtn.addEventListener('click', () => {
    const current = Number(customMinutesEl.textContent);
    setDuration(current + 1);
  });

  modePills.forEach(pill => {
    pill.addEventListener('click', () => {
      mode = pill.dataset.mode;
      modePills.forEach(p => p.classList.toggle('active', p === pill));
      document.body.classList.toggle('break-mode', mode === 'break');
      setDuration(mode === 'focus' ? 15 : 5);
    });
  });

  setDuration(15);
})();
