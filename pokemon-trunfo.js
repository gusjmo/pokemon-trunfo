// ===== CONSTANTS =====
const STATS = [
  { key: 'hp', label: 'HP', bar: 'hp' },
  { key: 'attack', label: 'Ataque', bar: 'atk' },
  { key: 'defense', label: 'Defesa', bar: 'def' },
  { key: 'special-attack', label: 'Atq. Esp.', bar: 'spa' },
  { key: 'special-defense', label: 'Def. Esp.', bar: 'spd' },
  { key: 'speed', label: 'Velocidade', bar: 'spe' },
];

const TYPE_NAMES = {
  normal:'Normal', fire:'Fogo', water:'Água', electric:'Elétrico',
  grass:'Grama', ice:'Gelo', fighting:'Lutador', poison:'Venenoso',
  ground:'Terra', flying:'Voador', psychic:'Psíquico', bug:'Inseto',
  rock:'Pedra', ghost:'Fantasma', dragon:'Dragão', dark:'Sombrio',
  steel:'Metal', fairy:'Fada'
};

const POKEMON_POOL = [
  3,6,9,25,59,65,94,143,149,150,
  157,160,181,212,248,
  257,282,306,373,376,
  392,445,448,466,468,
  571,609,612,635,637,
  658,681,778,815,823,849,861,887,892,937
];

const TIMER_DURATION = 10;
const MAX_ROUNDS = 10;

// ===== STATE =====
let pokemonPool = [];
let currentPlayerCard = null;
let currentCpuCard = null;
let roundActive = false;
let isProcessing = false;
let selectedAttr = null;
let cpuChosenAttr = null;
let difficulty = 'medium';
let gameMode = 'cpu'; // 'cpu' or 'pvp'
let player1Name = 'Player 1';
let player2Name = 'CPU';
let timerInterval = null;
let timeLeft = TIMER_DURATION;
let currentRound = 0;
let roundStats = { wins: 0, losses: 0, draws: 0 };
let activeChooser = 1;
let roundHistory = []; // array of 'win','lose','draw'

// ===== DOM REFS =====
const $ = id => document.getElementById(id);
const startScreen = $('startScreen');
const gameScreen = $('gameScreen');
const gameOver = $('gameOver');
const loading = $('loading');
const btnStart = $('btnStart');
const btnRestart = $('btnRestart');
const btnBack = $('btnBack');
const modeSection = $('modeSection');
const setupSection = $('setupSection');
const diffSection = $('diffSection');
const p2NameField = $('p2NameField');
const playerScoreEl = $('playerScore');
const cpuScoreEl = $('cpuScore');
const roundCounterEl = $('roundCounter');
const playerCardBack = $('playerCardBack');
const playerCardFront = $('playerCardFront');
const cpuCardBack = $('cpuCardBack');
const cpuCardFront = $('cpuCardFront');
const playerImg = $('playerImg');
const playerName = $('playerName');
const playerId = $('playerId');
const playerTypes = $('playerTypes');
const playerStatsEl = $('playerStats');
const cpuImg = $('cpuImg');
const cpuName = $('cpuName');
const cpuId = $('cpuId');
const cpuTypes = $('cpuTypes');
const cpuStatsEl = $('cpuStats');
const attrButtons = $('attrButtons');
const selectorArea = $('selectorArea');
const selectorLabel = $('selectorLabel');
const resultArea = $('resultArea');
const btnConfirm = $('btnConfirm');
const timerContainer = $('timerContainer');
const timerBar = $('timerBar');
const timerText = $('timerText');
const diffTag = $('diffTag');
const turnIndicator = $('turnIndicator');
const turnNameEl = $('turnName');
const p1Label = $('p1Label');
const p2Label = $('p2Label');
const p2Badge = $('p2Badge');
const playerCardLabel = $('playerCardLabel');
const cpuCardLabel = $('cpuCardLabel');
const goEmoji = $('goEmoji');
const goTitle = $('goTitle');
const goDesc = $('goDesc');
const goStats = $('goStats');
const goRank = $('goRank');
const goRankLabel = $('goRankLabel');
const roundHistoryEl = $('roundHistory');
const confettiCanvas = $('confettiCanvas');

