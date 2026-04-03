// =========================================
//  memory.js – Memory Module Logic
//  NeuroFlex360 | Middlesex University Dubai
// =========================================

// ---------- GAME DATA ----------

// The 6 emoji pairs used in this game
const EMOJI_PAIRS = ['🍎', '🌟', '🐶', '🌸', '🎈', '🏆'];

// Game state variables
let flippedCards  = [];   // holds the 1 or 2 currently flipped cards
let matchedCount  = 0;    // how many pairs have been matched
let moveCount     = 0;    // total number of moves taken
let isLocked      = false; // prevents clicking during flip-back animation
let timerInterval = null; // reference to the countdown interval
let secondsLeft   = 60;   // countdown timer starting value

// ---------- INITIALISE GAME ----------
function initGame() {
  // Reset all state
  flippedCards = [];
  matchedCount = 0;
  moveCount    = 0;
  isLocked     = false;
  secondsLeft  = 60;

  // Reset the stats display
  updateStats();

  // Build the card deck: duplicate each emoji and shuffle
  const deck = [...EMOJI_PAIRS, ...EMOJI_PAIRS];
  shuffleArray(deck);

  // Render the cards into the grid
  const grid = document.getElementById('memory-grid');
  grid.innerHTML = ''; // clear any previous cards

  deck.forEach(function(emoji, index) {
    const card = document.createElement('div');
    card.classList.add('mem-card');
    card.dataset.value = emoji;  // store the emoji value as a data attribute
    card.dataset.index = index;

    // The face (shown when flipped)
    const face = document.createElement('span');
    face.classList.add('card-face');
    face.textContent = emoji;

    card.appendChild(face);

    // Listen for tap/click
    card.addEventListener('click', function() {
      handleCardClick(card);
    });

    grid.appendChild(card);
  });

  // Start the countdown timer
  startTimer();
}

// ---------- CARD CLICK HANDLER ----------
function handleCardClick(card) {
  // Ignore if: game is locked, card already flipped, or card already matched
  if (isLocked) return;
  if (card.classList.contains('flipped')) return;
  if (card.classList.contains('matched')) return;
  if (flippedCards.length >= 2) return;

  // Flip the card
  card.classList.add('flipped');
  flippedCards.push(card);

  // If two cards are now flipped, check for a match
  if (flippedCards.length === 2) {
    moveCount++;
    updateStats();
    checkForMatch();
  }
}

// ---------- MATCH CHECK ----------
function checkForMatch() {
  const card1 = flippedCards[0];
  const card2 = flippedCards[1];

  const isMatch = card1.dataset.value === card2.dataset.value;

  if (isMatch) {
    // Mark both as permanently matched
    card1.classList.add('matched');
    card2.classList.add('matched');
    matchedCount++;
    updateStats();
    flippedCards = [];

    // Check if all pairs are found
    if (matchedCount === EMOJI_PAIRS.length) {
      clearInterval(timerInterval);
      setTimeout(showResult, 500);
    }

  } else {
    // Wrong pair — lock the board briefly, then flip back
    isLocked = true;

    // Flash red to indicate wrong
    card1.classList.add('wrong-flash');
    card2.classList.add('wrong-flash');

    setTimeout(function() {
      card1.classList.remove('flipped', 'wrong-flash');
      card2.classList.remove('flipped', 'wrong-flash');
      flippedCards = [];
      isLocked = false;
    }, 900);
  }
}

// ---------- TIMER ----------
function startTimer() {
  // Clear any existing timer first
  if (timerInterval) clearInterval(timerInterval);

  timerInterval = setInterval(function() {
    secondsLeft--;
    document.getElementById('stat-timer').textContent = secondsLeft;

    // Change colour to red when under 10 seconds
    const timerEl = document.getElementById('stat-timer');
    if (secondsLeft <= 10) {
      timerEl.style.color = '#f87171';
    }

    // Time ran out
    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      showResult();
    }
  }, 1000);
}

// ---------- UPDATE STATS DISPLAY ----------
function updateStats() {
  document.getElementById('stat-moves').textContent = moveCount;
  document.getElementById('stat-pairs').textContent = matchedCount + ' / ' + EMOJI_PAIRS.length;
  document.getElementById('stat-timer').textContent = secondsLeft;
}

// ---------- CALCULATE SCORE ----------
// Score formula: based on pairs found, time remaining, and move efficiency
function calculateScore() {
  if (matchedCount === 0) return 0;

  // Base score from pairs found out of total
  const pairRatio = matchedCount / EMOJI_PAIRS.length;

  // Bonus for time left (max 20 points)
  const timeBonus = Math.round((secondsLeft / 60) * 20);

  // Penalty for excess moves (each move over minimum costs 2 points)
  const minMoves = EMOJI_PAIRS.length; // best case = 6 moves
  const movePenalty = Math.max(0, (moveCount - minMoves) * 2);

  const rawScore = Math.round(pairRatio * 80) + timeBonus - movePenalty;

  // Clamp score between 0 and 100
  return Math.max(0, Math.min(100, rawScore));
}

// ---------- SHOW RESULT SCREEN ----------
function showResult() {
  const score = calculateScore();
  const won   = matchedCount === EMOJI_PAIRS.length;

  // Update result screen content
  document.getElementById('result-emoji').textContent = won ? '🎉' : '⏰';
  document.getElementById('result-title').textContent = won ? 'Memory Complete!' : "Time's Up!";
  document.getElementById('result-sub').textContent   = won
    ? 'You matched all ' + EMOJI_PAIRS.length + ' pairs in ' + moveCount + ' moves'
    : 'You found ' + matchedCount + ' out of ' + EMOJI_PAIRS.length + ' pairs';
  document.getElementById('result-score').textContent = score;

  // Hide game, show results
  document.getElementById('game-view').classList.add('hidden');
  document.getElementById('result-view').classList.add('visible');

  // Save score to localStorage for progress page
  saveScore('memory', score);
}

// ---------- SAVE SCORE ----------
function saveScore(module, score) {
  // Retrieve existing scores array or create empty one
  const existing = JSON.parse(localStorage.getItem('nf360_scores') || '{}');

  if (!existing[module]) {
    existing[module] = [];
  }

  // Add new entry with score and date
  existing[module].push({
    score: score,
    date: new Date().toISOString()
  });

  // Keep only the last 10 scores per module
  if (existing[module].length > 10) {
    existing[module] = existing[module].slice(-10);
  }

  localStorage.setItem('nf360_scores', JSON.stringify(existing));
}

// ---------- SHUFFLE HELPER ----------
// Fisher-Yates shuffle algorithm
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    // Swap elements at i and j
    const temp = array[i];
    array[i]   = array[j];
    array[j]   = temp;
  }
  return array;
}

// ---------- START ----------
// Run the game when the page loads
window.addEventListener('DOMContentLoaded', initGame);
