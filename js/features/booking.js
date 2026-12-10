/**
 * Catálogo, seleção de disponibilidade e criação de agendamentos.
 */
import { SERVICES, STORAGE_KEYS, WEEKDAYS } from '../core/config.js';
import { dateToLocalString, escapeHtml, formatCurrency, formatDate, formatTime, showToast } from '../core/utils.js';
import { saveData } from '../core/storage.js';
import { state } from '../state.js';

const byId = (id) => document.getElementById(id);

/** Busca um serviço pelo identificador persistido no agendamento. */
export function serviceById(id) {
  return SERVICES.find((service) => service.id === id);
}

/** Preenche os cartões de serviços e a lista do formulário de reserva. */
export function renderServices() {
  byId('service-list').innerHTML = SERVICES.map((service, index) => `
    <article class="service-card">
      <span class="service-number">0${index + 1} / SERVIÇO</span>
      <div><h3>${escapeHtml(service.name)}</h3>
        <div class="service-meta"><span>${service.duration} min</span><span class="service-price">${formatCurrency(service.price)}</span></div>
      </div>
    </article>`).join('');
  byId('booking-service').innerHTML = '<option value="">Selecione um serviço</option>' +
    SERVICES.map((service) => `<option value="${service.id}">${escapeHtml(service.name)} — ${formatCurrency(service.price)} (${service.duration} min)</option>`).join('');
}

/** Atualiza as próximas oito datas disponíveis para o dia da semana escolhido. */
function refreshDateOptions() {
  const weekdaySelect = byId('booking-weekday');
  const dateSelect = byId('booking-date');
  const weekday = Number(weekdaySelect.value);
  if (!weekday || !WEEKDAYS[weekday]) {
    dateSelect.disabled = true;
    dateSelect.innerHTML = '<option value="">Escolha primeiro o dia da semana</option>';
    return;
  }

  const today = new Date();
  const dates = [];
  for (let offset = 0; dates.length < 8 && offset < 60; offset += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);
    if (date.getDay() === weekday) dates.push(date);
  }
  dateSelect.disabled = false;
  dateSelect.innerHTML = '<option value="">Escolha uma data</option>' + dates.map((date) => {
    const value = dateToLocalString(date);
    const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }).format(date);
    return `<option value="${value}">${escapeHtml(label)}</option>`;
  }).join('');
}

/**
 * Lista inícios de horário livres, excluindo opcionalmente o agendamento em edição.
 */
export function getAvailability(dateString, duration, exceptId) {
  if (dateString < dateToLocalString(new Date())) return [];
  const date = new Date(`${dateString}T12:00:00`);
  const schedule = WEEKDAYS[date.getDay()];
  if (!schedule) return [];

  const now = new Date();
  const isToday = dateString === dateToLocalString(now);
  const busy = state.appointments
    .filter((appointment) => appointment.date === dateString && appointment.status !== 'cancelled' && appointment.id !== exceptId)
    .map((appointment) => {
      const start = appointment.start;
      const service = serviceById(appointment.serviceId);
      return { start, end: start + (service ? service.duration : appointment.duration) };
    });

  const slots = [];
  for (let start = schedule.start; start + duration <= schedule.end; start += 30) {
    if (isToday && start <= now.getHours() * 60 + now.getMinutes()) continue;
    const end = start + duration;
    if (!busy.some((slot) => start < slot.end && end > slot.start)) slots.push(start);
  }
  return slots;
}