// ===== UTILITIES =====
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ===== MODE SELECTION =====
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    gameMode = btn.dataset.mode;

    // Show setup
    modeSection.classList.add('hidden');
    setupSection.classList.remove('hidden');

    if (gameMode === 'pvp') {
      p2NameField.classList.remove('hidden');
      diffSection.classList.add('hidden');
    } else {
      p2NameField.classList.add('hidden');
      diffSection.classList.remove('hidden');
    }
  });
});

// BACK BUTTON
btnBack.addEventListener('click', () => {
  setupSection.classList.add('hidden');
  modeSection.classList.remove('hidden');
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
});

// DIFFICULTY SELECTION
document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    difficulty = btn.dataset.diff;
  });
});

// ===== CPU AI =====
function cpuChooseAttribute(cpuCard, playerCard) {
  switch (difficulty) {
    case 'easy':
      return STATS[Math.floor(Math.random() * STATS.length)].key;
    case 'medium': {
      let best = STATS[0].key, bestVal = -1;
      STATS.forEach(s => {
        if (cpuCard.stats[s.key] > bestVal) { bestVal = cpuCard.stats[s.key]; best = s.key; }
      });
      return best;
    }
    case 'hard': {
      let best = STATS[0].key, bestDiff = -Infinity;
      STATS.forEach(s => {
        const d = cpuCard.stats[s.key] - playerCard.stats[s.key];
        if (d > bestDiff) { bestDiff = d; best = s.key; }
      });
      return best;
    }
    default:
      return STATS[Math.floor(Math.random() * STATS.length)].key;
  }
}

// ===== POKEMON FETCH =====
async function fetchPokemon(id) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
  const data = await res.json();
  const stats = {};
  data.stats.forEach(s => { stats[s.stat.name] = s.base_stat; });
  return {
    id: data.id,
    name: data.name,
    image: data.sprites.other['official-artwork'].front_default || data.sprites.front_default,
    types: data.types.map(t => t.type.name),
    stats,
    cry: (data.cries && data.cries.latest) || null,
  };
}

// ===== POKEMON CRY =====
function playCry(pokemon) {
  if (!pokemon || !pokemon.cry) return;
  try {
    const audio = new Audio(pokemon.cry);
    audio.volume = 0.4;
    audio.play().catch(() => {}); // Ignore autoplay errors
  } catch (e) { /* silent fail */ }
}

// ===== GAME START =====
async function startGame() {
  // Get names
  player1Name = $('p1Name').value.trim() || 'Player 1';
  player2Name = gameMode === 'pvp' ? ($('p2Name').value.trim() || 'Player 2') : 'CPU';

  btnStart.disabled = true;
  loading.classList.add('active');

  const ids = shuffle([...POKEMON_POOL]).slice(0, 20);
  try {
    pokemonPool = await Promise.all(ids.map(id => fetchPokemon(id)));
    roundActive = false;
    isProcessing = false;
    selectedAttr = null;
    cpuChosenAttr = null;
    currentRound = 0;
    activeChooser = 1;
    roundStats = { wins: 0, losses: 0, draws: 0 };
    roundHistory = [];

    startScreen.classList.add('hidden');
    gameOver.classList.add('hidden');
    gameScreen.classList.remove('hidden');

    // Set labels
    p1Label.textContent = player1Name;
    p2Label.textContent = player2Name;
    playerCardLabel.textContent = player1Name;
    cpuCardLabel.textContent = player2Name;
    p2Badge.textContent = gameMode === 'pvp' ? 'P2' : 'C';

    if (gameMode === 'cpu') {
      const diffLabels = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };
      diffTag.textContent = diffLabels[difficulty];
      diffTag.className = 'diff-tag ' + difficulty;
    } else {
      diffTag.textContent = 'PvP';
      diffTag.className = 'diff-tag pvp';
    }

    updateScore();
    startRound();
  } catch (err) {
    loading.querySelector('span').textContent = 'Erro ao carregar. Tente novamente.';
    console.error(err);
  } finally {
    btnStart.disabled = false;
    loading.classList.remove('active');
  }
}

