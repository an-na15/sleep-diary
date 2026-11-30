let records = [];
let message = document.querySelector('#message');
let editingId = null;

const addRecord = document.querySelector('#sleepForm');
const showWeekBtn = document.querySelector('#showWeekBtn');
const showAllBtn = document.querySelector('#showAllBtn');

function calculateDuration(sleep, wake) {
    const sleepParts = sleep.split(':');
    const wakeParts = wake.split(':');

    const sleepMinutes = Number(sleepParts[0]) * 60 + Number(sleepParts[1]);
    const wakeMinutes = Number(wakeParts[0]) * 60 + Number(wakeParts[1]);

    let duration = wakeMinutes - sleepMinutes;

    if (duration < 0) {
        duration = duration + 24 * 60;
    }

    return duration / 60;
}

function saveRecords() {
    localStorage.setItem('sleepRecords', JSON.stringify(records));
}

function loadRecords() {
    const saved = localStorage.getItem('sleepRecords');
    if (saved) {
        records = JSON.parse(saved);
    }
}

function calculateAverage(recordsToCount) {
    if (recordsToCount.length === 0) {
        return null;
    }

    let sum = 0;
    recordsToCount.forEach(r => {
        sum += r.duration;
    });
    return sum / recordsToCount.length;
}

function updateStats(list) {
    const statsText = document.querySelector('#statsText');

    if (list.length === 0) {
        statsText.textContent = 'Нет записей :(';
        return;
    }

    const avg = calculateAverage(list);
    statsText.textContent = `Записей: ${list.length}, средняя длительность: ${avg.toFixed(1)} ч`;
}

showWeekBtn.addEventListener('click', () => {
    const from = document.querySelector('#fromDate').value;
    const to = document.querySelector('#toDate').value;

    if (!from || !to) {
        statsText.textContent = 'Укажите обе даты!';
        return;
    }
    
    if (from > to) {
        statsText.textContent = 'Укажите корректный период!';
        return;
    }

    const dateFrom = new Date(from);
    const dateTo = new Date(to);

    const diffTime = dateTo - dateFrom;
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

    if (diffDays !== 6) {
        statsText.textContent = 'Диапозон должен быть ровно 7 дней!';
        return;
    }

    const filtered = records.filter(record => {
        return record.date >= from && record.date <= to;
    });

    renderRecords(filtered);
    updateStats(filtered);
});

showAllBtn.addEventListener('click', () => {
    renderRecords(records);
    updateStats(records);
});

function deleteRecord(id) {
    records = records.filter(record => {
        return record.id !== id;
    });
    saveRecords();
    renderRecords();
    updateStats(records);           
}

function saveEdit(id) {
    const block = document.querySelector(`.save-btn[data-id="${id}"]`).parentElement;

    const newDate = block.querySelector('.edit-date').value;
    const newSleep = block.querySelector('.edit-sleep').value;
    const newWake = block.querySelector('.edit-wake').value;
    const newQuality = Number(block.querySelector('.edit-quality').value);

    if (newDate === '' || newSleep === '' || newWake === '' || newQuality === '') {
        statsText.textContent = 'Заполните все поля!';
        return;
    }

    if (newSleep === newWake) {
        statsText.textContent = 'Время отхода ко сну не может совпадать с временем подъёма!';
        return;
    }

    const todayEdit = new Date().toLocaleDateString('sv-SE');

    if (newDate > todayEdit) {
        statsText.textContent = 'Этот день ещё не наступил!';
        return;
    }

    const duplicateEdit = records.some(record => record.newDate === newDate);

    if (duplicateEdit) {
        statsText.textContent = 'Запись за этот день уже существует!';
        return;
    }

    const record = records.find(r => { return r.id === id; });
    record.date = newDate;
    record.sleep = newSleep;
    record.wake = newWake;
    record.quality = newQuality;
    record.duration = calculateDuration(newSleep, newWake);

    editingId = null;
    saveRecords();
    renderRecords();
    updateStats(records);
}

function renderRecords(list) {
    if (!list) {
        list = records;
    }
    const container = document.querySelector('#recordsList');
    container.innerHTML = '';

    list.forEach(record => {
        const block = document.createElement('div');
        block.className = 'record';

    container.addEventListener('click', (event) => {
        if (event.target.classList.contains('delete-btn')) {
            const id = Number(event.target.dataset.id);
            deleteRecord(id);
        }

        if (event.target.classList.contains('edit-btn')) {
            editingId = Number(event.target.dataset.id);
            renderRecords();
        }

        if (event.target.classList.contains('cancel-btn')) {
            editingId = null;
            renderRecords();
        }

        if (event.target.classList.contains('save-btn')) {
            const id = Number(event.target.dataset.id);
            saveEdit(id);
        }
    });

        if (record.duration < 7) {
            block.classList.add('low-sleep');
        }

        if (record.id === editingId) {
            block.innerHTML = `
              <input type="date" class="edit-date" value="${record.date}">
              <input type="time" class="edit-sleep" value="${record.sleep}">
              <input type="time" class="edit-wake" value="${record.wake}">
              <input type="number" class="edit-quality" min="1" max="5" value="${record.quality}">
              <button class="save-btn" data-id="${record.id}">Сохранить</button>
              <button class="cancel-btn">Отмена</button>
            `;
        } else {
            block.innerHTML = `
              <p>Дата: ${record.date}</p>
              <p>Отбой: ${record.sleep}</p>
              <p>Подъём: ${record.wake}</p>
              <p>Качество сна: ${record.quality}</p>
              <p>Длительность сна: ${record.duration.toFixed(1)} ч</p>
              <button class="edit-btn" data-id="${record.id}">Редактировать</button>
              <button class="delete-btn" data-id="${record.id}">Удалить</button>
            `;
        }

        container.appendChild(block);
    });
}

addRecord.addEventListener('submit', (event) => {
    event.preventDefault();

    const date = document.querySelector('#dateInput').value;
    const sleep = document.querySelector('#sleepInput').value;
    const wake = document.querySelector('#wakeInput').value;
    const quality = document.querySelector('#qualityInput').value;

    if (date === '' || sleep === '' || wake === '' || quality === '') {
        message.textContent = 'Заполните все поля!';
        return;
    }

    if (sleep === wake) {
        message.textContent = 'Время отхода ко сну не может совпадать с временем подъёма!';
        return;
    }

    const today = new Date().toLocaleDateString('sv-SE');

    if (date > today) {
        message.textContent = 'Этот день ещё не наступил!';
        return;
    }

    const duplicate = records.some(record => record.date === date);

    if (duplicate) {
        message.textContent = 'Запись за этот день уже существует!';
        return;
    }

    const duration = calculateDuration(sleep, wake);

    if (duration > 16) {
        message.textContent = 'Время подъёма не может быть раньше времени отхода ко сну (или сон длится более 16 часов)!';
        return;
    }

    const newRecord = {
        id: Date.now(),
        date: date,
        sleep: sleep,
        wake: wake,
        quality: Number(quality),
        duration: duration
    };

    records.push(newRecord);
    saveRecords();
    renderRecords();

    message.textContent = '';
    addRecord.reset();
});

loadRecords();
renderRecords();