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
const currentCansElement = document.getElementById('current-cans');
const currentStreakElement = document.getElementById('current-streak');
const timerElement = document.getElementById('timer');
const streakRewardText = document.getElementById('streak-reward-text');
const scoreUpdateText = document.getElementById('score-update-text');
const gameGrid = document.querySelector('.game-grid');
const finalScoreElement = document.getElementById('final-score');
const finalLongestStreakElement = document.getElementById('final-longest-streak');
const litersDeliveredElement = document.getElementById('liters-delivered');
const RAINBOW_COLORS = ['#F5402C', '#FF902A', '#2E9DF7', '#4FCB53', '#7A41FF'];
const STREAK_REWARD_MESSAGES = {
  5: 'Speedy Deliveries!',
  10: 'Hydration Hero! 💧',
  15: 'Community caretaker! 🫗',
  20: 'Unstopable Flow 🌊'
};
let timerInterval;
let timeLeft = 30;
let currentStreak = 0;
let longestStreak = 0;
let currentCanClicked = true;
let audioContext;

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

function buildRainbowMessage(message) {
  return [...message].map((character) => {
    if (character === ' ') return '<span class="rainbow-letter">&nbsp;</span>';
    const color = RAINBOW_COLORS[Math.floor(Math.random() * RAINBOW_COLORS.length)];
    return `<span class="rainbow-letter" style="color: ${color};">${character}</span>`;
  }).join('');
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

  // Reset streak only when the previously shown can was not clicked.
  if (!currentCanClicked) {
    currentStreak = 0;
    currentStreakElement.textContent = currentStreak;
  }
  currentCanClicked = false;
  
  // Clear all cells before spawning a new water can
  cells.forEach(cell => (cell.innerHTML = ''));

  // Select a random cell from the grid to place the water can
  const randomCell = cells[Math.floor(Math.random() * cells.length)];

  // Use a template literal to create the wrapper and water-can element
  randomCell.innerHTML = `
    <div class="water-can-wrapper">
      <div class="water-can"></div>
    </div>
  `;
}

function collectWaterCan(event) {
  if (!gameActive) return; // Ignore clicks if the game is not active
  const waterCan = event.target.closest('.water-can');
  if (!waterCan) return;
  if (waterCan.classList.contains('is-popping')) return;

  playWaterDropletSound();
  currentCanClicked = true;

  currentCans += 10;
  currentStreak += 1;
  longestStreak = Math.max(longestStreak, currentStreak);
  currentCansElement.textContent = currentCans;
  currentStreakElement.textContent = currentStreak;
  const rewardMessage = STREAK_REWARD_MESSAGES[currentStreak];
  streakRewardText.innerHTML = rewardMessage ? buildRainbowMessage(rewardMessage) : '';
  scoreUpdateText.textContent = '+10 Clean Water!';
  clearTimeout(scoreUpdateTimeout);
  scoreUpdateTimeout = setTimeout(() => {
    streakRewardText.innerHTML = '';
    scoreUpdateText.textContent = '';
  }, 500);

  waterCan.classList.add('is-popping');
  setTimeout(() => {
    const cell = waterCan.closest('.grid-cell');
    if (cell) cell.innerHTML = '';
  }, 180);
}

// Initializes and starts a new game
function startGame() {
  if (gameActive) return; // Prevent starting a new game if one is already active
  gameActive = true;
  clearTimeout(scoreUpdateTimeout);
  currentCans = 0;
  currentStreak = 0;
  longestStreak = 0;
  currentCanClicked = true;
  timeLeft = 30;
  currentCansElement.textContent = currentCans;
  currentStreakElement.textContent = currentStreak;
  timerElement.textContent = timeLeft;
  streakRewardText.innerHTML = '';
  scoreUpdateText.textContent = '';
  createGrid(); // Set up the game grid
  spawnInterval = setInterval(spawnWaterCan, 1000); // Spawn water cans every second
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
  finalScoreElement.textContent = `SCORE: ${currentCans}`;
  finalLongestStreakElement.textContent = `LONGEST STREAK: ${longestStreak}`;
  litersDeliveredElement.textContent = `You helped deliver ${currentCans} liters of water!`;
  titleScreen.hidden = true;
  gameScreen.hidden = true;
  endScreen.hidden = false;
  document.body.classList.remove('game-active');
  document.querySelector('.game-grid').innerHTML = '';
  streakRewardText.innerHTML = '';
  scoreUpdateText.textContent = '';
}

function showGameScreen() {
  titleScreen.hidden = true;
  endScreen.hidden = true;
  gameScreen.hidden = false;
  document.body.classList.remove('title-active');
  document.body.classList.add('game-active');
}

function showTitleScreen() {
  endGame();
  clearTimeout(scoreUpdateTimeout);
  titleScreen.hidden = false;
  gameScreen.hidden = true;
  endScreen.hidden = true;
  document.body.classList.remove('game-active');
  document.body.classList.add('title-active');
  document.querySelector('.game-grid').innerHTML = '';
  currentStreakElement.textContent = '0';
  timerElement.textContent = '30';
  streakRewardText.innerHTML = '';
  scoreUpdateText.textContent = '';
}

// Set up click handler for the start button
document.getElementById('start-game').addEventListener('click', () => {
  showGameScreen();
  startGame();
});

homeButton.addEventListener('click', showTitleScreen);
endHomeButton.addEventListener('click', showTitleScreen);
gameGrid.addEventListener('click', collectWaterCan);
