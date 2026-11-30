/**
 * ARCADE WORLD - Motor Principal e Catálogo de Jogos (PC + Mobile)
 */

const ArcadeCore = (() => {
  const hubEl = document.getElementById('friv-hub');
  const gridEl = document.getElementById('games-grid');
  const cabinetEl = document.getElementById('arcade-cabinet');
  const stageEl = document.getElementById('game-stage');
  const touchEl = document.getElementById('touch-controls');
  const optionsBarEl = document.getElementById('game-options-bar');
  const titleEl = document.getElementById('active-game-title');
  const scoreP1El = document.getElementById('score-p1');
  const scoreP2El = document.getElementById('score-p2');
  const timerEl = document.getElementById('game-timer');
  const controlsInfoEl = document.getElementById('controls-info');
  const rulesInfoEl = document.getElementById('rules-info');
  const overlayEl = document.getElementById('game-overlay');
  const overlayTitleEl = document.getElementById('overlay-title');
  const overlayMsgEl = document.getElementById('overlay-message');
  const btnRestart = document.getElementById('btn-restart-game');
  const btnBack = document.getElementById('btn-back-menu');
  const mascotBox = document.getElementById('mascot-container');
  const mascotSpeech = document.getElementById('mascot-speech');

  let currentCleanup = null;

  function setMascotMessage(text, excited = false) {
    mascotSpeech.textContent = text;
    mascotBox.classList.toggle('excited', excited);
  }

  function updateHUD({ p1, p2 = null, timer = null }) {
    if (p1 !== undefined) scoreP1El.textContent = p1;
    scoreP2El.classList.toggle('hidden', p2 === null);
    if (p2 !== null) scoreP2El.textContent = p2;

    timerEl.classList.toggle('hidden', timer === null);
    if (timer !== null) timerEl.textContent = timer;
  }

  function showOverlay(title, message, isVictory = false) {
    overlayTitleEl.textContent = title;
    overlayTitleEl.style.color = isVictory ? 'var(--neon-green)' : 'var(--neon-magenta)';
    overlayMsgEl.textContent = message;
    overlayEl.classList.remove('hidden');
    setMascotMessage(
      isVictory ? 'Manda ver! Quer tentar de novo?' : 'Quase! Toca em Jogar Novamente para forrar!',
      isVictory
    );
  }

  function hideOverlay() {
    overlayEl.classList.add('hidden');
  }

  function stopCurrentGame() {
    if (typeof currentCleanup === 'function') {
      currentCleanup();
      currentCleanup = null;
    }
    stageEl.innerHTML = '';
    optionsBarEl.innerHTML = '';
    touchEl.innerHTML = '';
    touchEl.classList.add('hidden');
    hideOverlay();
  }

  function returnToHub() {
    stopCurrentGame();
    cabinetEl.classList.add('hidden');
    cabinetEl.setAttribute('aria-hidden', 'true');
    hubEl.classList.remove('hidden');
    setMascotMessage('De volta ao menu! Escolha outro cartucho.', false);
  }

  function launchGame(gameObj) {
    stopCurrentGame();
    hubEl.classList.add('hidden');
    cabinetEl.classList.remove('hidden');
    cabinetEl.setAttribute('aria-hidden', 'false');

    titleEl.textContent = gameObj.title;
    rulesInfoEl.textContent = gameObj.rules;
    controlsInfoEl.innerHTML = gameObj.controls
      .map(c => `<div class="key-row"><span>${c.action}</span><span class="key-cap">${c.keys}</span></div>`)
      .join('');

    setMascotMessage(`Bora de ${gameObj.title}! Bom jogo!`, true);
    btnRestart.onclick = () => launchGame(gameObj);

    currentCleanup = gameObj.mount({
      stageEl,
      touchEl,
      optionsBarEl,
      updateHUD,
      showOverlay,
      hideOverlay,
      setMascotMessage
    });
  }

  btnBack.addEventListener('click', returnToHub);

  return {
    initHub(catalog) {
      gridEl.innerHTML = '';
      catalog.forEach(game => {
        const tile = document.createElement('article');
        tile.className = 'game-tile';
        tile.style.setProperty('--tile-color', game.color);
        tile.innerHTML = `
          <div>
            <div class="tile-top-row">
              <span class="tile-pill">${game.tag}</span>
              <span class="tile-badge">${game.players}</span>
            </div>
            <div class="tile-banner">${game.bannerSvg}</div>
          </div>
          <div class="tile-info">
            <h2 class="tile-title">${game.title}</h2>
            <p class="tile-subtitle">${game.tagline}</p>
          </div>
        `;
        tile.addEventListener('mouseenter', () => {
          setMascotMessage(`${game.title}: ${game.tip}`, true);
        });
        tile.addEventListener('mouseleave', () => {
          setMascotMessage('Toque ou clique em um cartucho para jogar no PC ou celular!', false);
        });
        tile.addEventListener('click', () => launchGame(game));
        gridEl.appendChild(tile);
      });
    }
  };
})();

