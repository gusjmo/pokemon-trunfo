'use strict';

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
  normal: 'Normal', fire: 'Fogo', water: 'Água', electric: 'Elétrico',
  grass: 'Grama', ice: 'Gelo', fighting: 'Lutador', poison: 'Venenoso',
  ground: 'Terra', flying: 'Voador', psychic: 'Psíquico', bug: 'Inseto',
  rock: 'Pedra', ghost: 'Fantasma', dragon: 'Dragão', dark: 'Sombrio',
  steel: 'Metal', fairy: 'Fada',
};

const POKEMON_POOL = [
  3, 6, 9, 25, 59, 65, 94, 143, 149, 150,
  157, 160, 181, 212, 248, 257, 282, 306, 373, 376,
  392, 445, 448, 466, 468, 571, 609, 612, 635, 637,
  658, 681, 778, 815, 823, 849, 861, 887, 892, 937,
];

const DIFF_LABELS = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };
const TIMER_DURATION = 10;
const MAX_ROUNDS = 10;

// ===== STATE =====
const state = {
  pokemonPool: [],
  currentPlayerCard: null,
  currentCpuCard: null,
  roundActive: false,
  isProcessing: false,
  selectedAttr: null,
  cpuChosenAttr: null,
  difficulty: 'medium',
  gameMode: 'cpu',
  player1Name: 'Player 1',
  player2Name: 'CPU',
  timerInterval: null,
  timeLeft: TIMER_DURATION,
  currentRound: 0,
  roundStats: { wins: 0, losses: 0, draws: 0 },
  activeChooser: 1,
  roundHistory: [],
};

// ===== DOM REFS =====
const $ = (id) => document.getElementById(id);
const dom = {
  startScreen: $('startScreen'),
  gameScreen: $('gameScreen'),
  gameOver: $('gameOver'),
  loading: $('loading'),
  btnStart: $('btnStart'),
  btnRestart: $('btnRestart'),
  btnBack: $('btnBack'),
  modeSection: $('modeSection'),
  setupSection: $('setupSection'),
  diffSection: $('diffSection'),
  p2NameField: $('p2NameField'),
  playerScoreEl: $('playerScore'),
  cpuScoreEl: $('cpuScore'),
  roundCounterEl: $('roundCounter'),
  playerCardBack: $('playerCardBack'),
  playerCardFront: $('playerCardFront'),
  cpuCardBack: $('cpuCardBack'),
  cpuCardFront: $('cpuCardFront'),
  playerImg: $('playerImg'),
  playerName: $('playerName'),
  playerId: $('playerId'),
  playerTypes: $('playerTypes'),
  playerStatsEl: $('playerStats'),
  cpuImg: $('cpuImg'),
  cpuName: $('cpuName'),
  cpuId: $('cpuId'),
  cpuTypes: $('cpuTypes'),
  cpuStatsEl: $('cpuStats'),
  attrButtons: $('attrButtons'),
  selectorArea: $('selectorArea'),
  selectorLabel: $('selectorLabel'),
  resultArea: $('resultArea'),
  btnConfirm: $('btnConfirm'),
  timerContainer: $('timerContainer'),
  timerBar: $('timerBar'),
  timerText: $('timerText'),
  diffTag: $('diffTag'),
  turnIndicator: $('turnIndicator'),
  turnNameEl: $('turnName'),
  p1Label: $('p1Label'),
  p2Label: $('p2Label'),
  p2Badge: $('p2Badge'),
  playerCardLabel: $('playerCardLabel'),
  cpuCardLabel: $('cpuCardLabel'),
  goEmoji: $('goEmoji'),
  goTitle: $('goTitle'),
  goDesc: $('goDesc'),
  goStats: $('goStats'),
  goRank: $('goRank'),
  goRankLabel: $('goRankLabel'),
  roundHistoryEl: $('roundHistory'),
  confettiCanvas: $('confettiCanvas'),
};

// ===== SAFE DOM & UTILS =====
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ===== MODE & DIFFICULTY =====
function initSetupControls() {
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.gameMode = btn.dataset.mode;
      dom.modeSection.classList.add('hidden');
      dom.setupSection.classList.remove('hidden');
      dom.p2NameField.classList.toggle('hidden', state.gameMode !== 'pvp');
      dom.diffSection.classList.toggle('hidden', state.gameMode === 'pvp');
    });
  });

  dom.btnBack.addEventListener('click', () => {
    dom.setupSection.classList.add('hidden');
    dom.modeSection.classList.remove('hidden');
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('selected'));
  });

  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.difficulty = btn.dataset.diff;
    });
  });
}