// ===== SCORE & HISTORY =====
function updateScore() {
  playerScoreEl.textContent = roundStats.wins;
  cpuScoreEl.textContent = roundStats.losses;
  roundCounterEl.textContent = `Rodada ${currentRound}/${MAX_ROUNDS}`;
  renderRoundHistory();
}

function renderRoundHistory() {
  let html = '';
  for (let i = 0; i < MAX_ROUNDS; i++) {
    if (i < roundHistory.length) {
      const r = roundHistory[i];
      const icon = r === 'win' ? 'V' : r === 'lose' ? 'D' : 'E';
      html += `<div class="round-dot ${r}">${icon}</div>`;
    } else if (i === roundHistory.length && currentRound > 0 && roundHistory.length < currentRound) {
      html += `<div class="round-dot empty current">?</div>`;
    } else {
      html += `<div class="round-dot empty"></div>`;
    }
  }
  roundHistoryEl.innerHTML = html;
}

// ===== CARD RENDERING =====
function showCardSide(which, showFront) {
  const back = which === 'player' ? playerCardBack : cpuCardBack;
  const front = which === 'player' ? playerCardFront : cpuCardFront;
  if (showFront) { back.classList.add('hidden'); front.classList.remove('hidden'); }
  else { back.classList.remove('hidden'); front.classList.add('hidden'); }
}

function renderCard(card, side, hideStats) {
  const img = side === 'player' ? playerImg : cpuImg;
  const nameEl = side === 'player' ? playerName : cpuName;
  const idEl = side === 'player' ? playerId : cpuId;
  const typesEl = side === 'player' ? playerTypes : cpuTypes;
  const statsEl = side === 'player' ? playerStatsEl : cpuStatsEl;
  const cardEl = $(side === 'player' ? 'playerCard' : 'cpuCard');

  cardEl.classList.remove('winner', 'loser', 'draw');

  // Set type-based coloring
  cardEl.setAttribute('data-type', card.types[0]);

  img.src = card.image;
  img.alt = card.name;
  nameEl.textContent = card.name;
  idEl.textContent = `#${String(card.id).padStart(3, '0')}`;
  typesEl.innerHTML = card.types.map(t =>
    `<span class="type-badge type-${t}">${TYPE_NAMES[t] || t}</span>`
  ).join('');

  statsEl.innerHTML = STATS.map(s => {
    const val = card.stats[s.key] || 0;
    const pct = Math.min(val / 255 * 100, 100);
    const hidden = hideStats ? ' stat-hidden' : '';
    return `<div class="stat-row${hidden}" data-stat="${s.key}">
      <span class="stat-label">${s.label}</span>
      <div class="stat-bar-bg"><div class="stat-bar ${s.bar}" style="width:${hideStats ? 0 : pct}%"></div></div>
      <span class="stat-value">${hideStats ? '???' : val}</span>
    </div>`;
  }).join('');

  showCardSide(side, true);
}

function renderCardBack(side) {
  showCardSide(side, false);
  const cardEl = $(side === 'player' ? 'playerCard' : 'cpuCard');
  cardEl.classList.remove('winner', 'loser', 'draw');
  cardEl.removeAttribute('data-type');
}

function revealCard(side) {
  const cardEl = $(side === 'player' ? 'playerCard' : 'cpuCard');
  const card = side === 'player' ? currentPlayerCard : currentCpuCard;
  cardEl.classList.add('revealing');
  renderCard(card, side, false);
}

