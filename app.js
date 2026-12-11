const form = document.getElementById('add-form');
const input = document.getElementById('item-input');
const addBtn = document.getElementById('add-btn');
const checklist = document.getElementById('checklist');
const counter = document.getElementById('counter');
const emptyMsg = document.getElementById('empty-msg');
const errorMsg = document.getElementById('error-msg');
const filterButtons = document.querySelectorAll('.filter-btn');

const TABLE = 'items';
const COLUMNS = 'id, text, done';
const MAX_LENGTH = 140;

let db = null;
let items = [];
let activeFilter = 'all';
let loaded = false;
let errorTimer = null;

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove('hidden');
  clearTimeout(errorTimer);
  errorTimer = setTimeout(() => errorMsg.classList.add('hidden'), 6000);
}

function render() {
  const doneCount = items.filter((item) => item.done).length;
  counter.textContent = `${doneCount} de ${items.length} feitos`;

  const visible = items.filter((item) => {
    if (activeFilter === 'pending') return !item.done;
    if (activeFilter === 'done') return item.done;
    return true;
  });

  checklist.innerHTML = '';
  emptyMsg.classList.toggle('hidden', visible.length > 0);
  if (!loaded) {
    emptyMsg.textContent = 'Carregando a lista...';
  } else if (items.length > 0 && visible.length === 0) {
    emptyMsg.textContent = 'Nenhum item nesse filtro.';
  } else {
    emptyMsg.textContent = 'A lista está vazia. Escrevam a primeira ideia acima ✨';
  }

  visible.forEach((item) => {
    const li = document.createElement('li');
    li.className = `item ${item.done ? 'done' : ''}`;

    const label = document.createElement('label');
    label.className = 'item-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'item-checkbox';
    checkbox.checked = item.done;
    checkbox.addEventListener('change', () => toggleItem(item.id, checkbox.checked));

    const span = document.createElement('span');
    span.className = 'item-text';
    span.textContent = item.text;

    label.appendChild(checkbox);
    label.appendChild(span);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'delete-btn';
    delBtn.title = 'Remover item';
    delBtn.setAttribute('aria-label', `Remover "${item.text}"`);
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', () => removeItem(item.id, delBtn));

    li.appendChild(label);
    li.appendChild(delBtn);
    checklist.appendChild(li);
  });
}

async function loadItems() {
  const { data, error } = await db
    .from(TABLE)
    .select(COLUMNS)
    .order('created_at', { ascending: false });

  if (error) {
    console.error(error);
    emptyMsg.textContent = 'Não foi possível carregar a lista. Verifique a internet e recarregue a página.';
    showError('Erro ao falar com o Supabase.');
    return;
  }

  items = data;
  loaded = true;
  render();
}

async function addItem(text) {
  const { data, error } = await db.from(TABLE).insert({ text }).select(COLUMNS).single();
  if (error) throw error;
  items.unshift(data);
  render();
}

async function toggleItem(id, done) {
  const { data, error } = await db
    .from(TABLE)
    .update({ done })
    .eq('id', id)
    .select(COLUMNS)
    .maybeSingle();

  if (error) {
    console.error(error);
    showError('Não foi possível salvar. Tente de novo.');
    render(); // volta a caixinha para o estado salvo
    return;
  }
  if (!data) {
    showError('Esse item não existe mais. A lista foi atualizada.');
    await loadItems();
    return;
  }

  items = items.map((item) => (item.id === id ? data : item));
  render();
}

async function removeItem(id, button) {
  button.disabled = true;
  const { error } = await db.from(TABLE).delete().eq('id', id);
  if (error) {
    console.error(error);
    button.disabled = false;
    showError('Não foi possível remover. Tente de novo.');
    return;
  }
  items = items.filter((item) => item.id !== id);
  render();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = input.value.trim().slice(0, MAX_LENGTH);
  if (!text || !db) return;

  addBtn.disabled = true;
  try {
    await addItem(text);
    input.value = '';
  } catch (err) {
    console.error(err);
    showError('Não foi possível adicionar. O texto continua no campo; tente de novo.');
  } finally {
    addBtn.disabled = false;
    input.focus();
  }
});

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter;
    filterButtons.forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-pressed', String(isActive));
    });
    render();
  });
});

function start() {
  const config = window.APP_CONFIG;
  if (!window.supabase || !config) {
    emptyMsg.textContent = 'Não foi possível carregar o Supabase. Verifique a internet e recarregue a página.';
    addBtn.disabled = true;
    return;
  }
  db = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
  loadItems();
}

start();
