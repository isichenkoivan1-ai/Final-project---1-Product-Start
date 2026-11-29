let appState = {
  currentUser: null,
  appLang: 'uk',
  learnLang: 'en',
  activeMode: 'classic', // 'classic', 'multiple', 'mixed'
  currentWordObj: null,
  mixedSourceLang: '',
  mixedValidAnswers: [],
  lastWordIndex: -1,
  selectedQuizOption: null, // Зберігає вибраний користувачем варіант
  quizCorrectAnswer: '',    // Зберігає правильну відповідь для вікторини
  quizOptionsMap: [],       // Масив об'єктів для доступу до кнопок варіантів
  stats: { total: 0, correct: 0, incorrect: 0, streak: 0, bestStreak: 0 }
};

const screens = {
  register: document.getElementById('screen-register'),
  login: document.getElementById('screen-login'),
  language: document.getElementById('screen-language'),
  modes: document.getElementById('screen-modes'),
  learn: document.getElementById('screen-learn'),
  quiz: document.getElementById('screen-quiz'),
  profile: document.getElementById('screen-profile')
};

document.addEventListener('DOMContentLoaded', () => {
  initApp();
  setupEventListeners();
});

function initApp() {
  const savedUser = JSON.parse(localStorage.getItem('app_registered_user'));
  const savedSettings = JSON.parse(localStorage.getItem('app_user_language_settings'));

  if (savedSettings && savedSettings.appLang) {
    appState.appLang = savedSettings.appLang;
    appState.learnLang = savedSettings.learnLang;
  }

  // Якщо користувач вже був зареєстрований — завжди відкриваємо екран Входу (login)
  if (savedUser) {
    applyLocalization(appState.appLang || 'all');
    showScreen('login');
  } else {
    applyLocalization('all');
    showScreen('register');
  }
}

function showScreen(screenKey) {
  Object.values(screens).forEach(screen => screen.classList.remove('active'));
  screens[screenKey].classList.add('active');
}

function loadStats() {
  const savedStats = JSON.parse(localStorage.getItem('app_user_stats'));
  if (savedStats) {
    appState.stats = { streak: 0, bestStreak: 0, ...savedStats };
  } else {
    appState.stats = { total: 0, correct: 0, incorrect: 0, streak: 0, bestStreak: 0 };
  }
  updateStreakUI();
}

function saveStats() {
  localStorage.setItem('app_user_stats', JSON.stringify(appState.stats));
}

function updateStreakUI() {
  document.getElementById('streak-counter-modes').innerText = appState.stats.streak;
  document.getElementById('streak-counter-learn').innerText = appState.stats.streak;
  document.getElementById('streak-counter-quiz').innerText = appState.stats.streak;
}

function setupEventListeners() {
  document.getElementById('btn-register').addEventListener('click', handleRegister);
  document.getElementById('btn-login').addEventListener('click', handleLogin);

  document.querySelectorAll('.btn-option').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const type = e.target.dataset.type;
      document.querySelectorAll(`.btn-option[data-type="${type}"]`).forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
    });
  });

  document.getElementById('btn-lang-next').addEventListener('click', handleLanguageSelect);

  // Вибір режиму
  document.querySelectorAll('.btn-mode-select').forEach(btn => {
    btn.addEventListener('click', (e) => {
      appState.activeMode = e.target.dataset.mode;
      startSelectedMode();
    });
  });

  // Повернення на екран вибору режимів
  document.querySelectorAll('.btn-to-modes').forEach(btn => {
    btn.addEventListener('click', () => {
      updateStreakUI();
      showScreen('modes');
    });
  });

  // Перевірка для першого та третього режимів (введення тексту)
  document.getElementById('btn-check-word').addEventListener('click', handleCheckWord);
  document.getElementById('user-translation-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleCheckWord();
  });

  // Перевірка та перехід далі у режимі вікторини (другий режим)
  document.getElementById('btn-quiz-next').addEventListener('click', handleQuizNextClick);

  // Перехід в Профіль з екрана режимів
  document.getElementById('btn-profile-avatar').addEventListener('click', () => {
    updateProfileView();
    showScreen('profile');
  });

  document.getElementById('profile-app-lang').addEventListener('change', (e) => {
    appState.appLang = e.target.value;
    saveLanguageSettings();
    applyLocalization(appState.appLang);
  });

  document.getElementById('profile-learn-lang').addEventListener('change', (e) => {
    appState.learnLang = e.target.value;
    saveLanguageSettings();
  });

  const modal = document.getElementById('modal-confirm');
  document.getElementById('btn-logout').addEventListener('click', () => modal.classList.remove('hidden'));
  document.getElementById('btn-login-logout').addEventListener('click', () => modal.classList.remove('hidden'));
  document.getElementById('modal-no').addEventListener('click', () => modal.classList.add('hidden'));
  document.getElementById('modal-yes').addEventListener('click', handleLogout);
}