// ===== TIMER =====
function startTimer() {
  timeLeft = TIMER_DURATION;
  updateTimerDisplay();
  timerContainer.classList.remove('hidden');
  timerBar.classList.remove('urgent');

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerDisplay();
    if (timeLeft <= 3) timerBar.classList.add('urgent');
    if (timeLeft <= 0) { clearInterval(timerInterval); timerInterval = null; forceRandomChoice(); }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerContainer.classList.add('hidden');
}

function updateTimerDisplay() {
  const pct = (timeLeft / TIMER_DURATION) * 100;
  timerBar.style.width = pct + '%';
  const u = timeLeft <= 3 ? ' urgent' : '';
  timerText.innerHTML = `<span class="time-val${u}">${timeLeft}s</span> restantes`;
}

function forceRandomChoice() {
  if (!roundActive || isProcessing) return;
  selectedAttr = STATS[Math.floor(Math.random() * STATS.length)].key;
  if (gameMode === 'cpu') {
    cpuChosenAttr = STATS[Math.floor(Math.random() * STATS.length)].key;
  }
  document.querySelectorAll('.attr-btn').forEach(b => {
    b.classList.toggle('selected', b.dataset.stat === selectedAttr);
  });
  resolveRound(true);
}

// ===== ATTRIBUTE SELECTION =====
function buildAttrButtons() {
  attrButtons.innerHTML = '';
  STATS.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'attr-btn';
    btn.textContent = s.label;
    btn.dataset.stat = s.key;
    btn.addEventListener('click', () => selectAttribute(s.key));
    attrButtons.appendChild(btn);
  });
}

function selectAttribute(key) {
  if (isProcessing || !roundActive) return;
  selectedAttr = key;
  document.querySelectorAll('.attr-btn').forEach(b => {
    b.classList.toggle('selected', b.dataset.stat === key);
  });
  btnConfirm.classList.add('visible');
}

function confirmChoice() {
  if (!selectedAttr || isProcessing || !roundActive) return;
  stopTimer();
  resolveRound(false);
}

// ===== ROUND MANAGEMENT =====
function startRound() {
  if (currentRound >= MAX_ROUNDS) return endGame();

  currentRound++;

  const shuffled = shuffle([...pokemonPool]);
  currentPlayerCard = shuffled[0];
  currentCpuCard = shuffled[1];

  // CPU makes hidden choice
  if (gameMode === 'cpu') {
    cpuChosenAttr = cpuChooseAttribute(currentCpuCard, currentPlayerCard);
  }

  renderCardBack('player');
  renderCardBack('cpu');
  resultArea.innerHTML = '';
  resultArea.className = 'result-area';
  roundActive = true;
  selectedAttr = null;
  isProcessing = false;
  btnConfirm.classList.remove('visible');

  // Turn indicator for PvP
  if (gameMode === 'pvp') {
    const chooserName = activeChooser === 1 ? player1Name : player2Name;
    turnIndicator.classList.remove('hidden');
    turnNameEl.textContent = chooserName;
    selectorLabel.textContent = `${chooserName}, escolha um atributo:`;
  } else {
    turnIndicator.classList.add('hidden');
    selectorLabel.textContent = 'Escolha um atributo para comparar:';
  }

  updateScore();

  setTimeout(() => {
    if (gameMode === 'cpu') {
      // CPU mode: player sees own stats, CPU hidden
      renderCard(currentPlayerCard, 'player', false);
      renderCard(currentCpuCard, 'cpu', true);
    } else {
      // PvP mode: both stats hidden (only images visible)
      renderCard(currentPlayerCard, 'player', true);
      renderCard(currentCpuCard, 'cpu', true);
    }
    buildAttrButtons();
    selectorArea.classList.remove('hidden');
    startTimer();
  }, 400);
}

