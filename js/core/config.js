/**
 * Configuração central do protótipo: catálogo, expediente e nomes persistidos.
 */
export const SERVICES = [
  { id: 'nevou', name: 'Nevou', price: 180, duration: 75 },
  { id: 'luzes', name: 'Luzes', price: 120, duration: 75 },
  { id: 'cabelo', name: 'Cabelo', price: 30, duration: 30 },
  { id: 'barba', name: 'Barba', price: 25, duration: 30 },
  { id: 'cavanhaque', name: 'Cavanhaque', price: 20, duration: 15 },
  { id: 'sobrancelha', name: 'Sobrancelha', price: 10, duration: 5 }
];

export const STORAGE_KEYS = {
  appointments: 'pducorte.appointments',
  gallery: 'pducorte.gallery',
  stock: 'pducorte.stock',
  transactions: 'pducorte.transactions',
  ownerCredentials: 'pducorte.ownerCredentials'
};

export const PASSWORD_HASH_ITERATIONS = 150000;

export const WEEKDAYS = {
  1: { start: 13 * 60 + 30, end: 18 * 60 },
  3: { start: 13 * 60 + 30, end: 18 * 60 },
  4: { start: 13 * 60 + 30, end: 22 * 60 },
  5: { start: 13 * 60 + 30, end: 22 * 60 },
  6: { start: 13 * 60 + 30, end: 18 * 60 }
};

export const WEEKDAY_NAMES = {
  1: 'Segunda-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado'
};
