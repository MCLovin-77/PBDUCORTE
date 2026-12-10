/**
 * Geração do conteúdo das abas do painel do proprietário.
 */
import { SERVICES } from '../../core/config.js';
import { escapeHtml, formatCurrency, formatDate, dateToLocalString } from '../../core/utils.js';
import { appointmentTime, upcomingAppointments, serviceById } from '../booking.js';
import { state } from '../../state.js';

/** Gera as linhas da agenda, incluindo ações disponíveis para cada estado. */
function appointmentRows(list) {
  if (!list.length) return '<div class="admin-empty">Nenhum agendamento por aqui ainda.</div>';
  return `<div class="admin-list">${list.map((item) => {
    const service = serviceById(item.serviceId);
    const dateLabel = `${formatDate(item.date)} • ${appointmentTime(item)}`;
    const actions = item.status === 'scheduled'
      ? `<button class="admin-button" data-action="reschedule" data-id="${item.id}">Remarcar</button>
         <a class="admin-button" href="https://wa.me/${item.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Oi, ${item.name}! Lembrando do seu horário na PBDUCORTE em ${formatDate(item.date)} às ${appointmentTime(item)}.`)}" target="_blank" rel="noopener">WhatsApp</a>
         <button class="admin-button" data-action="complete" data-id="${item.id}">Concluir</button>
         <button class="admin-button danger" data-action="cancel" data-id="${item.id}">Cancelar</button>`
      : `<span class="admin-row-meta">${item.status === 'completed' ? 'Concluído' : 'Cancelado'}</span>`;
    return `<article class="admin-row">
      <div class="admin-row-main"><strong>${escapeHtml(item.name)} — ${escapeHtml(service?.name || 'Serviço')}</strong><span>${dateLabel} · ${formatCurrency(service?.price)} · ${escapeHtml(item.phone)}</span></div>
      <div class="admin-row-actions">${actions}</div>
    </article>`;
  }).join('')}</div>`;
}

/** Seleciona transações realizadas no mês e ano atuais. */
function thisMonthTransactions() {
  const now = new Date();
  return state.transactions.filter((item) => {
    const date = new Date(item.date);
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  });
}

function renderOverview() {
  const today = dateToLocalString(new Date());
  const todayBookings = state.appointments.filter((item) => item.date === today && item.status === 'scheduled');
  const monthTotal = thisMonthTransactions().filter((item) => item.type === 'income').reduce((total, item) => total + item.amount, 0);
  return `<div class="admin-kpis">
    <div class="kpi"><span>Agenda de hoje</span><strong>${todayBookings.length}</strong></div>
    <div class="kpi"><span>Próximos horários</span><strong>${upcomingAppointments().length}</strong></div>
    <div class="kpi"><span>Entradas no mês</span><strong>${formatCurrency(monthTotal)}</strong></div>
    <div class="kpi"><span>Produtos cadastrados</span><strong>${state.stock.length}</strong></div>
  </div>
  <div class="admin-section-title"><h3>Próximos agendamentos</h3><button class="admin-button" data-go-tab="agenda">Ver agenda</button></div>
  ${appointmentRows(upcomingAppointments().slice(0, 5))}`;
}

function renderAgenda() {
  return `<div class="admin-section-title"><h3>Agenda completa</h3><span class="admin-row-meta">Ordenada por data e horário</span></div>${appointmentRows(
    state.appointments.slice().sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start)
  )}`;
}

function renderGalleryAdmin() {
  const entries = state.gallery.length ? `<div class="admin-gallery">${state.gallery.map((item) => `
    <article class="admin-gallery-item"><img src="${item.image}" alt="${escapeHtml(item.caption || 'Foto da galeria')}">
      <button class="admin-button danger" type="button" data-action="delete-gallery" data-id="${item.id}">Remover foto</button></article>`).join('')}</div>`
    : '<div class="admin-empty">Você ainda não adicionou fotos à galeria.</div>';
  return `<div class="admin-section-title"><h3>Fotos dos trabalhos</h3></div>
    <form class="admin-form" id="gallery-form">
      <label>Foto (máx. 1,5 MB)<input type="file" name="photo" accept="image/*" required></label>
      <label>Legenda<input name="caption" maxlength="50" placeholder="Ex.: Degradê na régua"></label>
      <button type="submit">Adicionar à galeria</button>
    </form>${entries}`;
}