function resolveRound(wasForced) {
  isProcessing = true;
  roundActive = false;
  selectorArea.classList.add('hidden');
  turnIndicator.classList.add('hidden');
  document.querySelectorAll('.attr-btn').forEach(b => b.disabled = true);

  // Reveal all cards fully
  revealCard('player');
  revealCard('cpu');

  const compareAttr = selectedAttr;
  const playerVal = currentPlayerCard.stats[compareAttr] || 0;
  const cpuVal = currentCpuCard.stats[compareAttr] || 0;

  // Highlight chosen stat on both cards
  document.querySelectorAll('#playerStats .stat-row').forEach(r => {
    if (r.dataset.stat === compareAttr) r.classList.add('attacking');
  });
  document.querySelectorAll('#cpuStats .stat-row').forEach(r => {
    if (r.dataset.stat === compareAttr) r.classList.add('cpu-chosen');
  });

  const statLabel = STATS.find(s => s.key === compareAttr).label;
  const forcedText = wasForced ? '<br>⏰ Tempo esgotado! Escolha aleatória.' : '';

  let result;
  if (playerVal > cpuVal) result = 'win';
  else if (cpuVal > playerVal) result = 'lose';
  else result = 'draw';

  const pCard = $('playerCard');
  const cCard = $('cpuCard');

  // In PvP, label results with names
  const p1 = player1Name;
  const p2 = player2Name;

  setTimeout(() => {
    const isLast = currentRound >= MAX_ROUNDS;
    const nextBtn = isLast ? 'Ver resultado final' : 'Próxima rodada';

    if (result === 'win') {
      roundStats.wins++;
      roundHistory.push('win');
      pCard.classList.add('winner');
      cCard.classList.add('loser');
      playCry(currentPlayerCard); // 🔊 Winner celebrates!
      resultArea.className = 'result-area result-win';
      resultArea.innerHTML = `<h3>🎉 ${p1} venceu a rodada!</h3>
        <div class="sub">${currentPlayerCard.name} (${playerVal}) &gt; ${currentCpuCard.name} (${cpuVal}) em ${statLabel}${forcedText}</div>
        <button class="btn-next" onclick="nextRound()">${nextBtn}</button>`;
      activeChooser = 1;
    } else if (result === 'lose') {
      roundStats.losses++;
      roundHistory.push('lose');
      cCard.classList.add('winner');
      pCard.classList.add('loser');
      playCry(currentCpuCard); // 🔊 Winner celebrates!
      resultArea.className = 'result-area result-lose';
      resultArea.innerHTML = `<h3>😵 ${p2} venceu a rodada!</h3>
        <div class="sub">${currentCpuCard.name} (${cpuVal}) &gt; ${currentPlayerCard.name} (${playerVal}) em ${statLabel}${forcedText}</div>
        <button class="btn-next" onclick="nextRound()">${nextBtn}</button>`;
      activeChooser = 2;
    } else {
      roundStats.draws++;
      roundHistory.push('draw');
      pCard.classList.add('draw');
      cCard.classList.add('draw');
      resultArea.className = 'result-area result-draw';
      resultArea.innerHTML = `<h3>⚖️ Empate!</h3>
        <div class="sub">${currentPlayerCard.name} e ${currentCpuCard.name} têm ${statLabel} igual (${playerVal})${forcedText}</div>
        <button class="btn-next" onclick="nextRound()">${nextBtn}</button>`;
      activeChooser = activeChooser === 1 ? 2 : 1;
    }
    updateScore();
  }, 700);
}

function nextRound() {
  if (currentRound >= MAX_ROUNDS) { endGame(); return; }
  startRound();
}

// ===== GAME OVER =====
function getRank(wins, total) {
  const pct = wins / total;
  if (pct >= 0.9) return { letter: 'S', label: 'Lendário!', cls: 'rank-s' };
  if (pct >= 0.7) return { letter: 'A', label: 'Excelente!', cls: 'rank-a' };
  if (pct >= 0.5) return { letter: 'B', label: 'Bom jogo!', cls: 'rank-b' };
  if (pct >= 0.3) return { letter: 'C', label: 'Pode melhorar', cls: 'rank-c' };
  return { letter: 'D', label: 'Treine mais!', cls: 'rank-d' };
}

