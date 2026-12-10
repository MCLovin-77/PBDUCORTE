/**
 * Estado compartilhado da aplicação, inicializado a partir do localStorage.
 */
import { STORAGE_KEYS } from './core/config.js';
import { loadData } from './core/storage.js';

export const state = {
  appointments: loadData(STORAGE_KEYS.appointments, []),
  gallery: loadData(STORAGE_KEYS.gallery, []),
  stock: loadData(STORAGE_KEYS.stock, []),
  transactions: loadData(STORAGE_KEYS.transactions, []),
  ownerCredentials: loadData(STORAGE_KEYS.ownerCredentials, null),
  isOwnerAuthenticated: false
};
