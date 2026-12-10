/**
 * Ponto de entrada: inicializa cada funcionalidade da página.
 */
import { renderServices, initBookingForm } from './features/booking.js';
import { renderGallery } from './features/gallery.js';
import { initAdmin } from './features/admin/index.js';
import { initMobileMenu } from './features/mobile-menu.js';

/** Inicializa conteúdo público, formulários, painel e navegação. */
function init() {
  renderServices();
  renderGallery();
  initBookingForm();
  initAdmin();
  initMobileMenu();
  document.getElementById('current-year').textContent = String(new Date().getFullYear());
}

init();
