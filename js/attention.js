// =========================================
//  attention.js – Attention Module Logic
//  NeuroFlex360 | Middlesex University Dubai
// =========================================

// ---------- GAME CONSTANTS ----------
const TOTAL_QUESTIONS = 10;
const POINTS_PER_CORRECT = 10; // 10 questions × 10 pts = 100 max

// Question types the game can ask
const QUESTION_TYPES = ['largest', 'smallest', 'even', 'odd'];

// ---------- GAME STATE ----------
let currentQuestion = 0;
let score           = 0;
let streak          = 0;
let isAnswered      = false; // prevents double-clicking

// ---------- INITIALISE ----------
function initGame() {
  currentQuestion = 0;
  score           = 0;
  streak          = 0;
  updateStats();
  loadNextQuestion();
}

// ---------- GENERATE A QUESTION ----------
function loadNextQuestion() {
  if (currentQuestion >= TOTAL_QUESTIONS) {
    showResult();
    return;
  }

  isAnswered = false;

  // Hide feedback from previous question
  const feedbackEl = document.getElementById('feedback-msg');
  feedbackEl.classList.add('hidden');
  feedbackEl.className = 'feedback-msg hidden';

  // Pick a random question type
  const type = QUESTION_TYPES[Math.floor(Math.random() * QUESTION_TYPES.length)];

  // Generate 4 random 2-digit numbers
  const numbers = generateNumbers(type);

  // Figure out the correct answer based on the type
  const correctAnswer = getCorrectAnswer(type, numbers);

  // Update the question prompt text
  document.getElementById('question-type').textContent = getQuestionText(type);
  document.getElementById('number-display').textContent = numbers.join('   ·   ');
  document.getElementById('question-hint').textContent  = 'Tap the correct number below';

  // Update the question counter stat
  document.getElementById('stat-question').textContent = (currentQuestion + 1) + ' / ' + TOTAL_QUESTIONS;

  // Render the choice buttons
  renderChoices(numbers, correctAnswer);
}

// ---------- GENERATE NUMBERS ----------
function generateNumbers(type) {
  let numbers = [];

  if (type === 'even') {
    // Make sure at least one even number is in the set
    const even = (Math.floor(Math.random() * 45) + 1) * 2; // random even 2–90
    numbers.push(even);
    while (numbers.length < 4) {
      const n = Math.floor(Math.random() * 89) + 10;
      if (!numbers.includes(n)) numbers.push(n);
    }

  } else if (type === 'odd') {
    // Make sure at least one odd number is in the set
    const odd = (Math.floor(Math.random() * 45) + 1) * 2 - 1; // random odd
    numbers.push(odd);
    while (numbers.length < 4) {
      const n = Math.floor(Math.random() * 89) + 10;
      if (!numbers.includes(n)) numbers.push(n);
    }

  } else {
    // For largest/smallest just need 4 unique 2-digit numbers
    while (numbers.length < 4) {
      const n = Math.floor(Math.random() * 89) + 10;
      if (!numbers.includes(n)) numbers.push(n);
    }
  }

  return numbers;
}

// ---------- GET CORRECT ANSWER ----------
function getCorrectAnswer(type, numbers) {
  switch (type) {
    case 'largest':
      return Math.max(...numbers);
    case 'smallest':
      return Math.min(...numbers);
    case 'even':
      // Return first even number in the list
      return numbers.find(function(n) { return n % 2 === 0; });
    case 'odd':
      // Return first odd number in the list
      return numbers.find(function(n) { return n % 2 !== 0; });
    default:
      return numbers[0];
  }
}

// ---------- QUESTION TEXT ----------
function getQuestionText(type) {
  const texts = {
    largest:  'Which number is the LARGEST?',
    smallest: 'Which number is the SMALLEST?',
    even:     'Which number is EVEN?',
    odd:      'Which number is ODD?'
  };
  return texts[type];
}

// ---------- RENDER CHOICE BUTTONS ----------
function renderChoices(numbers, correctAnswer) {
  const grid = document.getElementById('choices-grid');
  grid.innerHTML = ''; // clear previous buttons

  // Shuffle so correct answer isn't always in the same position
  const shuffled = [...numbers].sort(function() { return Math.random() - 0.5; });

  shuffled.forEach(function(number) {
    const btn = document.createElement('button');
    btn.classList.add('choice-btn');
    btn.textContent = number;

    btn.addEventListener('click', function() {
      handleAnswer(btn, number, correctAnswer);
    });

    grid.appendChild(btn);
  });
}

// ---------- HANDLE ANSWER ----------
function handleAnswer(clickedBtn, chosen, correct) {
  if (isAnswered) return; // ignore extra clicks
  isAnswered = true;

  // Disable all buttons
  document.querySelectorAll('.choice-btn').forEach(function(btn) {
    btn.disabled = true;
  });

  const feedbackEl = document.getElementById('feedback-msg');

  if (chosen === correct) {
    // CORRECT
    clickedBtn.classList.add('correct');
    score  += POINTS_PER_CORRECT;
    streak += 1;

    feedbackEl.textContent = streak >= 3
      ? '✅ Correct! ' + streak + ' in a row — great focus!'
      : '✅ Correct!';
    feedbackEl.className = 'feedback-msg correct-msg';

  } else {
    // WRONG
    clickedBtn.classList.add('wrong');
    streak = 0; // reset streak on wrong answer

    // Highlight the correct answer so the user can learn from it
    document.querySelectorAll('.choice-btn').forEach(function(btn) {
      if (parseInt(btn.textContent) === correct) {
        btn.classList.add('correct');
      }
    });

    feedbackEl.textContent = '❌ Wrong — the correct answer was ' + correct;
    feedbackEl.className = 'feedback-msg wrong-msg';
  }

  feedbackEl.classList.remove('hidden');

  // Update stats display
  updateStats();

  // Move to next question after a short delay
  currentQuestion++;
  setTimeout(loadNextQuestion, 1100);
}

// ---------- UPDATE STATS ----------
function updateStats() {
  document.getElementById('stat-score').textContent  = score;
  document.getElementById('stat-streak').textContent = streak;
}

// ---------- SHOW RESULT SCREEN ----------
function showResult() {
  const correct = score / POINTS_PER_CORRECT; // how many were right

  document.getElementById('result-sub').textContent   =
    'You got ' + correct + ' out of ' + TOTAL_QUESTIONS + ' correct';
  document.getElementById('result-score').textContent = score;

  // Hide game, show result
  document.getElementById('game-view').classList.add('hidden');
  document.getElementById('result-view').classList.add('visible');

  // Save score
  saveScore('attention', score);
}

// ---------- SAVE SCORE ----------
function saveScore(module, score) {
  const existing = JSON.parse(localStorage.getItem('nf360_scores') || '{}');

  if (!existing[module]) {
    existing[module] = [];
  }

  existing[module].push({
    score: score,
    date: new Date().toISOString()
  });

  if (existing[module].length > 10) {
    existing[module] = existing[module].slice(-10);
  }

  localStorage.setItem('nf360_scores', JSON.stringify(existing));
}

// ---------- START ----------
window.addEventListener('DOMContentLoaded', initGame);
