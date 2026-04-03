// =========================================
//  reaction.js – Reaction Time Module Logic
//  NeuroFlex360 | Middlesex University Dubai
// =========================================

// ---------- CONSTANTS ----------
const TOTAL_ROUNDS   = 5;
const MIN_DELAY_MS   = 1500;  // minimum wait before circle goes green
const MAX_DELAY_MS   = 4000;  // maximum wait before circle goes green

// ---------- GAME STATE ----------
let gameState    = 'idle';   // possible values: idle, waiting, ready, done
let startTime    = 0;        // timestamp when circle turned green
let roundTimes   = [];       // array of reaction times in ms
let roundsPlayed = 0;        // how many rounds completed so far
let waitTimeout  = null;     // reference to the delay timeout

// ---------- DOM ELEMENTS ----------
const circleEl   = document.getElementById('rt-circle');
const labelEl    = document.getElementById('rt-circle-label');
const barsEl     = document.getElementById('rt-bars');
const resultEl   = document.getElementById('rt-result-display');
const msEl       = document.getElementById('rt-ms');
const instrEl    = document.getElementById('rt-instruction');

// ---------- HANDLE TAP ----------
// This function is called every time the user taps/clicks the circle
function handleTap() {
  if (gameState === 'idle' || gameState === 'done') {
    // User is starting a new round
    startWaiting();

  } else if (gameState === 'waiting') {
    // Tapped too early — the circle hasn't turned green yet
    tooEarly();

  } else if (gameState === 'ready') {
    // Perfect! The circle was green and they tapped in time
    recordReaction();
  }
}

// ---------- START WAITING ----------
function startWaiting() {
  gameState = 'waiting';

  // Update circle to yellow "waiting" state
  setCircleState('waiting', 'WAIT...');
  instrEl.textContent = 'Wait for green, then tap as fast as you can!';

  // Hide previous ms result
  resultEl.classList.add('hidden');

  // Set a random delay before turning green
  const delay = MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS);

  waitTimeout = setTimeout(function() {
    // Time to go green!
    gameState  = 'ready';
    startTime  = Date.now(); // record when it turned green
    setCircleState('ready', 'TAP NOW!');
    instrEl.textContent = 'TAP IT!';
  }, delay);
}

// ---------- TOO EARLY ----------
function tooEarly() {
  // Cancel the pending green transition
  clearTimeout(waitTimeout);
  gameState = 'idle';

  setCircleState('too-early', 'TOO\nEARLY!');
  instrEl.textContent = 'You tapped too early! Try again.';

  // Reset back to idle after a moment
  setTimeout(function() {
    setCircleState('idle', 'TAP TO\nTRY AGAIN');
  }, 1500);
}

// ---------- RECORD REACTION ----------
function recordReaction() {
  // Calculate how many milliseconds since circle turned green
  const reactionTime = Date.now() - startTime;

  roundTimes.push(reactionTime);
  roundsPlayed++;

  // Show the reading
  msEl.textContent = reactionTime;
  resultEl.classList.remove('hidden');

  // Add a bar to the history chart
  addBarToChart(reactionTime, roundsPlayed);

  // Update the stats
  updateStats();

  // Check if all rounds are done
  if (roundsPlayed >= TOTAL_ROUNDS) {
    gameState = 'done';
    setCircleState('idle', 'DONE!');
    instrEl.textContent = 'All rounds complete!';

    // Short delay then show result
    setTimeout(showResult, 1200);
  } else {
    // Ready for next round
    gameState = 'idle';
    setCircleState('idle', 'TAP FOR\nROUND ' + (roundsPlayed + 1));
    instrEl.textContent = 'Round ' + roundsPlayed + ' done! Tap to continue.';
  }
}

// ---------- SET CIRCLE STATE ----------
// Updates the circle's CSS class and label text
function setCircleState(state, text) {
  // Remove all state classes
  circleEl.className = 'rt-circle ' + state;
  labelEl.innerHTML  = text.replace('\n', '<br>');
}

// ---------- ADD BAR TO CHART ----------
function addBarToChart(time, roundNum) {
  const bar = document.createElement('div');
  bar.classList.add('rt-bar');
  bar.dataset.time = time;

  // Bar height: shorter reaction = taller bar (better result)
  // Map 150ms (best) → 60px,  800ms (slow) → 10px
  const MAX_HEIGHT = 60;
  const height = Math.max(10, Math.min(MAX_HEIGHT, Math.round(MAX_HEIGHT - (time - 150) / 12)));
  bar.style.height = height + 'px';

  // Colour: green for fast, amber for medium, red for slow
  if (time < 300) {
    bar.style.background = '#639922';      // fast – green
  } else if (time < 500) {
    bar.style.background = '#BA7517';     // medium – amber
  } else {
    bar.style.background = '#a32d2d';     // slow – red
  }

  barsEl.appendChild(bar);
}

// ---------- UPDATE STATS ----------
function updateStats() {
  document.getElementById('stat-rounds').textContent = roundsPlayed + ' / ' + TOTAL_ROUNDS;

  if (roundTimes.length > 0) {
    const best = Math.min(...roundTimes);
    const avg  = Math.round(roundTimes.reduce(function(a, b) { return a + b; }, 0) / roundTimes.length);

    document.getElementById('stat-best').textContent = best;
    document.getElementById('stat-avg').textContent  = avg;
  }
}

// ---------- SHOW RESULT SCREEN ----------
function showResult() {
  const avg  = Math.round(roundTimes.reduce(function(a, b) { return a + b; }, 0) / roundTimes.length);
  const best = Math.min(...roundTimes);

  // Build a description based on average time
  let grade;
  if (avg < 250)      grade = 'Exceptional reflexes! 🏆';
  else if (avg < 350) grade = 'Great reaction speed! 💪';
  else if (avg < 500) grade = 'Good — keep practising! 👍';
  else                grade = 'Keep training to improve ⚡';

  document.getElementById('result-sub').textContent      = grade;
  document.getElementById('result-score').textContent    = avg + 'ms';
  document.getElementById('result-score-lbl').textContent = 'Average over ' + TOTAL_ROUNDS + ' rounds (best: ' + best + 'ms)';

  // Hide game, show results
  document.getElementById('game-view').classList.add('hidden');
  document.getElementById('result-view').classList.add('visible');

  // Save to localStorage
  saveScore('reaction', avg);
}

// ---------- SAVE SCORE ----------
function saveScore(module, value) {
  const existing = JSON.parse(localStorage.getItem('nf360_scores') || '{}');

  if (!existing[module]) {
    existing[module] = [];
  }

  existing[module].push({
    score: value,
    date: new Date().toISOString()
  });

  if (existing[module].length > 10) {
    existing[module] = existing[module].slice(-10);
  }

  localStorage.setItem('nf360_scores', JSON.stringify(existing));
}

// ---------- START ----------
window.addEventListener('DOMContentLoaded', function() {
  setCircleState('idle', 'TAP TO\nSTART');
});