function handleRegister() {
  const name = document.getElementById('reg-username').value.trim();
  const pass = document.getElementById('reg-password').value;
  const confirmPass = document.getElementById('reg-confirm-password').value;
  const errEl = document.getElementById('reg-error');

  errEl.innerText = '';
  if (!name || !pass || !confirmPass) {
    errEl.innerText = 'Заповніть усі поля!';
    return;
  }
  if (pass !== confirmPass) {
    errEl.innerText = 'Паролі не збігаються!';
    return;
  }

  const userData = { username: name, password: pass };
  localStorage.setItem('app_registered_user', JSON.stringify(userData));
  appState.currentUser = userData;
  appState.stats = { total: 0, correct: 0, incorrect: 0, streak: 0, bestStreak: 0 };
  saveStats();

  showScreen('language');
}

function handleLogin() {
  const name = document.getElementById('login-username').value.trim();
  const pass = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-error');

  const savedUser = JSON.parse(localStorage.getItem('app_registered_user'));
  errEl.innerText = '';

  if (savedUser && savedUser.username === name && savedUser.password === pass) {
    appState.currentUser = savedUser;
    loadStats();

    const savedSettings = JSON.parse(localStorage.getItem('app_user_language_settings'));
    if (savedSettings) {
      appState.appLang = savedSettings.appLang;
      appState.learnLang = savedSettings.learnLang;
      applyLocalization(appState.appLang);
    }
    
    showScreen('modes');
  } else {
    errEl.innerText = 'Невірне ім\'я або пароль!';
  }
}

function handleLanguageSelect() {
  const activeAppLangBtn = document.querySelector('.btn-option[data-type="appLang"].active');
  const activeLearnLangBtn = document.querySelector('.btn-option[data-type="learnLang"].active');

  appState.appLang = activeAppLangBtn.dataset.value;
  appState.learnLang = activeLearnLangBtn.dataset.value;

  saveLanguageSettings();
  applyLocalization(appState.appLang);
  showScreen('modes');
}

function saveLanguageSettings() {
  localStorage.setItem('app_user_language_settings', JSON.stringify({
    appLang: appState.appLang,
    learnLang: appState.learnLang
  }));
}

function applyLocalization(lang) {
  const dict = translations[lang] || translations.all;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (dict[key]) {
      el.innerText = dict[key];
    }
  });
}

function startSelectedMode() {
  loadNextWord();
  if (appState.activeMode === 'multiple') {
    showScreen('quiz');
  } else {
    showScreen('learn');
  }
}

function loadNextWord() {
  if (wordDictionary.length === 0) return;

  let randomIndex;
  if (wordDictionary.length > 1) {
    do {
      randomIndex = Math.floor(Math.random() * wordDictionary.length);
    } while (randomIndex === appState.lastWordIndex);
  } else {
    randomIndex = 0;
  }

  appState.lastWordIndex = randomIndex;
  appState.currentWordObj = wordDictionary[randomIndex];

  if (appState.activeMode === 'multiple') {
    setupMultipleChoiceMode();
  } else if (appState.activeMode === 'mixed') {
    setupMixedMode();
  } else {
    setupClassicMode();
  }
}

function setupClassicMode() {
  const targetWordEl = document.getElementById('target-word');
  const inputEl = document.getElementById('user-translation-input');
  const feedbackEl = document.getElementById('learn-feedback');

  inputEl.value = '';
  feedbackEl.innerText = '';
  inputEl.focus();

  const wordToShow = appState.currentWordObj[appState.learnLang] || appState.currentWordObj.en;
  targetWordEl.innerText = capitalizeFirst(wordToShow);
}

function setupMixedMode() {
  const languages = ['uk', 'en', 'pl'];
  const randomSource = languages[Math.floor(Math.random() * languages.length)];
  appState.mixedSourceLang = randomSource;

  const allowedLangs = languages.filter(l => l !== randomSource);
  appState.mixedValidAnswers = allowedLangs.map(l => appState.currentWordObj[l].toLowerCase());

  const targetWordEl = document.getElementById('target-word');
  const inputEl = document.getElementById('user-translation-input');
  const feedbackEl = document.getElementById('learn-feedback');

  inputEl.value = '';
  feedbackEl.innerText = '';
  inputEl.focus();

  targetWordEl.innerText = capitalizeFirst(appState.currentWordObj[randomSource]);
}

