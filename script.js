const monthValEl = document.getElementById('month-val');
const dayValEl = document.getElementById('day-val');
const weekdayValEl = document.getElementById('weekday-val');

const todoBox = document.getElementById('todo-box');
const todoList = document.getElementById('todo-list');
const emptyGuide = document.getElementById('empty-guide');
const activeTabNameEl = document.getElementById('active-tab-name');
const tabBtns = document.querySelectorAll('.tab-btn');

const inlineCreator = document.getElementById('inline-creator');
const newTimeInput = document.getElementById('new-time-input');
const newTextInput = document.getElementById('new-text-input');

const bgColorInput = document.getElementById('bg-color-input');
const swatchBtns = document.querySelectorAll('.swatch-btn');

const STORAGE_KEY = 'dailyVerticalTodoData_v2';
const DEFAULT_BG_COLOR = '#ffffff';

let currentTab = 'morning';
let todos = [];
let bgColor = DEFAULT_BG_COLOR;

const tabLabels = {
  morning: '午前まで',
  afternoon: '午後まで',
  timed: '時間制限あり'
};

const shortWeekdaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentTimeStr() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function applyBgColor(color) {
  bgColor = color || DEFAULT_BG_COLOR;
  document.documentElement.style.backgroundColor = bgColor;
  document.body.style.backgroundColor = bgColor;
  if (bgColorInput) {
    bgColorInput.value = bgColor;
  }
}

function updateDateAndWeekday() {
  const now = new Date();
  const monthStr = String(now.getMonth() + 1).padStart(2, '0');
  const dayStr = String(now.getDate()).padStart(2, '0');
  const weekdayEn = shortWeekdaysEn[now.getDay()];

  monthValEl.textContent = monthStr;
  dayValEl.textContent = dayStr;
  weekdayValEl.textContent = weekdayEn;
}

function loadAndCheckDate() {
  const todayKey = getTodayKey();
  const raw = localStorage.getItem(STORAGE_KEY);

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.date === todayKey) {
        todos = Array.isArray(parsed.items) ? parsed.items : [];
        applyBgColor(parsed.bgColor || DEFAULT_BG_COLOR);
        return;
      }
    } catch (e) {
      // パース失敗時はリセット
    }
    localStorage.removeItem(STORAGE_KEY);
  }

  todos = [];
  applyBgColor(DEFAULT_BG_COLOR);
}

// 16進数カラーコード (#RRGGBB) から明るさを判定し、暗い背景なら true を返す
function isDarkColor(hexColor) {
  if (!hexColor || typeof hexColor !== 'string') return false;
  const cleaned = hexColor.replace('#', '').trim();
  if (cleaned.length !== 6) return false;

  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);

  // 人間の目に近い輝度計算式
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance < 140;
}

// 背景色と、それに応じた文字色テーマを画面に適用
function applyBgColor(color) {
  bgColor = color || DEFAULT_BG_COLOR;
  document.documentElement.style.backgroundColor = bgColor;
  document.body.style.backgroundColor = bgColor;

  if (bgColorInput) {
    bgColorInput.value = bgColor;
  }

  document.body.classList.toggle('dark-bg', isDarkColor(bgColor));
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    date: getTodayKey(),
    items: todos,
    bgColor: bgColor
  }));
}

function saveAndRender() {
  saveData();
  updateCountsAndAlerts();
  renderList();
}

function updateCountsAndAlerts() {
  const morningItems = todos.filter(t => t.category === 'morning');
  const afternoonItems = todos.filter(t => t.category === 'afternoon');
  const timedItems = todos.filter(t => t.category === 'timed');

  document.getElementById('count-morning').textContent = morningItems.length;
  document.getElementById('count-afternoon').textContent = afternoonItems.length;
  document.getElementById('count-timed').textContent = timedItems.length;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const morningTabBtn = document.querySelector('.tab-btn[data-tab="morning"]');
  const hasUndoneMorning = morningItems.some(t => !t.done);
  morningTabBtn.classList.remove('warning', 'overdue');
  if (hasUndoneMorning) {
    if (currentMinutes >= 12 * 60) {
      morningTabBtn.classList.add('overdue');
    } else if (currentMinutes >= 11 * 60) {
      morningTabBtn.classList.add('warning');
    }
  }

  const afternoonTabBtn = document.querySelector('.tab-btn[data-tab="afternoon"]');
  const hasUndoneAfternoon = afternoonItems.some(t => !t.done);
  afternoonTabBtn.classList.remove('warning', 'overdue');
  if (hasUndoneAfternoon) {
    if (currentMinutes >= 23 * 60 + 59) {
      afternoonTabBtn.classList.add('overdue');
    } else if (currentMinutes >= 22 * 60 + 59) {
      afternoonTabBtn.classList.add('warning');
    }
  }
}