// ===== CPU AI =====
function cpuChooseAttribute(cpuCard, playerCard) {
  if (state.difficulty === 'easy') {
    return STATS[Math.floor(Math.random() * STATS.length)].key;
  }

  let best = STATS[0].key;
  let bestScore = -Infinity;
  STATS.forEach((s) => {
    const score = state.difficulty === 'hard'
      ? cpuCard.stats[s.key] - playerCard.stats[s.key]
      : cpuCard.stats[s.key];
    if (score > bestScore) {
      bestScore = score;
      best = s.key;
    }
  });
  return best;
}

// ===== POKEMON API & AUDIO =====
async function fetchPokemon(id) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ao buscar Pokémon ${id}`);
  const data = await res.json();
  const stats = {};
  data.stats.forEach((s) => { stats[s.stat.name] = s.base_stat; });

  return {
    id: data.id,
    name: data.name,
    image: data.sprites.other['official-artwork'].front_default || data.sprites.front_default,
    types: data.types.map((t) => t.type.name),
    stats,
    cry: (data.cries && data.cries.latest) || null,
  };
}

function playCry(pokemon) {
  if (!pokemon?.cry) return;
  try {
    const audio = new Audio(pokemon.cry);
    audio.volume = 0.4;
    audio.play().catch(() => {});
  } catch {
    // Ignore audio playback errors
  }
}

// ===== GAME START =====
async function startGame() {
  state.player1Name = $('p1Name').value.trim() || 'Player 1';
  state.player2Name = state.gameMode === 'pvp' ? ($('p2Name').value.trim() || 'Player 2') : 'CPU';

  dom.btnStart.disabled = true;
  dom.loading.classList.add('active');

  const ids = shuffle([...POKEMON_POOL]).slice(0, 20);
  try {
    state.pokemonPool = await Promise.all(ids.map(fetchPokemon));
    Object.assign(state, {
      roundActive: false,
      isProcessing: false,
      selectedAttr: null,
      cpuChosenAttr: null,
      currentRound: 0,
      activeChooser: 1,
      roundStats: { wins: 0, losses: 0, draws: 0 },
      roundHistory: [],
    });

    dom.startScreen.classList.add('hidden');
    dom.gameOver.classList.add('hidden');
    dom.gameScreen.classList.remove('hidden');

    dom.p1Label.textContent = state.player1Name;
    dom.p2Label.textContent = state.player2Name;
    dom.playerCardLabel.textContent = state.player1Name;
    dom.cpuCardLabel.textContent = state.player2Name;
    dom.p2Badge.textContent = state.gameMode === 'pvp' ? 'P2' : 'C';

    const isCpu = state.gameMode === 'cpu';
    dom.diffTag.textContent = isCpu ? DIFF_LABELS[state.difficulty] : 'PvP';
    dom.diffTag.className = `diff-tag ${isCpu ? state.difficulty : 'pvp'}`;

    updateScore();
    startRound();
  } catch (err) {
    dom.loading.querySelector('span').textContent = 'Erro ao carregar. Tente novamente.';
    console.error(err);
  } finally {
    dom.btnStart.disabled = false;
    dom.loading.classList.remove('active');
  }
}

// ===== SCORE & HISTORY =====
function updateScore() {
  dom.playerScoreEl.textContent = state.roundStats.wins;
  dom.cpuScoreEl.textContent = state.roundStats.losses;
  dom.roundCounterEl.textContent = `Rodada ${state.currentRound}/${MAX_ROUNDS}`;
  renderRoundHistory();
}

function renderRoundHistory() {
  const icons = { win: 'V', lose: 'D', draw: 'E' };
  const dots = [];
  for (let i = 0; i < MAX_ROUNDS; i++) {
    if (i < state.roundHistory.length) {
      const r = state.roundHistory[i];
      dots.push(el('div', `round-dot ${r}`, icons[r]));
    } else if (i === state.roundHistory.length && state.currentRound > 0 && state.roundHistory.length < state.currentRound) {
      dots.push(el('div', 'round-dot empty current', '?'));
    } else {
      dots.push(el('div', 'round-dot empty'));
    }
  }
  dom.roundHistoryEl.replaceChildren(...dots);
}

// ===== CARD RENDERING =====
function showCardSide(which, showFront) {
  const back = which === 'player' ? dom.playerCardBack : dom.cpuCardBack;
  const front = which === 'player' ? dom.playerCardFront : dom.cpuCardFront;
  back.classList.toggle('hidden', showFront);
  front.classList.toggle('hidden', !showFront);
}

function renderCard(card, side, hideStats) {
  const isPlayer = side === 'player';
  const img = isPlayer ? dom.playerImg : dom.cpuImg;
  const nameEl = isPlayer ? dom.playerName : dom.cpuName;
  const idEl = isPlayer ? dom.playerId : dom.cpuId;
  const typesEl = isPlayer ? dom.playerTypes : dom.cpuTypes;
  const statsEl = isPlayer ? dom.playerStatsEl : dom.cpuStatsEl;
  const cardEl = $(isPlayer ? 'playerCard' : 'cpuCard');

  cardEl.classList.remove('winner', 'loser', 'draw');
  cardEl.setAttribute('data-type', card.types[0]);

  img.src = card.image;
  img.alt = card.name;
  nameEl.textContent = card.name;
  idEl.textContent = `#${String(card.id).padStart(3, '0')}`;

  const typeBadges = card.types.map((t) => el('span', `type-badge type-${t}`, TYPE_NAMES[t] || t));
  typesEl.replaceChildren(...typeBadges);

  const statRows = STATS.map((s) => {
    const val = card.stats[s.key] || 0;
    const pct = Math.min((val / 255) * 100, 100);
    const row = el('div', `stat-row${hideStats ? ' stat-hidden' : ''}`);
    row.dataset.stat = s.key;

    const barBg = el('div', 'stat-bar-bg');
    const barFill = el('div', `stat-bar ${s.bar}`);
    barFill.style.width = `${hideStats ? 0 : pct}%`;
    barBg.appendChild(barFill);

    row.append(
      el('span', 'stat-label', s.label),
      barBg,
      el('span', 'stat-value', hideStats ? '???' : val)
    );
    return row;
  });
  statsEl.replaceChildren(...statRows);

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
  const card = side === 'player' ? state.currentPlayerCard : state.currentCpuCard;
  cardEl.classList.add('revealing');
  renderCard(card, side, false);
}

