/**
 * Autenticação demonstrativa, ações e formulários do painel do proprietário.
 */
import { PASSWORD_HASH_ITERATIONS, STORAGE_KEYS } from '../../core/config.js';
import { dateToLocalString, escapeHtml, formatDate, formatTime, showToast } from '../../core/utils.js';
import { removeData, saveData } from '../../core/storage.js';
import { state } from '../../state.js';
import { getAvailability, refreshBookingAvailability, serviceById } from '../booking.js';
import { renderGallery } from '../gallery.js';
import { renderAdminTabContent } from './views.js';

const byId = (id) => document.getElementById(id);

/** Codifica bytes como hexadecimal para persistir sal e hash de senha. */
function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Deriva um hash PBKDF2-SHA-256 da senha usando o sal e iterações configurados. */
async function hashOwnerPassword(password, salt, iterations) {
  if (!window.crypto?.subtle) {
    throw new Error('Web Crypto indisponível. Abra o protótipo por HTTPS ou em um servidor local.');
  }
  const key = await window.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const hash = await window.crypto.subtle.deriveBits({
    name: 'PBKDF2',
    salt: Uint8Array.from(salt.match(/.{2}/g), (byte) => Number.parseInt(byte, 16)),
    iterations,
    hash: 'SHA-256'
  }, key, 256);
  return bytesToHex(new Uint8Array(hash));
}

/** Mostra o formulário de criação ou validação de senha. */
function renderOwnerAuth(message) {
  const tabs = document.querySelector('.admin-tabs');
  const logoutButton = byId('logout-admin');
  tabs.hidden = true;
  logoutButton.hidden = true;
  const isSetup = !state.ownerCredentials;
  byId('admin-content').innerHTML = isSetup
    ? `<section class="auth-panel">
        <p class="eyebrow">PRIMEIRO ACESSO</p>
        <h3>Crie a senha do proprietário</h3>
        <p>Defina uma senha para abrir o painel neste navegador. Não existe senha padrão.</p>
        <form id="owner-setup-form">
          <label for="owner-password">Nova senha (mínimo de 6 caracteres)
            <input id="owner-password" name="password" type="password" minlength="6" autocomplete="new-password" required>
          </label>
          <label for="owner-password-confirm">Confirme a senha
            <input id="owner-password-confirm" name="confirmation" type="password" minlength="6" autocomplete="new-password" required>
          </label>
          <button class="button button-gold" type="submit">Criar senha e entrar</button>
          <p class="auth-error" id="auth-error" role="alert">${escapeHtml(message || '')}</p>
          <p class="auth-warning">Esta é uma trava demonstrativa no navegador, não uma proteção de produção. Use uma senha que não reutilize em outros serviços.</p>
        </form>
      </section>`
    : `<section class="auth-panel">
        <p class="eyebrow">ACESSO RESTRITO</p>
        <h3>Entrar como proprietário</h3>
        <p>Digite sua senha para acessar agenda, galeria, estoque e caixa.</p>
        <form id="owner-login-form">
          <label for="owner-password">Senha
            <input id="owner-password" name="password" type="password" autocomplete="current-password" required>
          </label>
          <button class="button button-gold" type="submit">Entrar no painel</button>
          <button class="button button-outline button-small" type="button" data-action="reset-owner-password">Remover senha salva</button>
          <p class="auth-error" id="auth-error" role="alert">${escapeHtml(message || '')}</p>
          <p class="auth-warning">A senha fica vinculada a este navegador. Como o protótipo não tem servidor, isso não substitui autenticação real.</p>
        </form>
      </section>`;
}

