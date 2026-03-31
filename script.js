// Game configuration and state variables
const GOAL_CANS = 25;        // Total items needed to collect
let currentCans = 0;         // Current number of items collected
let gameActive = false;      // Tracks if game is currently running
let spawnInterval;          // Holds the interval for spawning items
let scoreUpdateTimeout;     // Clears score update text after a short delay
const titleScreen = document.getElementById('title-screen');
const gameScreen = document.getElementById('game-screen');
const endScreen = document.getElementById('end-screen');
const homeButton = document.getElementById('home-button');
const endHomeButton = document.getElementById('end-home-button');
const gameResetButton = document.getElementById('game-reset-button');
const endResetButton = document.getElementById('end-reset-button');
const currentCansElement = document.getElementById('current-cans');
const currentStreakElement = document.getElementById('current-streak');
const timerElement = document.getElementById('timer');
const streakRewardText = document.getElementById('streak-reward-text');
const scoreUpdateText = document.getElementById('score-update-text');
const gameGrid = document.querySelector('.game-grid');
const finalScoreElement = document.getElementById('final-score');
const finalLongestStreakElement = document.getElementById('final-longest-streak');
const litersDeliveredElement = document.getElementById('liters-delivered');
const RAINBOW_COLORS = ['#FFC907', '#003366', '#77A8BB', '#1A1A1A', '#FED8C1', '#BF6C46', '#4C8038'];
const STREAK_REWARD_MESSAGES = {
  5: 'Speedy Deliveries!',
  10: 'Hydration Hero! 💧',
  15: 'Community caretaker! 🫗',
  20: 'Unstopable Flow 🌊'
};
const TOXIC_EDUCATION_MESSAGES = [
  'Unsafe water can spread disease.',
  'Protected sources reduce waterborne risk.'
];
let timerInterval;
let timeLeft = 30;
let currentStreak = 0;
let longestStreak = 0;
let currentCanClicked = true;
let currentCanWasToxic = false;
let audioContext;
const TOXIC_CAN_INTERVAL = 7;
const SCORE_MESSAGE_DURATION_MS = 850;
const HARD_MODE_BLANK_GAP_MS = 180;
const POINTS_PER_CLEAN_CAN = 10;
const LITERS_PER_JERRY_CAN = 20;
const GAME_MODES = {
  easy: {
    spawnIntervalMs: 1200,
    scoreMessageDurationMs: SCORE_MESSAGE_DURATION_MS
  },
  normal: {
    spawnIntervalMs: 1000,
    scoreMessageDurationMs: SCORE_MESSAGE_DURATION_MS
  },
  hard: {
    spawnIntervalMs: 820,
    scoreMessageDurationMs: 420
  }
};
let cansSpawnedInCycle = 0;
let toxicCanSlot = Math.floor(Math.random() * TOXIC_CAN_INTERVAL);
let selectedMode = 'normal';
let activeSpawnIntervalMs = GAME_MODES.normal.spawnIntervalMs;
let activeScoreMessageDurationMs = GAME_MODES.normal.scoreMessageDurationMs;

function setMode(mode) {
  const modeConfig = GAME_MODES[mode] || GAME_MODES.normal;
  selectedMode = GAME_MODES[mode] ? mode : 'normal';
  activeSpawnIntervalMs = modeConfig.spawnIntervalMs;
  if (selectedMode === 'hard') {
    activeScoreMessageDurationMs = Math.max(250, activeSpawnIntervalMs - HARD_MODE_BLANK_GAP_MS);
  } else {
    activeScoreMessageDurationMs = modeConfig.scoreMessageDurationMs;
  }
}

function playWaterDropletSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!audioContext) {
      audioContext = new AudioCtx();
    }
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const now = audioContext.currentTime;

    const oscillator = audioContext.createOscillator();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(520, now);
    oscillator.frequency.exponentialRampToValueAtTime(300, now + 0.09);

    const gainNode = audioContext.createGain();
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(0.055, now + 0.015);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    const lowpass = audioContext.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(1000, now);
    lowpass.Q.setValueAtTime(0.7, now);

    oscillator.connect(lowpass);
    lowpass.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.11);
  } catch (error) {
    // Ignore audio issues so gameplay remains uninterrupted.
  }
}

function playToxicBuzzSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!audioContext) {
      audioContext = new AudioCtx();
    }
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const now = audioContext.currentTime;
    const duration = 0.14;

    const oscillatorA = audioContext.createOscillator();
    oscillatorA.type = 'sawtooth';
    oscillatorA.frequency.setValueAtTime(170, now);
    oscillatorA.frequency.linearRampToValueAtTime(150, now + duration);

    const oscillatorB = audioContext.createOscillator();
    oscillatorB.type = 'square';
    oscillatorB.frequency.setValueAtTime(168, now);
    oscillatorB.frequency.linearRampToValueAtTime(148, now + duration);

    const buzzGain = audioContext.createGain();
    buzzGain.gain.setValueAtTime(0.0001, now);
    buzzGain.gain.linearRampToValueAtTime(0.05, now + 0.012);
    buzzGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const lfo = audioContext.createOscillator();
    lfo.type = 'square';
    lfo.frequency.setValueAtTime(42, now);

    const lfoDepth = audioContext.createGain();
    lfoDepth.gain.setValueAtTime(0.018, now);

    const bandpass = audioContext.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(260, now);
    bandpass.Q.setValueAtTime(2.2, now);

    oscillatorA.connect(bandpass);
    oscillatorB.connect(bandpass);
    bandpass.connect(buzzGain);
    buzzGain.connect(audioContext.destination);

    lfo.connect(lfoDepth);
    lfoDepth.connect(buzzGain.gain);

    oscillatorA.start(now);
    oscillatorB.start(now);
    lfo.start(now);

    oscillatorA.stop(now + duration);
    oscillatorB.stop(now + duration);
    lfo.stop(now + duration);
  } catch (error) {
    // Ignore audio issues so gameplay remains uninterrupted.
  }
}

function buildRainbowMessage(message) {
  return [...message].map((character) => {
    if (character === ' ') return '<span class="rainbow-letter">&nbsp;</span>';
    const color = RAINBOW_COLORS[Math.floor(Math.random() * RAINBOW_COLORS.length)];
    return `<span class="rainbow-letter" style="color: ${color};">${character}</span>`;
  }).join('');
}

function convertScoreToLiters(score) {
  return (score / POINTS_PER_CLEAN_CAN) * LITERS_PER_JERRY_CAN;
}

// Creates the 3x3 game grid where items will appear
function createGrid() {
  const grid = document.querySelector('.game-grid');
  grid.innerHTML = ''; // Clear any existing grid cells
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement('div');
    cell.className = 'grid-cell'; // Each cell represents a grid square
    grid.appendChild(cell);
  }
}

// Ensure the grid is created when the page loads
createGrid();

// Spawns a new item in a random grid cell
function spawnWaterCan() {
  if (!gameActive) return; // Stop if the game is not active
  const cells = document.querySelectorAll('.grid-cell');

  // Reset streak only when a missed can was clean water.
  if (!currentCanClicked && !currentCanWasToxic) {
    currentStreak = 0;
    currentStreakElement.textContent = currentStreak;
  }
  currentCanClicked = false;
  
  // Clear all cells before spawning a new water can
  cells.forEach(cell => (cell.innerHTML = ''));

  // Select a random cell from the grid to place the water can
  const randomCell = cells[Math.floor(Math.random() * cells.length)];

  // Use a template literal to create the wrapper and water-can element
  const isToxicCan = cansSpawnedInCycle === toxicCanSlot;
  currentCanWasToxic = isToxicCan;
  cansSpawnedInCycle += 1;
  if (cansSpawnedInCycle === TOXIC_CAN_INTERVAL) {
    cansSpawnedInCycle = 0;
    toxicCanSlot = Math.floor(Math.random() * TOXIC_CAN_INTERVAL);
  }
  const canClassName = isToxicCan ? 'water-can water-can-red' : 'water-can';

  randomCell.innerHTML = `
    <div class="water-can-wrapper">
      <div class="${canClassName}"></div>
    </div>
  `;
}

function collectWaterCan(event) {
  if (!gameActive) return; // Ignore clicks if the game is not active
  const waterCan = event.target.closest('.water-can');
  if (!waterCan) return;
  if (waterCan.classList.contains('is-popping')) return;
  currentCanClicked = true;

  const isToxicCan = waterCan.classList.contains('water-can-red');

  if (isToxicCan) {
    playToxicBuzzSound();
    currentCans -= 5;
    currentStreak = 0;
    currentCansElement.textContent = currentCans;
    currentStreakElement.textContent = currentStreak;
    streakRewardText.innerHTML = '';
    const randomToxicMessage = TOXIC_EDUCATION_MESSAGES[Math.floor(Math.random() * TOXIC_EDUCATION_MESSAGES.length)];
    scoreUpdateText.innerHTML = `-5 Toxic!<br>${randomToxicMessage}`;
    scoreUpdateText.classList.add('toxic-penalty');
    clearTimeout(scoreUpdateTimeout);
    scoreUpdateTimeout = setTimeout(() => {
      streakRewardText.innerHTML = '';
      scoreUpdateText.textContent = '';
      scoreUpdateText.classList.remove('toxic-penalty');
    }, activeScoreMessageDurationMs);

    waterCan.classList.add('is-popping');
    setTimeout(() => {
      const cell = waterCan.closest('.grid-cell');
      if (cell) cell.innerHTML = '';
    }, 180);
    return;
  }

  playWaterDropletSound();
  currentCans += POINTS_PER_CLEAN_CAN;
  currentStreak += 1;
  longestStreak = Math.max(longestStreak, currentStreak);
  currentCansElement.textContent = currentCans;
  currentStreakElement.textContent = currentStreak;
  const rewardMessage = STREAK_REWARD_MESSAGES[currentStreak];
  streakRewardText.innerHTML = rewardMessage ? buildRainbowMessage(rewardMessage) : '';
  scoreUpdateText.textContent = '+10 Clean Water!';
  scoreUpdateText.classList.remove('toxic-penalty');
  clearTimeout(scoreUpdateTimeout);
  scoreUpdateTimeout = setTimeout(() => {
    streakRewardText.innerHTML = '';
    scoreUpdateText.textContent = '';
    scoreUpdateText.classList.remove('toxic-penalty');
  }, activeScoreMessageDurationMs);

  waterCan.classList.add('is-popping');
  setTimeout(() => {
    const cell = waterCan.closest('.grid-cell');
    if (cell) cell.innerHTML = '';
  }, 180);
}

