/**
 * Leitura e gravação do armazenamento local do navegador.
 */
import { showToast } from './utils.js';

/** Carrega JSON do localStorage ou devolve o valor padrão em caso de ausência/erro. */
export function loadData(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch (error) {
    console.error(`Não foi possível carregar ${key}.`, error);
    return fallback;
  }
}

/** Salva JSON no localStorage; informa a falha ao usuário e ao console. */
export function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Não foi possível salvar ${key}.`, error);
    showToast('Não foi possível salvar. O armazenamento do navegador pode estar cheio.');
    return false;
  }
}

/** Remove um item do localStorage e informa a falha ao usuário e ao console. */
export function removeData(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Não foi possível remover ${key}.`, error);
    showToast('Não foi possível remover os dados salvos neste navegador.');
    return false;
  }
}
