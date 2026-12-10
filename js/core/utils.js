/**
 * Utilitários compartilhados de DOM, apresentação e notificações.
 */
const byId = (id) => document.getElementById(id);
let toastTimer;

/** Escapa texto não confiável antes de inseri-lo em uma string HTML. */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

/** Formata um valor numérico como moeda brasileira. */
export function formatCurrency(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Formata uma data ISO (AAAA-MM-DD) como data brasileira. */
export function formatDate(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  });
}

/** Converte minutos desde meia-noite para HH:MM. */
export function formatTime(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Gera AAAA-MM-DD considerando o fuso local do navegador. */
export function dateToLocalString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Exibe uma notificação temporária na interface. */
export function showToast(message) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 3200);
}