function setupMultipleChoiceMode() {
  const quizWordEl = document.getElementById('quiz-target-word');
  const optionsContainer = document.getElementById('quiz-options-container');
  const feedbackEl = document.getElementById('quiz-feedback');

  feedbackEl.innerText = '';
  optionsContainer.innerHTML = '';
  appState.selectedQuizOption = null;
  appState.quizOptionsMap = [];

  const wordToShow = appState.currentWordObj[appState.learnLang] || appState.currentWordObj.en;
  quizWordEl.innerText = capitalizeFirst(wordToShow);

  let targetLangKey = appState.appLang;
  if (appState.appLang === appState.learnLang) {
    targetLangKey = (appState.learnLang === 'uk') ? 'en' : 'uk';
  }

  appState.quizCorrectAnswer = appState.currentWordObj[targetLangKey];
  
  let options = [appState.quizCorrectAnswer];
  while (options.length < 4) {
    const randomObj = wordDictionary[Math.floor(Math.random() * wordDictionary.length)];
    const optionText = randomObj[targetLangKey];
    if (!options.includes(optionText)) {
      options.push(optionText);
    }
  }

  options.sort(() => Math.random() - 0.5);

  options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'btn-quiz-option';
    btn.innerText = capitalizeFirst(opt);
    
    btn.onclick = () => {
      document.querySelectorAll('.btn-quiz-option').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      appState.selectedQuizOption = { btn, value: opt };
    };

    appState.quizOptionsMap.push({ btn, value: opt });
    optionsContainer.appendChild(btn);
  });
}

function handleQuizNextClick() {
  const feedbackEl = document.getElementById('quiz-feedback');

  if (!appState.selectedQuizOption) {
    feedbackEl.className = 'feedback-msg incorrect';
    feedbackEl.innerText = 'Оберіть варіант відповіді!';
    return;
  }

  const { btn: selectedBtn, value: selectedValue } = appState.selectedQuizOption;
  const correctAnswer = appState.quizCorrectAnswer;

  appState.quizOptionsMap.forEach(item => item.btn.disabled = true);

  const isCorrect = (selectedValue.toLowerCase() === correctAnswer.toLowerCase());

  if (isCorrect) {
    selectedBtn.classList.remove('selected');
    selectedBtn.classList.add('correct');
  } else {
    selectedBtn.classList.remove('selected');
    selectedBtn.classList.add('incorrect');
    appState.quizOptionsMap.forEach(item => {
      if (item.value.toLowerCase() === correctAnswer.toLowerCase()) {
        item.btn.classList.add('correct');
      }
    });
  }

  processResult(isCorrect, feedbackEl, correctAnswer);
}

function handleCheckWord() {
  const inputEl = document.getElementById('user-translation-input');
  const feedbackEl = document.getElementById('learn-feedback');
  const userText = inputEl.value.trim().toLowerCase();

  if (!userText) return;

  let isCorrect = false;
  let correctHint = '';

  if (appState.activeMode === 'mixed') {
    isCorrect = appState.mixedValidAnswers.includes(userText);
    correctHint = appState.mixedValidAnswers.join(' / ');
  } else {
    let targetLangKey = appState.appLang;
    if (appState.appLang === appState.learnLang) {
      targetLangKey = (appState.learnLang === 'uk') ? 'en' : 'uk';
    }
    const expected = appState.currentWordObj[targetLangKey].toLowerCase();
    isCorrect = (userText === expected);
    correctHint = appState.currentWordObj[targetLangKey];
  }

  processResult(isCorrect, feedbackEl, correctHint);
}

function processResult(isCorrect, feedbackEl, correctHint) {
  appState.stats.total++;
  const currentDict = translations[appState.appLang] || translations.uk;

  if (isCorrect) {
    appState.stats.correct++;
    appState.stats.streak++;
    if (appState.stats.streak > appState.stats.bestStreak) {
      appState.stats.bestStreak = appState.stats.streak;
    }
    feedbackEl.className = 'feedback-msg correct';
    feedbackEl.innerText = currentDict.correctFeedback;
  } else {
    appState.stats.incorrect++;
    appState.stats.streak = 0;
    feedbackEl.className = 'feedback-msg incorrect';
    feedbackEl.innerText = `${currentDict.incorrectFeedback} ${correctHint}`;
  }

  updateStreakUI();
  saveStats();

  setTimeout(() => {
    loadNextWord();
  }, 1200);
}

function updateProfileView() {
  document.getElementById('profile-username-val').innerText = appState.currentUser ? appState.currentUser.username : '';
  document.getElementById('stat-total').innerText = appState.stats.total;
  document.getElementById('stat-correct').innerText = appState.stats.correct;
  document.getElementById('stat-incorrect').innerText = appState.stats.incorrect;
  document.getElementById('stat-best-streak').innerText = appState.stats.bestStreak;

  document.getElementById('profile-app-lang').value = appState.appLang;
  document.getElementById('profile-learn-lang').value = appState.learnLang;
}

function handleLogout() {
  document.getElementById('modal-confirm').classList.add('hidden');
  
  localStorage.removeItem('app_registered_user');
  localStorage.removeItem('app_user_language_settings');
  localStorage.removeItem('app_user_stats');
  
  appState.currentUser = null;
  appState.stats = { total: 0, correct: 0, incorrect: 0, streak: 0, bestStreak: 0 };
  
  applyLocalization('all');
  document.querySelectorAll('input').forEach(i => i.value = '');

  showScreen('register');
}

function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}