// ===== TIMER =====
function startTimer() {
  state.timeLeft = TIMER_DURATION;
  updateTimerDisplay();
  dom.timerContainer.classList.remove('hidden');
  dom.timerBar.classList.remove('urgent');

  clearInterval(state.timerInterval);
  state.timerInterval = setInterval(() => {
    state.timeLeft--;
    updateTimerDisplay();
    if (state.timeLeft <= 3) dom.timerBar.classList.add('urgent');
    if (state.timeLeft <= 0) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
      forceRandomChoice();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(state.timerInterval);
  state.timerInterval = null;
  dom.timerContainer.classList.add('hidden');
}

function updateTimerDisplay() {
  dom.timerBar.style.width = `${(state.timeLeft / TIMER_DURATION) * 100}%`;
  const valSpan = el('span', `time-val${state.timeLeft <= 3 ? ' urgent' : ''}`, `${state.timeLeft}s`);
  dom.timerText.replaceChildren(valSpan, document.createTextNode(' restantes'));
}

function forceRandomChoice() {
  if (!state.roundActive || state.isProcessing) return;
  state.selectedAttr = STATS[Math.floor(Math.random() * STATS.length)].key;
  if (state.gameMode === 'cpu') {
    state.cpuChosenAttr = STATS[Math.floor(Math.random() * STATS.length)].key;
  }
  document.querySelectorAll('.attr-btn').forEach((b) => {
    b.classList.toggle('selected', b.dataset.stat === state.selectedAttr);
  });
  resolveRound(true);
}

// ===== ATTRIBUTE SELECTION =====
function buildAttrButtons() {
  const buttons = STATS.map((s) => {
    const btn = el('button', 'attr-btn', s.label);
    btn.type = 'button';
    btn.dataset.stat = s.key;
    btn.addEventListener('click', () => selectAttribute(s.key));
    return btn;
  });
  dom.attrButtons.replaceChildren(...buttons);
}

function selectAttribute(key) {
  if (state.isProcessing || !state.roundActive) return;
  state.selectedAttr = key;
  document.querySelectorAll('.attr-btn').forEach((b) => {
    b.classList.toggle('selected', b.dataset.stat === key);
  });
  dom.btnConfirm.classList.add('visible');
}

function confirmChoice() {
  if (!state.selectedAttr || state.isProcessing || !state.roundActive) return;
  stopTimer();
  resolveRound(false);
}

// ===== ROUND MANAGEMENT =====
function startRound() {
  if (state.currentRound >= MAX_ROUNDS) return endGame();
  state.currentRound++;

  const shuffled = shuffle([...state.pokemonPool]);
  state.currentPlayerCard = shuffled[0];
  state.currentCpuCard = shuffled[1];

  if (state.gameMode === 'cpu') {
    state.cpuChosenAttr = cpuChooseAttribute(state.currentCpuCard, state.currentPlayerCard);
  }

  renderCardBack('player');
  renderCardBack('cpu');
  dom.resultArea.replaceChildren();
  dom.resultArea.className = 'result-area';
  state.roundActive = true;
  state.selectedAttr = null;
  state.isProcessing = false;
  dom.btnConfirm.classList.remove('visible');

  if (state.gameMode === 'pvp') {
    const chooserName = state.activeChooser === 1 ? state.player1Name : state.player2Name;
    dom.turnIndicator.classList.remove('hidden');
    dom.turnNameEl.textContent = chooserName;
    dom.selectorLabel.textContent = `${chooserName}, escolha um atributo:`;
  } else {
    dom.turnIndicator.classList.add('hidden');
    dom.selectorLabel.textContent = 'Escolha um atributo para comparar:';
  }

  updateScore();

  setTimeout(() => {
    renderCard(state.currentPlayerCard, 'player', state.gameMode !== 'cpu');
    renderCard(state.currentCpuCard, 'cpu', true);
    buildAttrButtons();
    dom.selectorArea.classList.remove('hidden');
    startTimer();
  }, 400);
}

function renderRoundOutcome(result, { playerVal, cpuVal, statLabel, wasForced }) {
  const pCard = $('playerCard');
  const cCard = $('cpuCard');
  const isLast = state.currentRound >= MAX_ROUNDS;
  const nextLabel = isLast ? 'Ver resultado final' : 'Próxima rodada';

  let headingText;
  let summaryText;

  if (result === 'win') {
    state.roundStats.wins++;
    state.roundHistory.push('win');
    pCard.classList.add('winner');
    cCard.classList.add('loser');
    playCry(state.currentPlayerCard);
    dom.resultArea.className = 'result-area result-win';
    headingText = `🎉 ${state.player1Name} venceu a rodada!`;
    summaryText = `${state.currentPlayerCard.name} (${playerVal}) > ${state.currentCpuCard.name} (${cpuVal}) em ${statLabel}`;
    state.activeChooser = 1;
  } else if (result === 'lose') {
    state.roundStats.losses++;
    state.roundHistory.push('lose');
    cCard.classList.add('winner');
    pCard.classList.add('loser');
    playCry(state.currentCpuCard);
    dom.resultArea.className = 'result-area result-lose';
    headingText = `😵 ${state.player2Name} venceu a rodada!`;
    summaryText = `${state.currentCpuCard.name} (${cpuVal}) > ${state.currentPlayerCard.name} (${playerVal}) em ${statLabel}`;
    state.activeChooser = 2;
  } else {
    state.roundStats.draws++;
    state.roundHistory.push('draw');
    pCard.classList.add('draw');
    cCard.classList.add('draw');
    dom.resultArea.className = 'result-area result-draw';
    headingText = '⚖️ Empate!';
    summaryText = `${state.currentPlayerCard.name} e ${state.currentCpuCard.name} têm ${statLabel} igual (${playerVal})`;
    state.activeChooser = state.activeChooser === 1 ? 2 : 1;
  }

  const subEl = el('div', 'sub', summaryText);
  if (wasForced) {
    subEl.append(document.createElement('br'), document.createTextNode('⏰ Tempo esgotado! Escolha aleatória.'));
  }

  const nextBtn = el('button', 'btn-next', nextLabel);
  nextBtn.type = 'button';
  nextBtn.addEventListener('click', nextRound);

  dom.resultArea.replaceChildren(el('h3', null, headingText), subEl, nextBtn);
  updateScore();
}

function resolveRound(wasForced) {
  state.isProcessing = true;
  state.roundActive = false;
  dom.selectorArea.classList.add('hidden');
  dom.turnIndicator.classList.add('hidden');
  document.querySelectorAll('.attr-btn').forEach((b) => { b.disabled = true; });

  revealCard('player');
  revealCard('cpu');

  const compareAttr = state.selectedAttr;
  const playerVal = state.currentPlayerCard.stats[compareAttr] || 0;
  const cpuVal = state.currentCpuCard.stats[compareAttr] || 0;

  document.querySelectorAll('#playerStats .stat-row').forEach((r) => {
    if (r.dataset.stat === compareAttr) r.classList.add('attacking');
  });
  document.querySelectorAll('#cpuStats .stat-row').forEach((r) => {
    if (r.dataset.stat === compareAttr) r.classList.add('cpu-chosen');
  });

  const statLabel = STATS.find((s) => s.key === compareAttr).label;
  const result = playerVal > cpuVal ? 'win' : cpuVal > playerVal ? 'lose' : 'draw';

  setTimeout(() => {
    renderRoundOutcome(result, { playerVal, cpuVal, statLabel, wasForced });
  }, 700);
}

function nextRound() {
  if (state.currentRound >= MAX_ROUNDS) return endGame();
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

function createFinalStatCard(value, label, color) {
  const wrap = el('div', 'final-stat');
  const valEl = el('div', 'val', value);
  valEl.style.color = color;
  wrap.append(valEl, el('div', 'lbl', label));
  return wrap;
}

function endGame() {
  stopTimer();
  dom.gameScreen.classList.add('hidden');
  dom.gameOver.classList.remove('hidden');
  dom.gameOver.style.display = 'block';

  const { wins, losses, draws } = state.roundStats;
  const winner = wins > losses ? 'p1' : losses > wins ? 'p2' : 'tie';
  const winnerWins = winner === 'p1' ? wins : losses;
  const rank = winner === 'tie' ? { letter: 'B', label: 'Jogo equilibrado!', cls: 'rank-b' } : getRank(winnerWins, MAX_ROUNDS);

  dom.goRank.textContent = rank.letter;
  dom.goRank.className = `rank-badge ${rank.cls}`;
  dom.goRankLabel.textContent = rank.label;

  if (winner === 'p1') {
    dom.goEmoji.textContent = '🏆';
    dom.goTitle.textContent = `${state.player1Name} venceu!`;
    dom.goTitle.className = 'win';
    dom.goDesc.textContent = `Parabéns ${state.player1Name}! Venceu ${wins} de ${MAX_ROUNDS} rodadas!`;
    launchConfetti();
  } else if (winner === 'p2') {
    dom.goEmoji.textContent = state.gameMode === 'pvp' ? '🏆' : '😢';
    dom.goTitle.textContent = `${state.player2Name} venceu!`;
    dom.goTitle.className = state.gameMode === 'pvp' ? 'win' : 'lose';
    dom.goDesc.textContent = state.gameMode === 'pvp'
      ? `Parabéns ${state.player2Name}! Venceu ${losses} de ${MAX_ROUNDS} rodadas!`
      : `Que pena! A CPU venceu ${losses} de ${MAX_ROUNDS} rodadas.`;
    if (state.gameMode === 'pvp') launchConfetti();
  } else {
    dom.goEmoji.textContent = '🤝';
    dom.goTitle.textContent = 'Empate!';
    dom.goTitle.className = 'draw';
    dom.goDesc.textContent = `Jogo empatado! Ambos venceram ${wins} rodadas.`;
  }

  dom.goStats.replaceChildren(
    createFinalStatCard(wins, state.player1Name, '#22c55e'),
    createFinalStatCard(losses, state.player2Name, '#ef4444'),
    createFinalStatCard(draws, 'Empates', '#f59e0b')
  );
}

// ===== CONFETTI =====
function launchConfetti() {
  const canvas = dom.confettiCanvas;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#ff6b35', '#ffd700', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ef4444'];
  const particles = Array.from({ length: 150 }, () => ({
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
  }));

  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05;
      p.rotation += p.rotSpeed;
      if (frame > 120) p.opacity -= 0.015;
      if (p.opacity <= 0) return;
      alive = true;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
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
initSetupControls();
dom.btnStart.addEventListener('click', startGame);
dom.btnRestart.addEventListener('click', () => {
  dom.gameOver.style.display = 'none';
  dom.gameScreen.classList.add('hidden');
  dom.startScreen.classList.remove('hidden');
  dom.setupSection.classList.add('hidden');
  dom.modeSection.classList.remove('hidden');
  document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('selected'));
  const ctx = dom.confettiCanvas.getContext('2d');
  ctx.clearRect(0, 0, dom.confettiCanvas.width, dom.confettiCanvas.height);
});
dom.btnConfirm.addEventListener('click', confirmChoice);