/* Helper para criar D-Pad Touch no celular/tela sensível */
function createDpad(label, onDirection) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="touch-group-label">${label}</div>`;
  const pad = document.createElement('div');
  pad.className = 'dpad';

  const layout = [
    null, { label: '▲', dir: { x: 0, y: -1 } }, null,
    { label: '◀', dir: { x: -1, y: 0 } }, null, { label: '▶', dir: { x: 1, y: 0 } },
    null, { label: '▼', dir: { x: 0, y: 1 } }, null
  ];

  layout.forEach(item => {
    if (!item) {
      pad.appendChild(document.createElement('div'));
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'touch-btn';
    btn.textContent = item.label;
    const trigger = (e) => {
      e.preventDefault();
      onDirection(item.dir);
    };
    btn.addEventListener('pointerdown', trigger);
    pad.appendChild(btn);
  });

  wrap.appendChild(pad);
  return wrap;
}

/* ============================================================================
   1. COBRINHA COM CARINHA (SNAKE) - 1P & 2P LOCAL (PC + MOBILE)
   ============================================================================ */
function mountSnake({ stageEl, touchEl, optionsBarEl, updateHUD, showOverlay }) {
  let mode = '1P';
  let intervalId = null;

  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 480;
  stageEl.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const gridSize = 24;
  const tileCount = canvas.width / gridSize;

  let s1, s2, food, score1, score2, gameOver;

  function applyDirection(snake, dir) {
    if (dir.x !== 0 && snake.dir.x === 0) snake.nextDir = { x: dir.x, y: 0 };
    if (dir.y !== 0 && snake.dir.y === 0) snake.nextDir = { x: 0, y: dir.y };
  }

  function renderTouchControls() {
    touchEl.innerHTML = '';
    touchEl.classList.remove('hidden');

    if (mode === '1P') {
      touchEl.appendChild(createDpad('CONTROLE (P1)', dir => applyDirection(s1, dir)));
    } else {
      touchEl.appendChild(createDpad('JOGADOR 1 (VERDE)', dir => applyDirection(s1, dir)));
      touchEl.appendChild(createDpad('JOGADOR 2 (CIANO)', dir => applyDirection(s2, dir)));
    }
  }

  function renderOptions() {
    optionsBarEl.innerHTML = `
      <button class="opt-btn ${mode === '1P' ? 'active' : ''}" data-m="1P">1 Jogador</button>
      <button class="opt-btn ${mode === '2P' ? 'active' : ''}" data-m="2P">2 Jogadores (Local)</button>
    `;
    optionsBarEl.querySelectorAll('.opt-btn').forEach(btn => {
      btn.onclick = () => {
        mode = btn.dataset.m;
        renderOptions();
        renderTouchControls();
        reset();
      };
    });
  }

  function spawnFood() {
    let valid = false;
    while (!valid) {
      food = {
        x: Math.floor(Math.random() * tileCount),
        y: Math.floor(Math.random() * tileCount)
      };
      const hit1 = s1.body.some(p => p.x === food.x && p.y === food.y);
      const hit2 = mode === '2P' && s2.body.some(p => p.x === food.x && p.y === food.y);
      if (!hit1 && !hit2) valid = true;
    }
  }

  function reset() {
    clearInterval(intervalId);
    gameOver = false;
    score1 = 0;
    score2 = 0;

    s1 = {
      body: [{ x: 5, y: 10 }, { x: 4, y: 10 }, { x: 3, y: 10 }],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      bodyColor: '#39ff14',
      headColor: '#7dff6b'
    };

    s2 = {
      body: [{ x: 14, y: 10 }, { x: 15, y: 10 }, { x: 16, y: 10 }],
      dir: { x: -1, y: 0 },
      nextDir: { x: -1, y: 0 },
      bodyColor: '#00f3ff',
      headColor: '#8cf9ff'
    };

    spawnFood();
    updateHUD({
      p1: `P1: ${score1}`,
      p2: mode === '2P' ? `P2: ${score2}` : null
    });

    intervalId = setInterval(tick, 115);
  }

  function handleKey(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (mode === '1P') {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') applyDirection(s1, { x: 0, y: -1 });
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') applyDirection(s1, { x: 0, y: 1 });
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') applyDirection(s1, { x: -1, y: 0 });
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') applyDirection(s1, { x: 1, y: 0 });
    } else {
      if (e.key === 'w' || e.key === 'W') applyDirection(s1, { x: 0, y: -1 });
      if (e.key === 's' || e.key === 'S') applyDirection(s1, { x: 0, y: 1 });
      if (e.key === 'a' || e.key === 'A') applyDirection(s1, { x: -1, y: 0 });
      if (e.key === 'd' || e.key === 'D') applyDirection(s1, { x: 1, y: 0 });

      if (e.key === 'ArrowUp') applyDirection(s2, { x: 0, y: -1 });
      if (e.key === 'ArrowDown') applyDirection(s2, { x: 0, y: 1 });
      if (e.key === 'ArrowLeft') applyDirection(s2, { x: -1, y: 0 });
      if (e.key === 'ArrowRight') applyDirection(s2, { x: 1, y: 0 });
    }
  }

  function stepSnake(snake) {
    snake.dir = snake.nextDir;
    const head = {
      x: snake.body[0].x + snake.dir.x,
      y: snake.body[0].y + snake.dir.y
    };
    snake.body.unshift(head);
    if (head.x === food.x && head.y === food.y) return true;
    snake.body.pop();
    return false;
  }

  function checkCrash(snake, otherSnake) {
    const h = snake.body[0];
    if (h.x < 0 || h.x >= tileCount || h.y < 0 || h.y >= tileCount) return true;
    for (let i = 1; i < snake.body.length; i++) {
      if (h.x === snake.body[i].x && h.y === snake.body[i].y) return true;
    }
    if (otherSnake) {
      for (let i = 0; i < otherSnake.body.length; i++) {
        if (h.x === otherSnake.body[i].x && h.y === otherSnake.body[i].y) return true;
      }
    }
    return false;
  }

  function tick() {
    if (gameOver) return;

    const ate1 = stepSnake(s1);
    const ate2 = mode === '2P' ? stepSnake(s2) : false;

    if (ate1) { score1 += 10; spawnFood(); }
    if (ate2) { score2 += 10; spawnFood(); }

    updateHUD({
      p1: `P1: ${score1}`,
      p2: mode === '2P' ? `P2: ${score2}` : null
    });

    const crash1 = checkCrash(s1, mode === '2P' ? s2 : null);
    const crash2 = mode === '2P' ? checkCrash(s2, s1) : false;

    if (crash1 || crash2) {
      gameOver = true;
      clearInterval(intervalId);
      if (mode === '1P') {
        showOverlay('GAME OVER', `Pontuação Final: ${score1} pts`);
      } else {
        const msg = crash1 && crash2
          ? 'Empate! Ambas bateram!'
          : crash1 ? 'Jogador 2 (Ciano) Venceu!' : 'Jogador 1 (Verde) Venceu!';
        showOverlay('FIM DA DISPUTA', `${msg} (P1: ${score1} | P2: ${score2})`, true);
      }
      return;
    }

    draw();
  }

  /* Desenha a cabeça da cobra com carinha expressiva */
  function drawSnakeHead(sn) {
    const head = sn.body[0];
    const px = head.x * gridSize;
    const py = head.y * gridSize;

    ctx.fillStyle = sn.headColor;
    ctx.beginPath();
    ctx.roundRect(px + 1, py + 1, gridSize - 2, gridSize - 2, 6);
    ctx.fill();

    // Offset dos olhos e boquinha conforme direção
    let ox = 0, oy = 0;
    if (sn.dir.x === 1) ox = 3;
    else if (sn.dir.x === -1) ox = -3;
    else if (sn.dir.y === -1) oy = -3;
    else if (sn.dir.y === 1) oy = 3;

    // Olhos
    ctx.fillStyle = '#12121a';
    ctx.beginPath();
    ctx.arc(px + 7 + ox, py + 8 + oy, 3, 0, Math.PI * 2);
    ctx.arc(px + 17 + ox, py + 8 + oy, 3, 0, Math.PI * 2);
    ctx.fill();

    // Brilho nos olhos
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px + 7.8 + ox, py + 7.2 + oy, 1.1, 0, Math.PI * 2);
    ctx.arc(px + 17.8 + ox, py + 7.2 + oy, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Bochechas / sorriso
    ctx.strokeStyle = '#ff007f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(px + 12 + ox * 0.6, py + 14 + oy * 0.6, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  function draw() {
    ctx.fillStyle = '#09090f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#151524';
    for (let i = 0; i <= tileCount; i++) {
      ctx.beginPath();
      ctx.moveTo(i * gridSize, 0);
      ctx.lineTo(i * gridSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * gridSize);
      ctx.lineTo(canvas.width, i * gridSize);
      ctx.stroke();
    }

    // Comida
    ctx.fillStyle = '#ff007f';
    ctx.beginPath();
    ctx.arc(food.x * gridSize + gridSize / 2, food.y * gridSize + gridSize / 2, gridSize / 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Corpo e carinha
    [s1, ...(mode === '2P' ? [s2] : [])].forEach(sn => {
      for (let i = sn.body.length - 1; i >= 1; i--) {
        const seg = sn.body[i];
        ctx.fillStyle = sn.bodyColor;
        ctx.beginPath();
        ctx.roundRect(seg.x * gridSize + 2, seg.y * gridSize + 2, gridSize - 4, gridSize - 4, 5);
        ctx.fill();
      }
      drawSnakeHead(sn);
    });
  }

  window.addEventListener('keydown', handleKey);
  renderOptions();
  renderTouchControls();
  reset();

  return () => {
    clearInterval(intervalId);
    window.removeEventListener('keydown', handleKey);
  };
}

/* ============================================================================
   2. CAMPO MINADO (MINESWEEPER) - 1P (PC + MOBILE)
   ============================================================================ */
function mountMinesweeper({ stageEl, optionsBarEl, updateHUD, showOverlay }) {
  let difficulty = 'easy';
  let flagModeMobile = false;

  const configs = {
    easy: { rows: 9, cols: 9, mines: 10 },
    medium: { rows: 11, cols: 11, mines: 18 }
  };

  let board = [];
  let flagsLeft = 0;
  let seconds = 0;
  let timerId = null;
  let started = false;
  let ended = false;

  const numColors = ['', '#00f3ff', '#39ff14', '#ff007f', '#ffe600', '#ff6b00', '#b84dff', '#fff', '#aaa'];

  function renderOptions() {
    optionsBarEl.innerHTML = `
      <button class="opt-btn ${difficulty === 'easy' ? 'active' : ''}" data-d="easy">Fácil (9x9)</button>
      <button class="opt-btn ${difficulty === 'medium' ? 'active' : ''}" data-d="medium">Médio (11x11)</button>
      <button class="opt-btn ${flagModeMobile ? 'active' : ''}" id="btn-flag-mode">🚩 Modo Bandeira: ${flagModeMobile ? 'ON' : 'OFF'}</button>
    `;

    optionsBarEl.querySelectorAll('[data-d]').forEach(btn => {
      btn.onclick = () => {
        difficulty = btn.dataset.d;
        renderOptions();
        initBoard();
      };
    });

    const flagBtn = document.getElementById('btn-flag-mode');
    if (flagBtn) {
      flagBtn.onclick = () => {
        flagModeMobile = !flagModeMobile;
        renderOptions();
      };
    }
  }

  function initBoard() {
    clearInterval(timerId);
    started = false;
    ended = false;
    seconds = 0;
    const { rows, cols, mines } = configs[difficulty];
    flagsLeft = mines;

    updateHUD({ p1: `🚩 ${flagsLeft}`, timer: '00:00' });

    board = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => ({
        r, c, mine: false, revealed: false, flagged: false, count: 0
      }))
    );

    let placed = 0;
    while (placed < mines) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      if (!board[r][c].mine) {
        board[r][c].mine = true;
        placed++;
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (board[r][c].mine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc].mine) count++;
          }
        }
        board[r][c].count = count;
      }
    }

    renderGrid();
  }

  function startTimer() {
    if (started) return;
    started = true;
    timerId = setInterval(() => {
      seconds++;
      const m = String(Math.floor(seconds / 60)).padStart(2, '0');
      const s = String(seconds % 60).padStart(2, '0');
      updateHUD({ p1: `🚩 ${flagsLeft}`, timer: `${m}:${s}` });
    }, 1000);
  }

  function revealCell(r, c) {
    const { rows, cols } = configs[difficulty];
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    const cell = board[r][c];
    if (cell.revealed || cell.flagged) return;

    cell.revealed = true;

    if (cell.mine) {
      ended = true;
      clearInterval(timerId);
      board.forEach(row => row.forEach(cel => { if (cel.mine) cel.revealed = true; }));
      renderGrid();
      showOverlay('KABOOM!', 'Você clicou em uma mina!');
      return;
    }

    if (cell.count === 0) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr !== 0 || dc !== 0) revealCell(r + dr, c + dc);
        }
      }
    }
  }

  function toggleFlag(cell) {
    if (cell.revealed) return;
    cell.flagged = !cell.flagged;
    flagsLeft += cell.flagged ? -1 : 1;
    updateHUD({ p1: `🚩 ${flagsLeft}` });
  }

  function checkWin() {
    const { rows, cols, mines } = configs[difficulty];
    let revealedSafe = 0;
    board.forEach(row => row.forEach(cell => {
      if (cell.revealed && !cell.mine) revealedSafe++;
    }));
    if (revealedSafe === rows * cols - mines) {
      ended = true;
      clearInterval(timerId);
      showOverlay('CAMPO LIMPO!', `Vitória em ${seconds}s!`, true);
    }
  }

  function renderGrid() {
    const { cols } = configs[difficulty];
    stageEl.innerHTML = '';
    const gridDiv = document.createElement('div');
    gridDiv.className = 'mines-grid';
    gridDiv.style.gridTemplateColumns = `repeat(${cols}, auto)`;

    board.forEach(row => {
      row.forEach(cell => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mine-cell';
        if (cell.revealed) {
          btn.classList.add('revealed');
          if (cell.mine) {
            btn.classList.add('mine');
            btn.textContent = '💣';
          } else if (cell.count > 0) {
            btn.textContent = cell.count;
            btn.style.color = numColors[cell.count];
          }
        } else if (cell.flagged) {
          btn.textContent = '🚩';
        }

        btn.addEventListener('click', () => {
          if (ended) return;
          startTimer();
          if (flagModeMobile) {
            toggleFlag(cell);
          } else {
            if (cell.flagged) return;
            revealCell(cell.r, cell.c);
          }
          renderGrid();
          if (!ended) checkWin();
        });

        btn.addEventListener('contextmenu', e => {
          e.preventDefault();
          if (ended) return;
          startTimer();
          toggleFlag(cell);
          renderGrid();
        });

        gridDiv.appendChild(btn);
      });
    });

    stageEl.appendChild(gridDiv);
  }

  renderOptions();
  initBoard();

  return () => clearInterval(timerId);
}

/* ============================================================================
   3. PONG NEON (1P vs CPU & 2P LOCAL) - SUBSTITUINDO PAC-MAN (PC + MOBILE)
   ============================================================================ */
function mountPong({ stageEl, touchEl, optionsBarEl, updateHUD, showOverlay }) {
  let mode = 'CPU';
  let animId = null;
  let gameEnded = false;

  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 360;
  stageEl.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const paddleH = 74;
  const paddleW = 12;
  const maxScore = 7;

  let p1Y = canvas.height / 2 - paddleH / 2;
  let p2Y = canvas.height / 2 - paddleH / 2;
  let score1 = 0, score2 = 0;

  const keys = {};
  let touchDir1 = 0;
  let touchDir2 = 0;

  const ball = { x: canvas.width / 2, y: canvas.height / 2, vx: 4.5, vy: 3, r: 8 };

  function resetBall(dir = 1) {
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.vx = 4.6 * dir;
    ball.vy = (Math.random() * 4 - 2) || 2.2;
  }

  function renderTouchControls() {
    touchEl.innerHTML = '';
    touchEl.classList.remove('hidden');

    const makePad = (title, setter) => {
      const box = document.createElement('div');
      box.innerHTML = `<div class="touch-group-label">${title}</div>`;
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.gap = '8px';

      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'touch-btn cyan';
      up.textContent = '▲ SUBIR';
      up.onpointerdown = (e) => { e.preventDefault(); setter(-1); };
      up.onpointerup = up.onpointerleave = () => setter(0);

      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'touch-btn cyan';
      down.textContent = '▼ DESCER';
      down.onpointerdown = (e) => { e.preventDefault(); setter(1); };
      down.onpointerup = down.onpointerleave = () => setter(0);

      row.appendChild(up);
      row.appendChild(down);
      box.appendChild(row);
      return box;
    };

    touchEl.appendChild(makePad('JOGADOR 1', v => { touchDir1 = v; }));
    if (mode === '2P') {
      touchEl.appendChild(makePad('JOGADOR 2', v => { touchDir2 = v; }));
    }
  }

  function renderOptions() {
    optionsBarEl.innerHTML = `
      <button class="opt-btn ${mode === 'CPU' ? 'active' : ''}" data-m="CPU">1P vs CPU</button>
      <button class="opt-btn ${mode === '2P' ? 'active' : ''}" data-m="2P">2 Jogadores (Local)</button>
    `;
    optionsBarEl.querySelectorAll('.opt-btn').forEach(btn => {
      btn.onclick = () => {
        mode = btn.dataset.m;
        score1 = 0; score2 = 0;
        p1Y = canvas.height / 2 - paddleH / 2;
        p2Y = canvas.height / 2 - paddleH / 2;
        updateHUD({ p1: `P1: ${score1}`, p2: `${mode === 'CPU' ? 'CPU' : 'P2'}: ${score2}` });
        renderOptions();
        renderTouchControls();
        resetBall(1);
      };
    });
  }

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
    keys[e.key] = true;
  }
  function onKeyUp(e) {
    keys[e.key] = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  updateHUD({ p1: `P1: ${score1}`, p2: `CPU: ${score2}` });
  renderOptions();
  renderTouchControls();
  resetBall(1);

  function update() {
    if (gameEnded) return;

    const speed = 5.5;
    if (keys['w'] || keys['W'] || touchDir1 === -1) p1Y -= speed;
    if (keys['s'] || keys['S'] || touchDir1 === 1) p1Y += speed;
    if (mode === '1P' || mode === 'CPU') {
      if (keys['ArrowUp']) p1Y -= speed;
      if (keys['ArrowDown']) p1Y += speed;
    }
    p1Y = Math.max(0, Math.min(canvas.height - paddleH, p1Y));

    if (mode === '2P') {
      if (keys['ArrowUp'] || touchDir2 === -1) p2Y -= speed;
      if (keys['ArrowDown'] || touchDir2 === 1) p2Y += speed;
    } else {
      const center = p2Y + paddleH / 2;
      if (center < ball.y - 8) p2Y += 4.1;
      else if (center > ball.y + 8) p2Y -= 4.1;
    }
    p2Y = Math.max(0, Math.min(canvas.height - paddleH, p2Y));

    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.y - ball.r < 0 || ball.y + ball.r > canvas.height) ball.vy *= -1;

    // Rebater P1
    if (ball.x - ball.r <= 24 + paddleW && ball.y >= p1Y && ball.y <= p1Y + paddleH && ball.vx < 0) {
      ball.vx = Math.abs(ball.vx) * 1.04;
      ball.vy = ((ball.y - (p1Y + paddleH / 2)) / (paddleH / 2)) * 5;
    }

    // Rebater P2
    const p2X = canvas.width - 24 - paddleW;
    if (ball.x + ball.r >= p2X && ball.y >= p2Y && ball.y <= p2Y + paddleH && ball.vx > 0) {
      ball.vx = -Math.abs(ball.vx) * 1.04;
      ball.vy = ((ball.y - (p2Y + paddleH / 2)) / (paddleH / 2)) * 5;
    }

    // Ponto
    if (ball.x < 0) {
      score2++;
      updateHUD({ p1: `P1: ${score1}`, p2: `${mode === 'CPU' ? 'CPU' : 'P2'}: ${score2}` });
      if (score2 >= maxScore) {
        gameEnded = true;
        showOverlay('FIM DE JOGO', `${mode === 'CPU' ? 'CPU' : 'Jogador 2'} venceu por ${score2} a ${score1}!`);
        return;
      }
      resetBall(-1);
    } else if (ball.x > canvas.width) {
      score1++;
      updateHUD({ p1: `P1: ${score1}`, p2: `${mode === 'CPU' ? 'CPU' : 'P2'}: ${score2}` });
      if (score1 >= maxScore) {
        gameEnded = true;
        showOverlay('VITÓRIA DO P1!', `Jogador 1 venceu por ${score1} a ${score2}!`, true);
        return;
      }
      resetBall(1);
    }
  }

  function render() {
    ctx.fillStyle = '#09090f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = '#2d2d48';
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#39ff14';
    ctx.fillRect(24, p1Y, paddleW, paddleH);

    ctx.fillStyle = '#ff007f';
    ctx.fillRect(canvas.width - 24 - paddleW, p2Y, paddleW, paddleH);

    ctx.fillStyle = '#ffe600';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop() {
    update();
    render();
    if (!gameEnded) animId = requestAnimationFrame(loop);
  }

  animId = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(animId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}

/* ============================================================================
   4. MEMÓRIA ARCADE (SUBSTITUINDO PLATAFORMA DE BLOCOS) - 1P & 2P LOCAL
   ============================================================================ */
function mountMemoryGame({ stageEl, optionsBarEl, updateHUD, showOverlay }) {
  let mode = '1P';
  const symbols = ['👾', '🕹️', '⚡', '💎', '🔥', '🎯', '🚀', '👑'];
  let deck = [];
  let flipped = [];
  let lockBoard = false;
  let moves = 0;
  let p1Pairs = 0, p2Pairs = 0;
  let turn = 1;

  function renderOptions() {
    optionsBarEl.innerHTML = `
      <button class="opt-btn ${mode === '1P' ? 'active' : ''}" data-m="1P">1 Jogador</button>
      <button class="opt-btn ${mode === '2P' ? 'active' : ''}" data-m="2P">2 Jogadores (Local)</button>
    `;
    optionsBarEl.querySelectorAll('.opt-btn').forEach(btn => {
      btn.onclick = () => {
        mode = btn.dataset.m;
        renderOptions();
        initDeck();
      };
    });
  }

  function initDeck() {
    moves = 0;
    p1Pairs = 0;
    p2Pairs = 0;
    turn = 1;
    flipped = [];
    lockBoard = false;

    updateHUD({
      p1: mode === '1P' ? `PARES: 0/8` : `P1: 0`,
      p2: mode === '2P' ? `P2: 0` : null
    });

    const pairs = [...symbols, ...symbols].map((icon, idx) => ({
      id: idx,
      icon,
      revealed: false,
      matched: false
    }));

    // Embaralhar
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    deck = pairs;
    renderBoard();
  }

  function renderBoard() {
    stageEl.innerHTML = '';
    const grid = document.createElement('div');
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(4, minmax(66px, 92px))';
    grid.style.gap = '10px';

    deck.forEach((card, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.height = '84px';
      btn.style.borderRadius = '10px';
      btn.style.fontSize = '1.9rem';
      btn.style.cursor = 'pointer';
      btn.style.border = card.matched
        ? '2px solid #39ff14'
        : card.revealed
          ? '2px solid #ffe600'
          : '2px solid #00f3ff';
      btn.style.background = card.revealed || card.matched ? '#24243d' : '#12121e';
      btn.style.color = '#fff';
      btn.textContent = card.revealed || card.matched ? card.icon : '?';

      btn.onclick = () => {
        if (lockBoard || card.revealed || card.matched) return;
        card.revealed = true;
        flipped.push(idx);
        renderBoard();

        if (flipped.length === 2) {
          lockBoard = true;
          moves++;
          const [i1, i2] = flipped;
          const c1 = deck[i1], c2 = deck[i2];

          if (c1.icon === c2.icon) {
            c1.matched = true;
            c2.matched = true;
            if (turn === 1) p1Pairs++; else p2Pairs++;
            flipped = [];
            lockBoard = false;
            updateHUD({
              p1: mode === '1P' ? `PARES: ${p1Pairs}/8` : `P1: ${p1Pairs}`,
              p2: mode === '2P' ? `P2: ${p2Pairs}` : null
            });
            renderBoard();

            if (deck.every(c => c.matched)) {
              if (mode === '1P') {
                showOverlay('MEMÓRIA AFIADA!', `Completou em ${moves} jogadas!`, true);
              } else {
                const winner = p1Pairs > p2Pairs ? 'Jogador 1 venceu!' : p2Pairs > p1Pairs ? 'Jogador 2 venceu!' : 'Empate!';
                showOverlay('FIM DA PARTIDA!', `${winner} (${p1Pairs} x ${p2Pairs})`, true);
              }
            }
          } else {
            setTimeout(() => {
              c1.revealed = false;
              c2.revealed = false;
              flipped = [];
              if (mode === '2P') turn = turn === 1 ? 2 : 1;
              lockBoard = false;
              renderBoard();
            }, 650);
          }
        }
      };

      grid.appendChild(btn);
    });

    stageEl.appendChild(grid);
  }

  renderOptions();
  initDeck();
  return () => {};
}

/* ============================================================================
   5. JOGO DA VELHA (TIC-TAC-TOE) - 1P vs CPU & 2P LOCAL
   ============================================================================ */
function mountTicTacToe({ stageEl, optionsBarEl, updateHUD, showOverlay }) {
  let vsCPU = true;
  let cells = Array(9).fill(null);
  let turn = 'X';
  let active = true;
  let winsX = 0, winsO = 0;

  const winLines = [
    [0,1,2], [3,4,5], [6,7,8],
    [0,3,6], [1,4,7], [2,5,8],
    [0,4,8], [2,4,6]
  ];

  function renderOptions() {
    optionsBarEl.innerHTML = `
      <button class="opt-btn ${vsCPU ? 'active' : ''}" data-cpu="1">1P vs CPU</button>
      <button class="opt-btn ${!vsCPU ? 'active' : ''}" data-cpu="0">2P Local</button>
    `;
    optionsBarEl.querySelectorAll('.opt-btn').forEach(btn => {
      btn.onclick = () => {
        vsCPU = btn.dataset.cpu === '1';
        winsX = 0; winsO = 0;
        renderOptions();
        resetBoard();
      };
    });
  }

  function resetBoard() {
    cells = Array(9).fill(null);
    turn = 'X';
    active = true;
    updateHUD({
      p1: `X: ${winsX}`,
      p2: `${vsCPU ? 'CPU (O)' : 'O'}: ${winsO}`
    });
    renderBoard();
  }

  function checkWinner(boardState) {
    for (const line of winLines) {
      const [a, b, c] = line;
      if (boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c]) {
        return { winner: boardState[a], line };
      }
    }
    if (boardState.every(Boolean)) return { winner: 'DRAW', line: [] };
    return null;
  }

  function cpuMove() {
    if (!active) return;
    const empty = cells.map((v, i) => (v === null ? i : null)).filter(v => v !== null);
    if (empty.length === 0) return;

    for (const mark of ['O', 'X']) {
      for (const idx of empty) {
        const copy = [...cells];
        copy[idx] = mark;
        if (checkWinner(copy)?.winner === mark) {
          makeMove(idx);
          return;
        }
      }
    }
    if (cells[4] === null) {
      makeMove(4);
      return;
    }
    makeMove(empty[Math.floor(Math.random() * empty.length)]);
  }

  function makeMove(idx) {
    if (!active || cells[idx] !== null) return;
    cells[idx] = turn;
    const result = checkWinner(cells);

    if (result) {
      active = false;
      renderBoard(result.line);
      if (result.winner === 'DRAW') {
        setTimeout(() => showOverlay('EMPATE!', 'Deu velha!'), 400);
      } else {
        if (result.winner === 'X') winsX++; else winsO++;
        updateHUD({ p1: `X: ${winsX}`, p2: `${vsCPU ? 'CPU (O)' : 'O'}: ${winsO}` });
        setTimeout(() => showOverlay(`VITÓRIA DE ${result.winner}!`, 'Três em linha!', true), 400);
      }
      return;
    }

    turn = turn === 'X' ? 'O' : 'X';
    renderBoard();

    if (vsCPU && turn === 'O' && active) {
      setTimeout(cpuMove, 260);
    }
  }

  function renderBoard(highlightLine = []) {
    stageEl.innerHTML = '';
    const boardDiv = document.createElement('div');
    boardDiv.className = 'ttt-board';

    cells.forEach((val, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ttt-cell';
      if (val) {
        btn.textContent = val;
        btn.classList.add(val.toLowerCase());
      }
      if (highlightLine.includes(idx)) btn.classList.add('win');
      btn.onclick = () => {
        if (vsCPU && turn === 'O') return;
        makeMove(idx);
      };
      boardDiv.appendChild(btn);
    });

    stageEl.appendChild(boardDiv);
  }

  renderOptions();
  resetBoard();
  return () => {};
}

/* ============================================================================
   6. XADREZ (CHESS) - 2P LOCAL
   ============================================================================ */
function mountChess({ stageEl, updateHUD, showOverlay }) {
  const glyphs = {
    wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
    bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
  };

  let board = [
    ['bR','bN','bB','bQ','bK','bB','bN','bR'],
    ['bP','bP','bP','bP','bP','bP','bP','bP'],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    ['wP','wP','wP','wP','wP','wP','wP','wP'],
    ['wR','wN','wB','wQ','wK','wB','wN','wR']
  ];

  let turn = 'w';
  let selected = null;
  let validMoves = [];
  let capW = 0, capB = 0;

  updateHUD({ p1: `CIANO: ${capW}`, p2: `MAGENTA: ${capB}` });

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function getPseudoMoves(r, c, state) {
    const piece = state[r][c];
    if (!piece) return [];
    const color = piece[0];
    const type = piece[1];
    const moves = [];

    const addSlide = (dirs) => {
      dirs.forEach(([dr, dc]) => {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
          if (!state[nr][nc]) moves.push([nr, nc]);
          else {
            if (state[nr][nc][0] !== color) moves.push([nr, nc]);
            break;
          }
          nr += dr;
          nc += dc;
        }
      });
    };

    if (type === 'P') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      if (inBounds(r + dir, c) && !state[r + dir][c]) {
        moves.push([r + dir, c]);
        if (r === startRow && !state[r + 2 * dir][c]) moves.push([r + 2 * dir, c]);
      }
      [-1, 1].forEach(dc => {
        if (inBounds(r + dir, c + dc) && state[r + dir][c + dc] && state[r + dir][c + dc][0] !== color) {
          moves.push([r + dir, c + dc]);
        }
      });
    } else if (type === 'N') {
      [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => {
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc) && (!state[nr][nc] || state[nr][nc][0] !== color)) moves.push([nr, nc]);
      });
    } else if (type === 'B') addSlide([[-1,-1],[-1,1],[1,-1],[1,1]]);
    else if (type === 'R') addSlide([[-1,0],[1,0],[0,-1],[0,1]]);
    else if (type === 'Q') addSlide([[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]);
    else if (type === 'K') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (inBounds(nr, nc) && (!state[nr][nc] || state[nr][nc][0] !== color)) moves.push([nr, nc]);
        }
      }
    }
    return moves;
  }

  function isKingInCheck(color, state) {
    let kr = -1, kc = -1;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (state[r][c] === color + 'K') { kr = r; kc = c; }
      }
    }
    const enemy = color === 'w' ? 'b' : 'w';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (state[r][c] && state[r][c][0] === enemy) {
          if (getPseudoMoves(r, c, state).some(([ar, ac]) => ar === kr && ac === kc)) return true;
        }
      }
    }
    return false;
  }

  function getLegalMoves(r, c) {
    const piece = board[r][c];
    if (!piece) return [];
    const color = piece[0];
    return getPseudoMoves(r, c, board).filter(([nr, nc]) => {
      const clone = board.map(row => [...row]);
      clone[nr][nc] = clone[r][c];
      clone[r][c] = null;
      return !isKingInCheck(color, clone);
    });
  }

  function hasAnyLegalMove(color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] && board[r][c][0] === color && getLegalMoves(r, c).length > 0) return true;
      }
    }
    return false;
  }

  function handleSquareClick(r, c) {
    const clickedPiece = board[r][c];
    if (selected) {
      const isMove = validMoves.some(([vr, vc]) => vr === r && vc === c);
      if (isMove) {
        const [sr, sc] = selected;
        const movingPiece = board[sr][sc];
        if (clickedPiece) {
          if (turn === 'w') capW++; else capB++;
          updateHUD({ p1: `CIANO: ${capW}`, p2: `MAGENTA: ${capB}` });
        }
        board[r][c] = movingPiece;
        board[sr][sc] = null;
        if (movingPiece === 'wP' && r === 0) board[r][c] = 'wQ';
        if (movingPiece === 'bP' && r === 7) board[r][c] = 'bQ';

        selected = null;
        validMoves = [];
        turn = turn === 'w' ? 'b' : 'w';

        const inCheck = isKingInCheck(turn, board);
        const canMove = hasAnyLegalMove(turn);
        render();

        if (!canMove) {
          if (inCheck) {
            const winnerName = turn === 'w' ? 'JOGADOR 2 (MAGENTA)' : 'JOGADOR 1 (CIANO)';
            showOverlay('XEQUE-MATE!', `${winnerName} venceu!`, true);
          } else {
            showOverlay('EMPATE!', 'Rei afogado!');
          }
        }
        return;
      }
    }

    if (clickedPiece && clickedPiece[0] === turn) {
      selected = [r, c];
      validMoves = getLegalMoves(r, c);
    } else {
      selected = null;
      validMoves = [];
    }
    render();
  }

  function render() {
    stageEl.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = 'chess-wrapper';

    const status = document.createElement('div');
    status.className = 'chess-status';
    const checkTag = isKingInCheck(turn, board) ? ' ⚠️ XEQUE!' : '';
    status.textContent = `Vez: ${turn === 'w' ? 'Jogador 1 (Ciano)' : 'Jogador 2 (Magenta)'}${checkTag}`;
    wrapper.appendChild(status);

    const grid = document.createElement('div');
    grid.className = 'chess-board';

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('div');
        sq.className = `chess-sq ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
        if (selected && selected[0] === r && selected[1] === c) sq.classList.add('selected');
        if (validMoves.some(([vr, vc]) => vr === r && vc === c)) {
          sq.classList.add(board[r][c] ? 'valid-capture' : 'valid-move');
        }
        const p = board[r][c];
        if (p) {
          const span = document.createElement('span');
          span.className = p[0] === 'w' ? 'piece-white' : 'piece-black';
          span.textContent = glyphs[p];
          sq.appendChild(span);
        }
        sq.onclick = () => handleSquareClick(r, c);
        grid.appendChild(sq);
      }
    }

    wrapper.appendChild(grid);
    stageEl.appendChild(wrapper);
  }

  render();
  return () => {};
}

