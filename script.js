// ToDoの追加・完了・削除・カテゴリー別表示・カレンダー
// データはこのブラウザ内のlocalStorageに保存します。

const STORAGE_KEY = 'class-todo-items-v1';

const categories = ['テスト', '小テスト', '課題', '部活', 'その他'];

const categoryClasses = {
  'テスト': 'test',
  '小テスト': 'quiz',
  '課題': 'assignment',
  '部活': 'club',
  'その他': 'other'
};

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const categoryInput = document.getElementById('todo-category');
const dateInput = document.getElementById('todo-date');
const categoryFilter = document.getElementById('category-filter');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');
const notice = document.getElementById('deadline-notice');

const calendarGrid = document.getElementById('calendar-grid');
const calendarMonth = document.getElementById('calendar-month');
const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');

let todos = loadTodos();
let currentDate = new Date();

currentDate = new Date(
  currentDate.getFullYear(),
  currentDate.getMonth(),
  1
);

renderAll();

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return;

  const category = categoryInput.value;
  const dueDate = dateInput.value;

  todos.push({
    id: createId(),
    text,
    completed: false,
    category: categories.includes(category) ? category : 'その他',
    dueDate
  });

  input.value = '';
  dateInput.value = '';

  saveAndRender();
  input.focus();
});

categoryFilter.addEventListener('change', () => {
  render();
  renderCalendar();
});

prevMonthButton.addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
});

nextMonthButton.addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
});

function createId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString() + Math.random().toString(16).slice(2);
}

function loadTodos() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

    if (!Array.isArray(stored)) return [];

    // 以前のToDoデータにも対応する
    return stored.map(todo => ({
      ...todo,
      category: categories.includes(todo.category)
        ? todo.category
        : 'その他',
      dueDate: todo.dueDate || ''
    }));
  } catch {
    return [];
  }
}

function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  renderAll();
}

function renderAll() {
  render();
  renderNotice();
  renderCalendar();
}

function render() {
  list.replaceChildren();

  const selectedCategory = categoryFilter.value;

  const filteredTodos = todos.filter(todo => {
    return selectedCategory === 'すべて' ||
      todo.category === selectedCategory;
  });

  for (const todo of filteredTodos) {
    const item = document.createElement('li');
    item.className = 'todo-item' + (todo.completed ? ' completed' : '');

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = Boolean(todo.completed);
    check.setAttribute('aria-label', todo.text + 'を完了にする');

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    const content = document.createElement('div');
    content.className = 'todo-content';

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const info = document.createElement('div');
    info.className = 'todo-info';

    const category = document.createElement('span');
    category.className = 'category-label ' +
      categoryClasses[todo.category];
    category.textContent = todo.category;

    info.append(category);

    if (todo.dueDate) {
      const date = document.createElement('span');
      date.className = 'todo-date-label';
      date.textContent = '期限：' + todo.dueDate;
      info.append(date);
    }

    content.append(text, info);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';
    deleteButton.setAttribute('aria-label', todo.text + 'を削除');

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(item => item.id !== todo.id);
      saveAndRender();
    });

    item.append(check, content, deleteButton);
    list.append(item);
  }

  emptyMessage.hidden = filteredTodos.length > 0;
}

function renderNotice() {
  const today = getDateString(new Date());

  const upcomingTodos = todos.filter(todo => {
    if (!todo.dueDate || todo.completed) return false;

    const days = getDaysUntil(todo.dueDate);
    return days <= 3;
  });

  notice.replaceChildren();

  if (upcomingTodos.length === 0) {
    notice.hidden = true;
    return;
  }

  notice.hidden = false;

  const heading = document.createElement('strong');
  heading.textContent = '期限が近いToDoがあります';
  notice.append(heading);

  const ul = document.createElement('ul');

  upcomingTodos.forEach(todo => {
    const li = document.createElement('li');
    const days = getDaysUntil(todo.dueDate);

    let message = '';
    if (days < 0) {
      message = '期限切れ';
    } else if (days === 0) {
      message = '今日まで';
    } else {
      message = 'あと' + days + '日';
    }

    li.textContent = `${todo.text}（${todo.category}・${message}）`;
    ul.append(li);
  });

  notice.append(ul);
}

function getDaysUntil(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(dateString + 'T00:00:00');
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

function getDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function renderCalendar() {
  calendarGrid.replaceChildren();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  calendarMonth.textContent = `${year}年${month + 1}月`;

  const firstDay = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();

  const selectedCategory = categoryFilter.value;

  // 月初の曜日分の空欄
  for (let i = 0; i < firstDay; i++) {
    const blank = document.createElement('div');
    blank.className = 'calendar-day blank';
    calendarGrid.append(blank);
  }

  for (let day = 1; day <= lastDate; day++) {
    const dateString = getDateString(new Date(year, month, day));

    const dayCell = document.createElement('div');
    dayCell.className = 'calendar-day';

    const todayString = getDateString(new Date());
    if (dateString === todayString) {
      dayCell.classList.add('today');
    }

    const number = document.createElement('span');
    number.className = 'day-number';
    number.textContent = day;
    dayCell.append(number);

    // その日に期限があるToDoを取得
    const dayTodos = todos.filter(todo => {
      return todo.dueDate === dateString &&
        (selectedCategory === 'すべて' ||
          todo.category === selectedCategory);
    });

    // 同じカテゴリーのマークは1つだけ表示
    const dayCategories = [...new Set(
      dayTodos.map(todo => todo.category)
    )];

    const markers = document.createElement('div');
    markers.className = 'calendar-markers';

    dayCategories.forEach(category => {
      const marker = document.createElement('span');
      marker.className = 'calendar-dot ' + categoryClasses[category];
      marker.title = category;
      markers.append(marker);
    });

    if (dayTodos.length > 0) {
      dayCell.title = dayTodos.map(todo => {
        return `${todo.category}：${todo.text}`;
      }).join('\n');
    }

    dayCell.append(markers);
    calendarGrid.append(dayCell);
  }
}