function endGame() {
  stopTimer();
  gameScreen.classList.add('hidden');
  gameOver.classList.remove('hidden');
  gameOver.style.display = 'block';

  const p1 = player1Name;
  const p2 = player2Name;
  const winner = roundStats.wins > roundStats.losses ? 'p1' : roundStats.losses > roundStats.wins ? 'p2' : 'tie';

  // Ranking
  const winnerWins = winner === 'p1' ? roundStats.wins : roundStats.losses;
  const rank = winner === 'tie' ? { letter: 'B', label: 'Jogo equilibrado!', cls: 'rank-b' } : getRank(winnerWins, MAX_ROUNDS);
  goRank.textContent = rank.letter;
  goRank.className = 'rank-badge ' + rank.cls;
  goRankLabel.textContent = rank.label;

  if (winner === 'p1') {
    goEmoji.textContent = '🏆';
    goTitle.textContent = `${p1} venceu!`;
    goTitle.className = 'win';
    goDesc.textContent = `Parabéns ${p1}! Venceu ${roundStats.wins} de ${MAX_ROUNDS} rodadas!`;
    launchConfetti();
  } else if (winner === 'p2') {
    goEmoji.textContent = gameMode === 'pvp' ? '🏆' : '😢';
    goTitle.textContent = `${p2} venceu!`;
    goTitle.className = gameMode === 'pvp' ? 'win' : 'lose';
    goDesc.textContent = gameMode === 'pvp'
      ? `Parabéns ${p2}! Venceu ${roundStats.losses} de ${MAX_ROUNDS} rodadas!`
      : `Que pena! A CPU venceu ${roundStats.losses} de ${MAX_ROUNDS} rodadas.`;
    if (gameMode === 'pvp') launchConfetti();
  } else {
    goEmoji.textContent = '🤝';
    goTitle.textContent = 'Empate!';
    goTitle.className = 'draw';
    goDesc.textContent = `Jogo empatado! Ambos venceram ${roundStats.wins} rodadas.`;
  }

  goStats.innerHTML = `
    <div class="final-stat"><div class="val" style="color:#22c55e">${roundStats.wins}</div><div class="lbl">${p1}</div></div>
    <div class="final-stat"><div class="val" style="color:#ef4444">${roundStats.losses}</div><div class="lbl">${p2}</div></div>
    <div class="final-stat"><div class="val" style="color:#f59e0b">${roundStats.draws}</div><div class="lbl">Empates</div></div>
  `;
}

// ===== CONFETTI =====
function launchConfetti() {
  const canvas = confettiCanvas;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const colors = ['#ff6b35','#ffd700','#22c55e','#3b82f6','#a855f7','#ec4899','#ef4444'];

  for (let i = 0; i < 150; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: Math.random() * 8 + 4,
      h: Math.random() * 6 + 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 3 + 2,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 10,
      opacity: 1,
    });
  }

  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05;
      p.rotation += p.rotSpeed;
      if (frame > 120) p.opacity -= 0.015;
      if (p.opacity <= 0) return;
      alive = true;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation * Math.PI / 180);
      ctx.globalAlpha = Math.max(0, p.opacity);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (alive && frame < 300) requestAnimationFrame(animate);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  animate();
}

// ===== EVENT LISTENERS =====
btnStart.addEventListener('click', startGame);
btnRestart.addEventListener('click', () => {
  gameOver.style.display = 'none';
  gameScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  setupSection.classList.add('hidden');
  modeSection.classList.remove('hidden');
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
  // Clear confetti
  const ctx = confettiCanvas.getContext('2d');
  ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
});
btnConfirm.addEventListener('click', confirmChoice);
