const form = document.getElementById('add-form');
const input = document.getElementById('item-input');
const addBtn = document.getElementById('add-btn');
const checklist = document.getElementById('checklist');
const counter = document.getElementById('counter');
const emptyMsg = document.getElementById('empty-msg');
const errorMsg = document.getElementById('error-msg');
const filterButtons = document.querySelectorAll('.filter-btn');
const loginView = document.getElementById('login-view');
const appView = document.getElementById('app-view');
const loginForm = document.getElementById('login-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');
const userEmail = document.getElementById('user-email');

const TABLE = 'items';
const COLUMNS = 'id, text, done';
const MAX_LENGTH = 140;

let db = null;
let items = [];
let activeFilter = 'all';
let loaded = false;
let errorTimer = null;
let editingId = null; // item que está sendo editado
let editDraft = ''; // texto digitado na edição (sobrevive a re-renderizações)
let focusEditOnRender = false;
let currentUserId = null;

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove('hidden');
  clearTimeout(errorTimer);
  errorTimer = setTimeout(() => errorMsg.classList.add('hidden'), 6000);
}

function hideError() {
  clearTimeout(errorTimer);
  errorMsg.classList.add('hidden');
}

// Traduz erros do Supabase para mensagens simples.
function friendlyError(error, fallback) {
  if (error && (error.code === '42501' || error.status === 401 || error.status === 403)) {
    return 'Sua conta não tem permissão para mexer nesta lista.';
  }
  return fallback;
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

    if (item.id === editingId) {
      li.classList.add('editing');
      li.appendChild(buildEditForm(item));
      checklist.appendChild(li);
      return;
    }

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

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'icon-btn edit-btn';
    editBtn.title = 'Editar item';
    editBtn.setAttribute('aria-label', `Editar "${item.text}"`);
    editBtn.textContent = '✎';
    editBtn.addEventListener('click', () => startEdit(item));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn delete-btn';
    delBtn.title = 'Remover item';
    delBtn.setAttribute('aria-label', `Remover "${item.text}"`);
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', () => removeItem(item.id, delBtn));

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    li.appendChild(label);
    li.appendChild(actions);
    checklist.appendChild(li);
  });

  const editInput = checklist.querySelector('.edit-input');
  if (editInput && focusEditOnRender) {
    focusEditOnRender = false;
    editInput.focus();
    editInput.setSelectionRange(editInput.value.length, editInput.value.length);
  }
}

function buildEditForm(item) {
  const editForm = document.createElement('form');
  editForm.className = 'edit-form';

  const field = document.createElement('input');
  field.type = 'text';
  field.className = 'edit-input';
  field.maxLength = MAX_LENGTH;
  field.value = editDraft;
  field.setAttribute('aria-label', 'Editar texto do item');
  field.addEventListener('input', () => {
    editDraft = field.value;
  });
  field.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    }
  });

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'btn-small btn-save';
  saveBtn.textContent = 'Salvar';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-small btn-cancel';
  cancelBtn.textContent = 'Cancelar';
  cancelBtn.addEventListener('click', cancelEdit);

  editForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveEdit(item.id, field, saveBtn);
  });

  editForm.appendChild(field);
  editForm.appendChild(saveBtn);
  editForm.appendChild(cancelBtn);
  return editForm;
}

function startEdit(item) {
  editingId = item.id;
  editDraft = item.text;
  focusEditOnRender = true;
  render();
}

function cancelEdit() {
  editingId = null;
  editDraft = '';
  render();
}

async function saveEdit(id, field, saveBtn) {
  const text = field.value.trim().slice(0, MAX_LENGTH);
  const current = items.find((item) => item.id === id);

  if (!text) {
    showError('O texto não pode ficar vazio. Para tirar o item, use o ✕.');
    field.focus();
    return;
  }
  if (current && text === current.text) {
    cancelEdit();
    return;
  }

  saveBtn.disabled = true;
  field.disabled = true;
  const { data, error } = await db
    .from(TABLE)
    .update({ text })
    .eq('id', id)
    .select(COLUMNS)
    .maybeSingle();

  if (error) {
    console.error(error);
    showError(friendlyError(error, 'Não foi possível salvar a edição. Tente de novo.'));
    saveBtn.disabled = false;
    field.disabled = false;
    field.focus();
    return;
  }

  editingId = null;
  editDraft = '';

  if (!data) {
    showError('Esse item não existe mais. A lista foi atualizada.');
    await loadItems();
    return;
  }

  items = items.map((item) => (item.id === id ? data : item));
  render();
}

async function loadItems() {
  const { data, error } = await db
    .from(TABLE)
    .select(COLUMNS)
    .order('created_at', { ascending: false });

  if (error) {
    console.error(error);
    emptyMsg.textContent = 'Não foi possível carregar a lista. Verifique a internet e recarregue a página.';
    showError(friendlyError(error, 'Erro ao falar com o Supabase.'));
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
    showError(friendlyError(error, 'Não foi possível salvar. Tente de novo.'));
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
    showError(friendlyError(error, 'Não foi possível remover. Tente de novo.'));
    return;
  }
  items = items.filter((item) => item.id !== id);
  if (editingId === id) {
    editingId = null;
    editDraft = '';
  }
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
    showError(friendlyError(err, 'Não foi possível adicionar. O texto continua no campo; tente de novo.'));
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

// ---------- Login ----------

function showLogin() {
  currentUserId = null;
  items = [];
  loaded = false;
  editingId = null;
  editDraft = '';
  checklist.innerHTML = '';
  appView.classList.add('hidden');
  loginView.classList.remove('hidden');
  loginBtn.disabled = false;
  loginEmail.focus();
}

function showApp(session) {
  loginView.classList.add('hidden');
  appView.classList.remove('hidden');
  userEmail.textContent = session.user.email || '';

  // Só recarrega a lista quando muda a pessoa logada (evita recarregar a cada renovação do token).
  if (session.user.id !== currentUserId) {
    currentUserId = session.user.id;
    loaded = false;
    render();
    loadItems();
  }
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = loginEmail.value.trim();
  const password = loginPassword.value;
  if (!email || !password || !db) return;

  loginBtn.disabled = true;
  hideError();
  const { error } = await db.auth.signInWithPassword({ email, password });
  loginPassword.value = '';
  if (error) {
    console.error(error);
    loginBtn.disabled = false;
    showError(
      error.status === 400 || error.code === 'invalid_credentials'
        ? 'E-mail ou senha incorretos.'
        : 'Não foi possível entrar agora. Verifique a internet e tente de novo.'
    );
    loginPassword.focus();
  }
  // Se deu certo, o onAuthStateChange abaixo mostra a lista.
});

logoutBtn.addEventListener('click', async () => {
  logoutBtn.disabled = true;
  await db.auth.signOut();
  logoutBtn.disabled = false;
});

function start() {
  const config = window.APP_CONFIG;
  if (!window.supabase || !config) {
    loginView.classList.remove('hidden');
    loginBtn.disabled = true;
    showError('Não foi possível carregar o Supabase. Verifique a internet e recarregue a página.');
    return;
  }
  db = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);

  // Dispara ao abrir a página (sessão lembrada), ao entrar e ao sair.
  db.auth.onAuthStateChange((_event, session) => {
    // setTimeout evita chamar o Supabase de dentro do próprio aviso de login.
    setTimeout(() => (session ? showApp(session) : showLogin()), 0);
  });
}

start();
