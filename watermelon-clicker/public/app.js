/* global io */
(() => {
  const socket = io({ transports: ['websocket', 'polling'] });

  const $ = (sel) => document.querySelector(sel);
  const onlineEl = $('#online');
  const globalEl = $('#global');
  const myScoreEl = $('#myScore');
  const nickEl = $('#nick');
  const btn = $('#watermelon');
  const floats = $('#floats');
  const lb = $('#lb');

  let myId = null;
  let myScore = 0;
  // Local optimistic counter so the UI feels instant despite server tick.
  let optimisticDelta = 0;

  // --- Nick handling ----------------------------------------------------------
  const savedName = localStorage.getItem('wm:nick') || '';
  if (savedName) nickEl.value = savedName;
  let nickTimer = null;
  const sendName = () => {
    const name = nickEl.value.trim().slice(0, 20);
    localStorage.setItem('wm:nick', name);
    socket.emit('setName', name);
  };
  nickEl.addEventListener('input', () => {
    clearTimeout(nickTimer);
    nickTimer = setTimeout(sendName, 350);
  });
  nickEl.addEventListener('blur', sendName);

  // --- Click handling ---------------------------------------------------------
  const spawnFloat = (x, y) => {
    const el = document.createElement('div');
    el.className = 'float';
    el.textContent = '+1';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    floats.appendChild(el);
    setTimeout(() => el.remove(), 850);
  };

  const doClick = (clientX, clientY) => {
    myScore += 1;
    optimisticDelta += 1;
    myScoreEl.textContent = formatNum(myScore);

    btn.classList.remove('pulse');
    // force reflow to restart animation
    void btn.offsetWidth;
    btn.classList.add('pulse');

    const rect = floats.getBoundingClientRect();
    const x = (clientX ?? rect.left + rect.width / 2) - rect.left;
    const y = (clientY ?? rect.top + rect.height / 2) - rect.top;
    spawnFloat(x, y);

    socket.emit('click');
  };

  btn.addEventListener('pointerdown', (e) => {
    if (document.activeElement === nickEl) nickEl.blur();
    doClick(e.clientX, e.clientY);
  });

  // Spacebar = click (when not typing nick)
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    if (document.activeElement === nickEl) return;
    e.preventDefault();
    doClick();
  });

  // --- Socket events ----------------------------------------------------------
  socket.on('hello', (data) => {
    myId = data.id;
    if (savedName) socket.emit('setName', savedName);
    applyState(data);
  });

  socket.on('state', (state) => applyState(state));

  socket.on('connect_error', () => {
    onlineEl.textContent = '—';
  });

  function applyState(state) {
    onlineEl.textContent = formatNum(state.onlineCount);
    globalEl.textContent = formatNum(state.globalClicks);

    // Reconcile my own score with what the server thinks I have.
    const mine = state.leaderboard.find((p) => p.id === myId);
    if (mine) {
      // Trust server, but keep optimistic clicks not yet acknowledged.
      myScore = mine.score + Math.max(0, optimisticDelta - 0);
      // Drain optimistic delta gradually as server catches up.
      optimisticDelta = Math.max(0, myScore - mine.score);
      myScoreEl.textContent = formatNum(mine.score);
      myScore = mine.score;
    }

    renderLeaderboard(state.leaderboard);
  }

  function renderLeaderboard(list) {
    lb.innerHTML = '';
    if (!list.length) {
      const li = document.createElement('li');
      li.textContent = 'Пусто. Будь первым!';
      lb.appendChild(li);
      return;
    }
    for (const p of list) {
      const li = document.createElement('li');
      if (p.id === myId) li.classList.add('me');
      const name = document.createElement('span');
      name.textContent = p.name || 'Аноним';
      const score = document.createElement('b');
      score.textContent = formatNum(p.score);
      li.appendChild(name);
      li.appendChild(score);
      lb.appendChild(li);
    }
  }

  function formatNum(n) {
    return new Intl.NumberFormat('ru-RU').format(n);
  }
})();
