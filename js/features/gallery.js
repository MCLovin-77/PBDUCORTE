/**
 * Renderização pública da galeria de trabalhos.
 */
import { escapeHtml } from '../core/utils.js';
import { state } from '../state.js';

/** Mostra fotos persistidas ou a mensagem de galeria vazia. */
export function renderGallery() {
  const container = document.getElementById('public-gallery');
  if (!state.gallery.length) {
    container.innerHTML = '<div class="gallery-empty">As fotos dos trabalhos feitos aparecerão aqui. Em breve, novidades na régua.</div>';
    return;
  }
  container.innerHTML = state.gallery.map((item) => `
    <article class="gallery-card">
      <img src="${item.image}" alt="${escapeHtml(item.caption || 'Trabalho da barbearia')}">
      <div class="gallery-caption">${escapeHtml(item.caption || 'PBDUCORTE Barbearia')}</div>
    </article>`).join('');
}