// Initializes and starts a new game
function startGame(mode = selectedMode) {
  if (gameActive) return; // Prevent starting a new game if one is already active
  setMode(mode);
  gameActive = true;
  clearTimeout(scoreUpdateTimeout);
  currentCans = 0;
  currentStreak = 0;
  longestStreak = 0;
  currentCanClicked = true;
  currentCanWasToxic = false;
  cansSpawnedInCycle = 0;
  toxicCanSlot = Math.floor(Math.random() * TOXIC_CAN_INTERVAL);
  timeLeft = 30;
  currentCansElement.textContent = currentCans;
  currentStreakElement.textContent = currentStreak;
  timerElement.textContent = timeLeft;
  streakRewardText.innerHTML = '';
  scoreUpdateText.textContent = '';
  createGrid(); // Set up the game grid
  spawnInterval = setInterval(spawnWaterCan, activeSpawnIntervalMs);
  timerInterval = setInterval(() => {
    if (!gameActive) return;
    timeLeft -= 1;
    timerElement.textContent = Math.max(timeLeft, 0);

    if (timeLeft <= 0) {
      showEndScreen();
    }
  }, 1000);
}

function endGame() {
  gameActive = false; // Mark the game as inactive
  clearInterval(spawnInterval); // Stop spawning water cans
  clearInterval(timerInterval);
}

function showEndScreen() {
  endGame();
  clearTimeout(scoreUpdateTimeout);
  const deliveredLiters = convertScoreToLiters(currentCans);
  finalScoreElement.textContent = `SCORE: ${currentCans}`;
  finalLongestStreakElement.textContent = `LONGEST STREAK: ${longestStreak}`;
  litersDeliveredElement.innerHTML = `A jerry can hold 20 liters of water.<br>You collected ${deliveredLiters} liters of water.`;
  titleScreen.hidden = true;
  gameScreen.hidden = true;
  endScreen.hidden = false;
  document.body.classList.remove('title-active');
  document.body.classList.remove('game-active');
  document.body.classList.add('end-active');
  document.querySelector('.game-grid').innerHTML = '';
  streakRewardText.innerHTML = '';
  scoreUpdateText.textContent = '';
}

function showGameScreen() {
  titleScreen.hidden = true;
  endScreen.hidden = true;
  gameScreen.hidden = false;
  document.body.classList.remove('end-active');
  document.body.classList.remove('title-active');
  document.body.classList.add('game-active');
}

function showTitleScreen() {
  endGame();
  clearTimeout(scoreUpdateTimeout);
  titleScreen.hidden = false;
  gameScreen.hidden = true;
  endScreen.hidden = true;
  document.body.classList.remove('end-active');
  document.body.classList.remove('game-active');
  document.body.classList.add('title-active');
  document.querySelector('.game-grid').innerHTML = '';
  currentStreakElement.textContent = '0';
  timerElement.textContent = '30';
  streakRewardText.innerHTML = '';
  scoreUpdateText.textContent = '';
}

function resetAndStartNewGame() {
  endGame();
  clearTimeout(scoreUpdateTimeout);
  showGameScreen();
  startGame(selectedMode);
}

document.getElementById('start-easy').addEventListener('click', () => {
  showGameScreen();
  startGame('easy');
});

document.getElementById('start-normal').addEventListener('click', () => {
  showGameScreen();
  startGame('normal');
});

document.getElementById('start-hard').addEventListener('click', () => {
  showGameScreen();
  startGame('hard');
});

homeButton.addEventListener('click', showTitleScreen);
endHomeButton.addEventListener('click', showTitleScreen);
gameResetButton.addEventListener('click', resetAndStartNewGame);
endResetButton.addEventListener('click', resetAndStartNewGame);
gameGrid.addEventListener('click', collectWaterCan);