/** Renderiza o formulário de autenticação ou o conteúdo da aba ativa. */
function renderAdmin(tab) {
  if (!state.isOwnerAuthenticated) {
    renderOwnerAuth();
    return;
  }
  const activeTab = tab || document.querySelector('.admin-tabs button.active')?.dataset.adminTab || 'overview';
  document.querySelector('.admin-tabs').hidden = false;
  byId('logout-admin').hidden = false;
  document.querySelectorAll('.admin-tabs button').forEach((button) => {
    button.classList.toggle('active', button.dataset.adminTab === activeTab);
  });
  byId('admin-content').innerHTML = renderAdminTabContent(activeTab);
}

/** Cria credencial no primeiro acesso ou valida a senha já cadastrada. */
async function handleOwnerAuthSubmit(form) {
  const data = new FormData(form);
  const password = String(data.get('password'));
  const errorMessage = byId('auth-error');

  if (form.id === 'owner-change-password-form') {
    try {
      const currentHash = await hashOwnerPassword(
        String(data.get('currentPassword')),
        state.ownerCredentials.salt,
        state.ownerCredentials.iterations
      );
      if (currentHash !== state.ownerCredentials.hash) {
        errorMessage.textContent = 'A senha atual está incorreta.';
        form.reset();
        return;
      }
      if (password.length < 6) {
        errorMessage.textContent = 'A nova senha precisa ter pelo menos 6 caracteres.';
        return;
      }
      if (password !== data.get('confirmation')) {
        errorMessage.textContent = 'As novas senhas não coincidem.';
        return;
      }
      const salt = bytesToHex(window.crypto.getRandomValues(new Uint8Array(16)));
      const credentials = {
        salt,
        hash: await hashOwnerPassword(password, salt, PASSWORD_HASH_ITERATIONS),
        iterations: PASSWORD_HASH_ITERATIONS
      };
      if (!saveData(STORAGE_KEYS.ownerCredentials, credentials)) return;
      state.ownerCredentials = credentials;
      showToast('Senha alterada neste navegador.');
      renderAdmin('security');
    } catch (error) {
      console.error('Não foi possível alterar a senha do proprietário.', error);
      errorMessage.textContent = error.message || 'Não foi possível alterar a senha.';
    }
    return;
  }

  if (form.id === 'owner-setup-form') {
    if (password.length < 6) {
      errorMessage.textContent = 'A senha precisa ter pelo menos 6 caracteres.';
      return;
    }
    if (password !== data.get('confirmation')) {
      errorMessage.textContent = 'As senhas não coincidem.';
      return;
    }
    try {
      const salt = bytesToHex(window.crypto.getRandomValues(new Uint8Array(16)));
      const credentials = {
        salt,
        hash: await hashOwnerPassword(password, salt, PASSWORD_HASH_ITERATIONS),
        iterations: PASSWORD_HASH_ITERATIONS
      };
      if (!saveData(STORAGE_KEYS.ownerCredentials, credentials)) return;
      state.ownerCredentials = credentials;
      state.isOwnerAuthenticated = true;
      showToast('Senha criada. Painel desbloqueado neste navegador.');
      renderAdmin('overview');
    } catch (error) {
      console.error('Não foi possível configurar a senha do proprietário.', error);
      errorMessage.textContent = error.message || 'Não foi possível criar a senha.';
    }
    return;
  }

  try {
    const hash = await hashOwnerPassword(password, state.ownerCredentials.salt, state.ownerCredentials.iterations);
    if (hash !== state.ownerCredentials.hash) {
      errorMessage.textContent = 'Senha incorreta. Tente novamente.';
      form.reset();
      byId('owner-password').focus();
      return;
    }
    state.isOwnerAuthenticated = true;
    renderAdmin('overview');
  } catch (error) {
    console.error('Não foi possível validar a senha do proprietário.', error);
    errorMessage.textContent = error.message || 'Não foi possível validar a senha.';
  }
}

