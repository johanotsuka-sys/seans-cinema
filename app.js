'use strict';

const films = [
  { title: 'Там, где тихо', genre: 'Драма', age: '12+', duration: 96, image: 'coast.jpg', summary: 'На берегу северного моря героиня ищет место, где сможет начать с чистого листа.' },
  { title: 'Письма из ночного поезда', genre: 'Мелодрама', age: '12+', duration: 108, image: 'train.jpg', summary: 'Два незнакомца находят в купе письмо, которое меняет маршрут их путешествия.' },
  { title: 'Сад на орбите', genre: 'Фантастика', age: '6+', duration: 89, image: 'garden.jpg', summary: 'Юная исследовательница обнаруживает, что старый сад умеет хранить звёздный свет.' }
];

const halls = {
  sage: { name: 'Шалфей', rows: 6, columns: 8, photo: 'sage.jpg', price: 520 },
  rose: { name: 'Розовый', rows: 5, columns: 6, photo: 'rose.jpg', price: 460 }
};

const schedule = [
  [['13:10', 'sage'], ['18:40', 'rose'], ['15:30', 'rose'], ['20:10', 'sage'], ['12:20', 'rose'], ['17:00', 'sage']],
  [['14:00', 'sage'], ['19:10', 'rose'], ['16:00', 'rose'], ['21:20', 'sage'], ['12:30', 'rose'], ['16:50', 'sage']],
  [['13:40', 'rose'], ['18:30', 'sage'], ['15:10', 'sage'], ['20:30', 'rose'], ['11:50', 'sage'], ['16:20', 'rose']],
  [['14:10', 'sage'], ['19:20', 'rose'], ['16:20', 'rose'], ['21:00', 'sage'], ['12:10', 'rose'], ['17:30', 'sage']]
];

const dates = document.querySelector('#dates');
const filmList = document.querySelector('#films-list');
const filmTemplate = document.querySelector('#film-template');
const dialog = document.querySelector('#session-dialog');
const seatMap = document.querySelector('#seat-map');
const clear = document.querySelector('#clear');
const selected = new Map();
const selections = new Map();
const dayFormat = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const moscowDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const days = schedule.map((_, index) => {
  const date = new Date(moscowDay + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + index);
  return dayFormat.format(date);
});

function renderFilms(dayIndex) {
  const cards = films.map((film, filmIndex) => {
    const card = filmTemplate.content.cloneNode(true);
    card.querySelector('.poster').src = film.image;
    card.querySelector('.film-meta').textContent = [film.genre, film.duration + ' мин', film.age].join(' · ');
    card.querySelector('h3').textContent = film.title;
    card.querySelector('.film-summary').textContent = film.summary;

    for (let offset = 0; offset < 2; offset += 1) {
      const sessionIndex = filmIndex * 2 + offset;
      const [time, hallId] = schedule[dayIndex][sessionIndex];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'time';
      button.textContent = time;
      button.title = halls[hallId].name;
      button.setAttribute('aria-label', time + ', зал «' + halls[hallId].name + '», ' + film.title);
      button.addEventListener('click', () => openSession(film, dayIndex, sessionIndex));
      card.querySelector('.times').append(button);
    }
    return card;
  });

  filmList.replaceChildren(...cards);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    filmList.animate([{ opacity: 0.45, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 240 });
  }
}

function updateSummary(price) {
  const labels = [...selected.values()].sort((first, second) => first.row - second.row || first.seat - second.seat);
  const keys = labels.map(({ row, seat }) => 'ряд ' + row + ', место ' + seat);
  document.querySelector('#total').textContent = labels.length ? rubles.format(labels.length * price) : 'Выберите места';
  document.querySelector('#selection').textContent = keys.length ? keys.join(' · ') : rubles.format(price) + ' за место · демо';
  clear.disabled = selected.size === 0;
}

function openSession(film, dayIndex, sessionIndex) {
  const [time, hallId] = schedule[dayIndex][sessionIndex];
  const hall = halls[hallId];
  const key = dayIndex + '-' + sessionIndex;
  const remembered = selections.get(key) || new Map();
  selected.clear();
  for (const [seatKey, seat] of remembered) selected.set(seatKey, seat);

  document.querySelector('#session-title').textContent = film.title;
  document.querySelector('#session-details').textContent = days[dayIndex] + ' · ' + time + ' · Зал «' + hall.name + '»';
  const photo = document.querySelector('#session-photo');
  photo.src = hall.photo;
  photo.alt = 'Зал «' + hall.name + '»';
  seatMap.replaceChildren();
  seatMap.style.setProperty('--seats', hall.columns);

  for (let row = 1; row <= hall.rows; row += 1) {
    const line = document.createElement('div');
    line.className = 'seat-row';
    const number = document.createElement('span');
    number.textContent = row;
    number.setAttribute('aria-hidden', 'true');
    line.append(number);
    for (let seat = 1; seat <= hall.columns; seat += 1) {
      const seatKey = row + '-' + seat;
      const bookingCode = (row * 13 + seat * 7 + row * seat + dayIndex * 5 + sessionIndex * 2) % 17;
      const taken = bookingCode < 4;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'seat';
      button.disabled = taken;
      button.textContent = taken ? '×' : seat;
      button.setAttribute('aria-label', 'Ряд ' + row + ', место ' + seat + (taken ? ', занято' : ''));
      if (!taken) button.setAttribute('aria-pressed', selected.has(seatKey));
      button.addEventListener('click', () => {
        if (selected.has(seatKey)) selected.delete(seatKey);
        else selected.set(seatKey, { row, seat });

        button.setAttribute('aria-pressed', selected.has(seatKey));
        selections.set(key, new Map(selected));
        updateSummary(hall.price);
      });
      line.append(button);
    }
    seatMap.append(line);
  }

  clear.onclick = () => {
    selected.clear();
    selections.delete(key);
    for (const button of seatMap.querySelectorAll('[aria-pressed="true"]')) button.setAttribute('aria-pressed', 'false');
    updateSummary(hall.price);
    dialog.querySelector('.close').focus();
  };
  updateSummary(hall.price);
  dialog.showModal();
  dialog.querySelector('.dialog-body').scrollTop = 0;
}

for (const [index, day] of days.entries()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = index === 0 ? 'Сегодня · ' + day : day;
  button.setAttribute('aria-pressed', index === 0);
  button.addEventListener('click', () => {
    dates.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    renderFilms(index);
  });
  dates.append(button);
}
renderFilms(0);