function renderStock() {
  const rows = state.stock.length ? `<div class="admin-list">${state.stock.map((item) => `
    <article class="admin-row"><div class="admin-row-main"><strong>${escapeHtml(item.name)}</strong><span>Quantidade: ${item.quantity} · ${formatCurrency(item.price)} por unidade</span></div>
      <div class="admin-row-actions"><button class="admin-button" data-action="stock-minus" data-id="${item.id}">− 1</button><button class="admin-button" data-action="stock-plus" data-id="${item.id}">+ 1</button><button class="admin-button danger" data-action="stock-delete" data-id="${item.id}">Excluir</button></div></article>`).join('')}</div>`
    : '<div class="admin-empty">Nenhum produto cadastrado.</div>';
  return `<div class="admin-section-title"><h3>Produtos e materiais</h3><span class="admin-row-meta">Controle simples de quantidade</span></div>
    <form class="admin-form" id="stock-form">
      <label>Produto<input name="name" maxlength="50" placeholder="Ex.: Pomada modeladora" required></label>
      <label>Quantidade<input name="quantity" type="number" min="0" step="1" value="1" required></label>
      <label>Preço unitário<input name="price" type="number" min="0" step="0.01" value="0" required></label>
      <button type="submit">Adicionar produto</button>
    </form>${rows}`;
}

function renderCash() {
  const recent = state.transactions.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const rows = recent.length ? `<div class="admin-list">${recent.map((item) => `
    <article class="admin-row"><div class="admin-row-main"><strong>${escapeHtml(item.description)}</strong><span>${formatDate(item.date)} · ${escapeHtml(item.method || 'Outro')} · ${item.type === 'income' ? 'Entrada' : 'Saída'}</span></div>
      <span class="admin-row-meta">${item.type === 'income' ? '+' : '−'} ${formatCurrency(item.amount)}</span></article>`).join('')}</div>`
    : '<div class="admin-empty">Nenhuma movimentação registrada.</div>';
  return `<div class="admin-section-title"><h3>Movimentações</h3><span class="admin-row-meta">Registre vendas ou despesas</span></div>
    <form class="admin-form" id="cash-form">
      <label>Descrição<input name="description" maxlength="60" placeholder="Ex.: Venda de produto" required></label>
      <label>Valor (R$)<input name="amount" type="number" min="0.01" step="0.01" required></label>
      <label>Tipo<select name="type"><option value="income">Entrada</option><option value="expense">Saída</option></select></label>
      <label>Pagamento<select name="method"><option>Pix</option><option>Débito</option><option>Dinheiro</option><option>Outro</option></select></label>
      <button type="submit">Registrar</button>
    </form>${rows}`;
}

function renderReports() {
  const completed = state.appointments.filter((item) => item.status === 'completed');
  const byService = SERVICES.map((service) => ({
    service,
    count: completed.filter((item) => item.serviceId === service.id).length
  })).sort((a, b) => b.count - a.count);
  const maximum = Math.max(1, ...byService.map((item) => item.count));
  const monthEntries = thisMonthTransactions().filter((item) => item.type === 'income');
  const monthExits = thisMonthTransactions().filter((item) => item.type === 'expense');
  const balance = monthEntries.reduce((total, item) => total + item.amount, 0) - monthExits.reduce((total, item) => total + item.amount, 0);
  return `<div class="admin-kpis">
    <div class="kpi"><span>Atendimentos concluídos</span><strong>${completed.length}</strong></div>
    <div class="kpi"><span>Entradas deste mês</span><strong>${formatCurrency(monthEntries.reduce((sum, item) => sum + item.amount, 0))}</strong></div>
    <div class="kpi"><span>Despesas deste mês</span><strong>${formatCurrency(monthExits.reduce((sum, item) => sum + item.amount, 0))}</strong></div>
    <div class="kpi"><span>Saldo registrado no mês</span><strong>${formatCurrency(balance)}</strong></div>
  </div>
  <div class="admin-section-title"><h3>Serviços mais realizados</h3></div>
  ${byService.map(({ service, count }) => `<div class="report-bar"><span>${escapeHtml(service.name)} (${count})</span><div class="report-track"><div class="report-fill" style="width:${count / maximum * 100}%"></div></div></div>`).join('')}
  <p class="prototype-notice">Os números consideram apenas movimentações e atendimentos registrados neste protótipo.</p>`;
}

function renderSecurity() {
  return `<div class="admin-section-title"><h3>Senha do proprietário</h3></div>
    <p class="muted">Atualize a senha deste navegador. Use pelo menos 6 caracteres; a senha não é sincronizada com outros dispositivos.</p>
    <form class="admin-form" id="owner-change-password-form">
      <label>Senha atual<input name="currentPassword" type="password" autocomplete="current-password" required></label>
      <label>Nova senha (mínimo de 6 caracteres)<input name="password" type="password" minlength="6" autocomplete="new-password" required></label>
      <label>Confirme a nova senha<input name="confirmation" type="password" minlength="6" autocomplete="new-password" required></label>
      <button type="submit">Alterar senha</button>
      <p class="auth-error" id="auth-error" role="alert"></p>
    </form>`;
}

const ADMIN_RENDERERS = {
  overview: renderOverview,
  agenda: renderAgenda,
  gallery: renderGalleryAdmin,
  stock: renderStock,
  cash: renderCash,
  reports: renderReports,
  security: renderSecurity
};

/** Renderiza o corpo HTML associado à aba administrativa solicitada. */
export function renderAdminTabContent(tab) {
  return ADMIN_RENDERERS[tab]();
}