function sortByTimeAsc(a, b) {
  const hasA = Boolean(a.deadline);
  const hasB = Boolean(b.deadline);

  if (hasA && !hasB) return -1;
  if (!hasA && hasB) return 1;
  if (!hasA && !hasB) return a.id - b.id;

  if (a.deadline !== b.deadline) {
    return a.deadline.localeCompare(b.deadline);
  }
  return a.id - b.id;
}

function renderList() {
  todoList.innerHTML = '';
  activeTabNameEl.textContent = tabLabels[currentTab];

  let items = todos.filter(t => t.category === currentTab);

  if (currentTab === 'timed') {
    items.sort(sortByTimeAsc);
  } else {
    items.sort((a, b) => a.id - b.id);
  }

  const isCreating = !inlineCreator.classList.contains('hidden');
  emptyGuide.style.display = (items.length === 0 && !isCreating) ? 'block' : 'none';

  const nowTime = getCurrentTimeStr();

  items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = `todo-row ${item.done ? 'done' : ''}`;
    li.style.animationDelay = `${Math.min(index * 0.08, 0.6)}s`;

    const timeHtml = item.deadline
      ? `<span class="time-tag ${!item.done && item.deadline < nowTime ? 'overdue' : ''}">${item.deadline}</span>`
      : '';

    li.innerHTML = `
      <div class="todo-row-main">
        <span class="bullet-char" title="クリックで完了/未完了を切り替え">・</span>
        ${timeHtml}
        <span class="todo-label-text" title="ダブルクリックで文字を編集">${escapeHTML(item.text)}</span>
      </div>
      <div class="row-actions">
        <button class="mini-btn del" title="削除">削除</button>
      </div>
    `;

    li.querySelector('.bullet-char').addEventListener('click', (e) => {
      e.stopPropagation();
      item.done = !item.done;
      saveAndRender();
    });

    li.querySelector('.todo-label-text').addEventListener('dblclick', (e) => {
      e.stopPropagation();
      startRowEdit(e.currentTarget, item);
    });

    li.querySelector('.del').addEventListener('click', (e) => {
      e.stopPropagation();
      todos = todos.filter(t => t.id !== item.id);
      saveAndRender();
    });

    todoList.appendChild(li);
  });
}

bgColorInput.addEventListener('input', (e) => {
  applyBgColor(e.target.value);
  saveData();
});

bgColorInput.addEventListener('change', (e) => {
  applyBgColor(e.target.value);
  saveData();
});

swatchBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    applyBgColor(btn.dataset.color);
    saveData();
  });
});

todoBox.addEventListener('dblclick', (e) => {
  if (e.target.closest('.todo-row') || e.target.closest('.inline-creator')) return;
  openCreator();
});

function openCreator() {
  emptyGuide.style.display = 'none';
  inlineCreator.classList.remove('hidden');

  if (currentTab === 'timed') {
    newTimeInput.classList.remove('hidden');
  } else {
    newTimeInput.classList.add('hidden');
  }

  newTextInput.value = '';
  newTextInput.focus();
}

function closeCreator() {
  inlineCreator.classList.add('hidden');
  newTextInput.value = '';
  newTimeInput.value = '';
  renderList();
}

function addTodoFromCreator() {
  const text = newTextInput.value.trim();
  if (!text) {
    closeCreator();
    return;
  }

  todos.push({
    id: Date.now() + Math.random(),
    text: text,
    category: currentTab,
    deadline: currentTab === 'timed' ? newTimeInput.value : '',
    done: false
  });

  saveAndRender();
  openCreator();

  setTimeout(() => {
    newTextInput.value = '';
    newTimeInput.value = '';
    newTextInput.focus();
  }, 0);
}

newTextInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addTodoFromCreator();
  } else if (e.key === 'Escape') {
    closeCreator();
  }
});

newTimeInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    newTextInput.focus();
  } else if (e.key === 'Escape') {
    closeCreator();
  }
});

document.addEventListener('click', (e) => {
  if (inlineCreator.classList.contains('hidden')) return;
  if (inlineCreator.contains(e.target)) return;

  if (newTextInput.value.trim()) {
    addTodoFromCreator();
  }
  closeCreator();
});

function startRowEdit(spanEl, item) {
  const inputEl = document.createElement('input');
  inputEl.type = 'text';
  inputEl.className = 'edit-inline-input';
  inputEl.value = item.text;

  spanEl.replaceWith(inputEl);
  inputEl.focus();

  const saveEdit = () => {
    const trimmed = inputEl.value.trim();
    if (trimmed) {
      item.text = trimmed;
    }
    saveAndRender();
  };

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') renderList();
  });

  inputEl.addEventListener('blur', saveEdit);
}

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentTab = btn.dataset.tab;
    closeCreator();
  });
});

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, match => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[match]));
}

setInterval(() => {
  updateDateAndWeekday();
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.date !== getTodayKey()) {
        loadAndCheckDate();
      }
    } catch (e) {
      loadAndCheckDate();
    }
  }
  updateCountsAndAlerts();
  renderList();
}, 10000);

updateDateAndWeekday();
loadAndCheckDate();
updateCountsAndAlerts();
renderList();