/** Marca atendimento como concluído e registra a respectiva entrada no caixa. */
function markAppointmentComplete(id) {
  const appointment = state.appointments.find((item) => item.id === id);
  if (!appointment) return;
  const method = window.prompt('Forma de pagamento: digite Pix, Débito ou Dinheiro.', 'Pix');
  if (!method) return;
  const normalizedMethod = ['pix', 'débito', 'debito', 'dinheiro'].find((item) => item === method.trim().toLowerCase());
  if (!normalizedMethod) {
    showToast('Forma inválida. Use Pix, Débito ou Dinheiro.');
    return;
  }
  const service = serviceById(appointment.serviceId);
  const transaction = {
    id: `${Date.now()}`, date: dateToLocalString(new Date()), type: 'income',
    description: `${service?.name || 'Serviço'} — ${appointment.name}`,
    amount: service?.price || 0,
    method: normalizedMethod === 'debito' ? 'Débito' : normalizedMethod[0].toUpperCase() + normalizedMethod.slice(1)
  };
  appointment.status = 'completed';
  state.transactions.push(transaction);
  if (!saveData(STORAGE_KEYS.appointments, state.appointments) || !saveData(STORAGE_KEYS.transactions, state.transactions)) return;
  showToast('Atendimento concluído e pagamento registrado no caixa.');
  renderAdmin();
}