/* ============================================================================
   CATÁLOGO DE JOGOS COM BANNERS E INICIALIZAÇÃO
   ============================================================================ */
const GAMES_CATALOG = [
  {
    id: 'snake',
    title: 'COBRINHA COM CARINHA',
    tag: 'TOUCH + PC',
    tagline: 'Coma, cresça e leve a carinha feliz até o topo!',
    players: '1P / 2P LOCAL',
    color: '#39ff14',
    tip: 'A cobrinha tem carinha e no celular aparecem botões na tela!',
    rules: 'Colete as frutas magenta para crescer. No celular use os botões na tela; no PC use WASD ou Setas.',
    controls: [
      { action: 'Celular', keys: 'Botões Direcionais' },
      { action: 'J1 (PC)', keys: 'W A S D / Setas' },
      { action: 'J2 (2P PC)', keys: 'Setas Direcionais' }
    ],
    bannerSvg: `<svg viewBox="0 0 320 130">
      <rect width="320" height="130" fill="#0d1424"/>
      <path d="M25,92 Q70,40 120,88 T215,62" fill="none" stroke="#39ff14" stroke-width="18" stroke-linecap="round"/>
      <circle cx="222" cy="60" r="18" fill="#7dff6b"/>
      <circle cx="218" cy="55" r="3" fill="#12121a"/>
      <circle cx="228" cy="55" r="3" fill="#12121a"/>
      <path d="M217,64 Q223,70 229,64" fill="none" stroke="#ff007f" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="272" cy="60" r="10" fill="#ff007f"/>
      <circle cx="275" cy="57" r="2.5" fill="#fff"/>
    </svg>`,
    mount: mountSnake
  },
  {
    id: 'minesweeper',
    title: 'CAMPO MINADO',
    tag: 'TOUCH + PC',
    tagline: 'Descubra os espaços seguros sem estourar!',
    players: '1P SOLO',
    color: '#00f3ff',
    tip: 'No celular, ative o botão "Modo Bandeira" no topo do jogo!',
    rules: 'Toque/clique para abrir casas e use bandeira para marcar bombas. Números indicam minas vizinhas.',
    controls: [
      { action: 'Abrir Casa', keys: 'Toque / Clique Esq.' },
      { action: 'Bandeira', keys: 'Botão Bandeira / Dir.' }
    ],
    bannerSvg: `<svg viewBox="0 0 320 130">
      <rect width="320" height="130" fill="#121026"/>
      <rect x="35" y="25" width="44" height="44" rx="6" fill="#2a2a44" stroke="#00f3ff" stroke-width="2"/>
      <text x="50" y="55" fill="#39ff14" font-family="monospace" font-weight="bold" font-size="24">2</text>
      <rect x="87" y="25" width="44" height="44" rx="6" fill="#1b1b2d" stroke="#444"/>
      <text x="100" y="55" fill="#ffe600" font-size="22">🚩</text>
      <circle cx="215" cy="65" r="24" fill="#ff007f"/>
      <line x1="215" y1="32" x2="215" y2="98" stroke="#00f3ff" stroke-width="4"/>
      <line x1="182" y1="65" x2="248" y2="65" stroke="#00f3ff" stroke-width="4"/>
      <circle cx="207" cy="57" r="5" fill="#fff"/>
    </svg>`,
    mount: mountMinesweeper
  },
  {
    id: 'pong',
    title: 'PONG NEON',
    tag: 'TOUCH + PC',
    tagline: 'Raquete rápida contra CPU ou amigo no mesmo aparelho',
    players: '1P vs CPU / 2P',
    color: '#ff007f',
    tip: 'Primeiro a fazer 7 pontos leva a partida!',
    rules: 'Não deixe a bola passar da sua raquete. Rebata com ângulo para vencer o oponente.',
    controls: [
      { action: 'Celular', keys: 'Botões ▲ SUBIR / ▼ DESCER' },
      { action: 'J1 (PC)', keys: 'W / S (ou Setas no 1P)' },
      { action: 'J2 (2P PC)', keys: 'Setas Cima / Baixo' }
    ],
    bannerSvg: `<svg viewBox="0 0 320 130">
      <rect width="320" height="130" fill="#0b0d1c"/>
      <line x1="160" y1="10" x2="160" y2="120" stroke="#34345c" stroke-dasharray="6 6" stroke-width="3"/>
      <rect x="40" y="34" width="12" height="58" rx="4" fill="#39ff14"/>
      <rect x="268" y="42" width="12" height="58" rx="4" fill="#ff007f"/>
      <circle cx="160" cy="65" r="11" fill="#ffe600"/>
    </svg>`,
    mount: mountPong
  },
  {
    id: 'memory',
    title: 'MEMÓRIA ARCADE',
    tag: 'TOUCH + PC',
    tagline: 'Encontre todos os pares de ícones retrô',
    players: '1P / 2P LOCAL',
    color: '#ffe600',
    tip: 'Dá para jogar sozinho tentando menos jogadas ou em 2P!',
    rules: 'Vire duas cartas por vez. Se forem iguais, o par fica aberto e você continua ou pontua.',
    controls: [
      { action: 'Virar Carta', keys: 'Toque / Clique' }
    ],
    bannerSvg: `<svg viewBox="0 0 320 130">
      <rect width="320" height="130" fill="#171229"/>
      <rect x="42" y="24" width="64" height="82" rx="8" fill="#252542" stroke="#ffe600" stroke-width="3"/>
      <text x="58" y="76" font-size="34">👾</text>
      <rect x="128" y="24" width="64" height="82" rx="8" fill="#121220" stroke="#00f3ff" stroke-width="3"/>
      <text x="148" y="76" fill="#00f3ff" font-family="monospace" font-weight="bold" font-size="34">?</text>
      <rect x="214" y="24" width="64" height="82" rx="8" fill="#252542" stroke="#ff007f" stroke-width="3"/>
      <text x="230" y="76" font-size="34">🕹️</text>
    </svg>`,
    mount: mountMemoryGame
  },
  {
    id: 'tictactoe',
    title: 'JOGO DA VELHA',
    tag: 'TOUCH + PC',
    tagline: 'Alinhe 3 símbolos contra a CPU ou um amigo',
    players: '1P vs CPU / 2P',
    color: '#00f3ff',
    tip: 'Começar pelo centro ou pelos cantos ajuda muito!',
    rules: 'Faça uma linha reta com X ou O na horizontal, vertical ou diagonal.',
    controls: [
      { action: 'Marcar Casa', keys: 'Toque / Clique' }
    ],
    bannerSvg: `<svg viewBox="0 0 320 130">
      <rect width="320" height="130" fill="#0e1624"/>
      <line x1="125" y1="20" x2="125" y2="110" stroke="#00f3ff" stroke-width="4"/>
      <line x1="195" y1="20" x2="195" y2="110" stroke="#00f3ff" stroke-width="4"/>
      <line x1="85" y1="50" x2="235" y2="50" stroke="#00f3ff" stroke-width="4"/>
      <line x1="85" y1="80" x2="235" y2="80" stroke="#00f3ff" stroke-width="4"/>
      <text x="98" y="42" fill="#39ff14" font-family="monospace" font-weight="bold" font-size="22">X</text>
      <text x="152" y="72" fill="#ff007f" font-family="monospace" font-weight="bold" font-size="22">O</text>
      <text x="206" y="102" fill="#39ff14" font-family="monospace" font-weight="bold" font-size="22">X</text>
    </svg>`,
    mount: mountTicTacToe
  },
  {
    id: 'chess',
    title: 'XADREZ ARCADE',
    tag: 'TOUCH + PC',
    tagline: 'Estratégia em 64 casas para dois jogadores',
    players: '2P LOCAL',
    color: '#ffe600',
    tip: 'Toque na peça para ver os movimentos liberados!',
    rules: 'Tabuleiro 8x8 com xeque, xeque-mate e promoção de peão para Rainha.',
    controls: [
      { action: 'Selecionar / Mover', keys: 'Toque / Clique' }
    ],
    bannerSvg: `<svg viewBox="0 0 320 130">
      <rect width="320" height="130" fill="#181426"/>
      <rect x="90" y="18" width="140" height="94" rx="6" fill="#232338" stroke="#ffe600" stroke-width="2.5"/>
      <text x="115" y="78" fill="#00f3ff" font-size="44">♔</text>
      <text x="172" y="78" fill="#ff007f" font-size="44">♛</text>
    </svg>`,
    mount: mountChess
  }
];

document.addEventListener('DOMContentLoaded', () => {
  ArcadeCore.initHub(GAMES_CATALOG);
});