/** Atualiza opções e mensagens dos horários segundo serviço, data e expediente. */
function refreshTimeOptions() {
  const service = serviceById(byId('booking-service').value);
  const date = byId('booking-date').value;
  const weekday = Number(byId('booking-weekday').value);
  const timeSelect = byId('booking-time');
  const message = byId('availability-message');
  if (!weekday || !date) {
    timeSelect.innerHTML = '<option value="">Escolha o dia e a data primeiro</option>';
    message.textContent = 'Escolha o serviço, o dia da semana e uma data para ver os horários.';
    return;
  }
  if (new Date(`${date}T12:00:00`).getDay() !== weekday) {
    timeSelect.innerHTML = '<option value="">Escolha uma data do dia selecionado</option>';
    message.textContent = 'A data precisa corresponder ao dia da semana escolhido.';
    return;
  }
  if (!service) {
    timeSelect.innerHTML = '<option value="">Escolha um serviço primeiro</option>';
    message.textContent = 'Agora escolha o serviço para consultar os horários disponíveis.';
    return;
  }

  const slots = getAvailability(date, service.duration);
  if (!WEEKDAYS[new Date(`${date}T12:00:00`).getDay()]) {
    timeSelect.innerHTML = '<option value="">Dia sem atendimento</option>';
    message.textContent = 'Não atendemos neste dia. Escolha segunda, quarta, quinta, sexta ou sábado.';
    return;
  }
  timeSelect.innerHTML = slots.length
    ? '<option value="">Selecione um horário</option>' + slots.map((slot) => `<option value="${slot}">${formatTime(slot)}</option>`).join('')
    : '<option value="">Sem horários disponíveis</option>';
  message.textContent = slots.length ? `${slots.length} horário(s) disponível(is).` : 'Não há horários disponíveis para esta data e serviço.';
}

/** Exibe a confirmação e prepara o link de contato por WhatsApp. */
function showBookingSuccess(appointment, service) {
  const success = byId('booking-success');
  const message = `Olá! Acabei de agendar ${service.name} para ${formatDate(appointment.date)} às ${formatTime(appointment.start)}.`;
  const link = `https://wa.me/?text=${encodeURIComponent(message)}`;
  success.innerHTML = `<strong>Horário reservado!</strong><br>${escapeHtml(appointment.name)}, seu ${escapeHtml(service.name)} ficou para ${formatDate(appointment.date)} às ${formatTime(appointment.start)}.<br><a href="${link}" target="_blank" rel="noopener">Precisa remarcar? Fale com a barbearia pelo WhatsApp.</a>`;
  success.hidden = false;
  success.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/** Conecta o formulário de reserva à validação de disponibilidade e persistência. */
export function initBookingForm() {
  const weekdaySelect = byId('booking-weekday');
  byId('booking-service').addEventListener('change', refreshTimeOptions);
  weekdaySelect.addEventListener('change', () => {
    refreshDateOptions();
    refreshTimeOptions();
  });
  byId('booking-date').addEventListener('change', refreshTimeOptions);

  byId('booking-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const service = serviceById(form.get('service'));
    const weekday = Number(form.get('weekday'));
    const date = form.get('date');
    const start = Number(form.get('time'));
    const name = String(form.get('name')).trim();
    const phone = String(form.get('phone')).trim();

    if (!service || !weekday || !date || new Date(`${date}T12:00:00`).getDay() !== weekday || !Number.isFinite(start) || !name || !phone) {
      showToast('Confira os campos e escolha um horário disponível.');
      return;
    }
    if (!getAvailability(date, service.duration).includes(start)) {
      showToast('Esse horário acabou de ficar indisponível. Escolha outro, por favor.');
      refreshTimeOptions();
      return;
    }

    const appointment = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name, phone, serviceId: service.id, date, start,
      status: 'scheduled', createdAt: new Date().toISOString()
    };
    state.appointments.push(appointment);
    if (!saveData(STORAGE_KEYS.appointments, state.appointments)) {
      state.appointments = state.appointments.filter((item) => item.id !== appointment.id);
      return;
    }
    event.currentTarget.reset();
    refreshDateOptions();
    refreshTimeOptions();
    showBookingSuccess(appointment, service);
  });
}

/** Retorna agendamentos futuros ativos em ordem cronológica. */
export function upcomingAppointments() {
  const today = dateToLocalString(new Date());
  return state.appointments.filter((item) => item.status === 'scheduled' && item.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
}

/** Formata o horário inicial do agendamento para as telas administrativas. */
export function appointmentTime(appointment) {
  return formatTime(appointment.start);
}

/** Atualiza a lista de horários depois de alterações na agenda. */
export function refreshBookingAvailability() {
  refreshTimeOptions();
}