/** Solicita uma data e horário livres e remarca o atendimento selecionado. */
function rescheduleAppointment(id) {
  const appointment = state.appointments.find((item) => item.id === id);
  const service = serviceById(appointment?.serviceId);
  if (!appointment || !service) return;
  const date = window.prompt('Nova data (AAAA-MM-DD):', appointment.date);
  if (!date) return;
  const parsedDate = new Date(`${date}T12:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || dateToLocalString(parsedDate) !== date || date < dateToLocalString(new Date())) {
    showToast('Informe uma data válida a partir de hoje, no formato AAAA-MM-DD.');
    return;
  }
  const slots = getAvailability(date, service.duration, id);
  if (!slots.length) {
    showToast('Não há horários disponíveis nessa data.');
    return;
  }
  const slotList = slots.map((slot) => formatTime(slot)).join(', ');
  const time = window.prompt(`Horários disponíveis: ${slotList}\nDigite o horário desejado (HH:MM):`, formatTime(slots[0]));
  if (!time) return;
  const [hours, minutes] = time.split(':').map(Number);
  const start = hours * 60 + minutes;
  if (!slots.includes(start)) {
    showToast('Esse horário não está disponível. Tente novamente.');
    return;
  }
  appointment.date = date;
  appointment.start = start;
  if (saveData(STORAGE_KEYS.appointments, state.appointments)) {
    showToast('Agendamento remarcado.');
    renderAdmin();
  }
}

/** Roteia cliques delegados nas ações de agenda, galeria e estoque. */
function handleAdminClick(event) {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.goTab) {
    renderAdmin(button.dataset.goTab);
    return;
  }
  const { action, id } = button.dataset;
  if (action === 'reset-owner-password') {
    if (window.confirm('Remover a senha do proprietário salva neste navegador? Será necessário criar uma nova senha no próximo acesso.')) {
      if (removeData(STORAGE_KEYS.ownerCredentials)) {
        state.ownerCredentials = null;
        state.isOwnerAuthenticated = false;
        renderAdmin();
        showToast('Senha removida. Crie uma nova senha para acessar o painel.');
      }
    }
    return;
  }
  if (action === 'complete') markAppointmentComplete(id);
  if (action === 'reschedule') rescheduleAppointment(id);
  if (action === 'cancel') {
    const appointment = state.appointments.find((item) => item.id === id);
    if (appointment && window.confirm(`Cancelar o horário de ${appointment.name}?`)) {
      appointment.status = 'cancelled';
      if (saveData(STORAGE_KEYS.appointments, state.appointments)) {
        renderAdmin();
        refreshBookingAvailability();
        showToast('Agendamento cancelado; horário liberado.');
      }
    }
  }
  if (action === 'delete-gallery') {
    state.gallery = state.gallery.filter((item) => item.id !== id);
    if (saveData(STORAGE_KEYS.gallery, state.gallery)) {
      renderAdmin('gallery');
      renderGallery();
      showToast('Foto removida da galeria.');
    }
  }
  if (action === 'stock-delete') {
    state.stock = state.stock.filter((item) => item.id !== id);
    if (saveData(STORAGE_KEYS.stock, state.stock)) renderAdmin('stock');
  }
  if (action === 'stock-plus' || action === 'stock-minus') {
    const item = state.stock.find((product) => product.id === id);
    if (item) {
      item.quantity = Math.max(0, item.quantity + (action === 'stock-plus' ? 1 : -1));
      if (saveData(STORAGE_KEYS.stock, state.stock)) renderAdmin('stock');
    }
  }
}

/** Processa formulários de senha, galeria, estoque e movimentações do caixa. */
function handleAdminSubmit(event) {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'owner-setup-form' || form.id === 'owner-login-form' || form.id === 'owner-change-password-form') {
    void handleOwnerAuthSubmit(form);
    return;
  }
  const data = new FormData(form);

  if (form.id === 'gallery-form') {
    const file = data.get('photo');
    if (!(file instanceof File) || !file.type.startsWith('image/')) {
      showToast('Selecione um arquivo de imagem.');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('A imagem deve ter no máximo 1,5 MB para ser salva neste navegador.');
      return;
    }
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      state.gallery.push({ id: `${Date.now()}`, image: reader.result, caption: String(data.get('caption')).trim() });
      if (saveData(STORAGE_KEYS.gallery, state.gallery)) {
        renderAdmin('gallery');
        renderGallery();
        showToast('Foto adicionada à galeria.');
      }
    });
    reader.addEventListener('error', () => showToast('Não foi possível ler essa imagem.'));
    reader.readAsDataURL(file);
  }

  if (form.id === 'stock-form') {
    const name = String(data.get('name')).trim();
    const quantity = Number(data.get('quantity'));
    const price = Number(data.get('price'));
    if (!name || !Number.isInteger(quantity) || quantity < 0 || !Number.isFinite(price) || price < 0) {
      showToast('Confira nome, quantidade e preço do produto.');
      return;
    }
    state.stock.push({ id: `${Date.now()}`, name, quantity, price });
    if (saveData(STORAGE_KEYS.stock, state.stock)) {
      renderAdmin('stock');
      showToast('Produto adicionado ao estoque.');
    }
  }

  if (form.id === 'cash-form') {
    const amount = Number(data.get('amount'));
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('Informe um valor válido.');
      return;
    }
    state.transactions.push({
      id: `${Date.now()}`, date: dateToLocalString(new Date()), type: data.get('type'),
      description: String(data.get('description')).trim(), amount, method: data.get('method')
    });
    if (saveData(STORAGE_KEYS.transactions, state.transactions)) {
      renderAdmin('cash');
      showToast('Movimentação registrada no caixa.');
    }
  }
}

/** Conecta o diálogo do painel, suas abas e eventos delegados. */
export function initAdmin() {
  const dialog = byId('admin-dialog');
  byId('open-admin').addEventListener('click', () => {
    state.isOwnerAuthenticated = false;
    dialog.showModal();
    renderAdmin();
  });
  byId('close-admin').addEventListener('click', () => dialog.close());
  byId('logout-admin').addEventListener('click', () => {
    state.isOwnerAuthenticated = false;
    renderAdmin();
  });
  dialog.addEventListener('close', () => {
    state.isOwnerAuthenticated = false;
    renderOwnerAuth();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.querySelector('.admin-tabs').addEventListener('click', (event) => {
    const button = event.target.closest('[data-admin-tab]');
    if (button) renderAdmin(button.dataset.adminTab);
  });
  byId('admin-content').addEventListener('click', handleAdminClick);
  byId('admin-content').addEventListener('submit', handleAdminSubmit);
}
