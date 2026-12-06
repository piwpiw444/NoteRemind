const $ = id => document.getElementById(id);
const noteForm = $('noteForm'), notesList = $('notesList'), searchInput = $('searchInput'),
      filterStatus = $('filterStatus'), toasts = $('toasts'), enableBtn = $('enableBtn');

// Ambil data catatan dari localStorage browser
let notes = JSON.parse(localStorage.getItem('noteremind_data')) || [];

function saveNotes() {
    localStorage.setItem('noteremind_data', JSON.stringify(notes));
}

function formatDate(dateString) {
    if (!dateString) return '';
    return new Date(dateString).toLocaleString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
}

// Format yang dibaca input datetime-local
function toLocalInput(d) {
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function getPriorityLabel(priority) {
    return priority === 'high' ? 'Tinggi' : priority === 'medium' ? 'Sedang' : 'Rendah';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/* ================= SUARA ALARM (Web Audio API) ================= */
let ctx, alarmTimer, baseTitle = document.title;

function audio() {
    if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (A) ctx = new A();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
}

// Satu putaran alarm. Suara dipilih per catatan (note.alarm) atau mengikuti pengaturan; klasik = suara asli "tit-tit-tit-tit".
function ring(id) {
    const c = audio();
    if (!c) return;
    NR.playSound(c, id || NR.settings.alarm);
}

function startAlarm(id) {
    if (alarmTimer) return;
    id = NR.sounds[id] ? id : NR.settings.alarm;
    if (NR.sounds[id].len === 0) return;     // mode senyap: hanya getar & notifikasi
    ring(id);
    alarmTimer = setInterval(() => ring(id), NR.loopMs(id));
}

function stopAlarm() {
    clearInterval(alarmTimer);
    alarmTimer = null;
}

// Browser hanya mengizinkan suara setelah pengguna berinteraksi
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, audio, { once: true }));

/* ================= NOTIFIKASI ALA APLIKASI ================= */
function showNotice(note) {
    const el = document.createElement('div'), cat = NR.cat(note.category);
    el.className = 'toast';
    el.dataset.id = note.id;
    el.setAttribute('role', 'alert');
    el.innerHTML = `
        <div class="toast-ic" aria-hidden="true"><span>${escapeHtml(cat.icon)}</span></div>
        <div><div class="toast-meta">NoteRemind • sekarang • ${escapeHtml(note.category)}</div><div class="toast-title">${note.emoji ? escapeHtml(note.emoji) + ' ' : ''}${escapeHtml(note.title)}</div></div>
        <div class="toast-body">${escapeHtml(note.content)}</div>
        <div class="toast-snooze" role="group" aria-label="Tunda pengingat"><span>💤 Tunda</span>
            <button data-act="snooze" data-min="5">5 mnt</button>
            <button data-act="snooze" data-min="10">10 mnt</button>
            <button data-act="snooze" data-min="15">15 mnt</button>
        </div>
        <div class="toast-actions">
            <button data-act="done" class="btn-done">✓ Selesai</button>
            <button data-act="close" class="btn-close" aria-label="Tutup">✕</button>
        </div>
        <i class="spk s1" aria-hidden="true">✨</i><i class="spk s2" aria-hidden="true">⭐</i><i class="spk s3" aria-hidden="true">✨</i>`;
    toasts.appendChild(el);
    startAlarm(note.alarm);
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (!document.title.startsWith('⏰')) { baseTitle = document.title; document.title = '⏰ Pengingat! ' + baseTitle; }

    // Notifikasi sistem (muncul juga saat tab di latar belakang)
    if ('Notification' in window && Notification.permission === 'granted') {
        const opt = { body: note.content, tag: 'nr' + note.id, icon: 'icons/icon-192.png', vibrate: [200, 100, 200], requireInteraction: true };
        const ttl = cat.icon + ' ' + (note.emoji ? note.emoji + ' ' : '') + note.title;
        const fallback = () => { try { new Notification(ttl, opt).onclick = () => window.focus(); } catch (e) { /* tidak didukung */ } };
        if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(r => r ? r.showNotification(ttl, opt) : fallback()).catch(fallback);
        else fallback();
    }
}

function closeToast(el) {
    el.classList.add('out');
    setTimeout(() => el.remove(), 300);
    if (!toasts.querySelector('.toast:not(.out)')) { stopAlarm(); if (document.title.startsWith('⏰')) document.title = baseTitle; }
}

toasts.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const el = b.closest('.toast'), id = +el.dataset.id;
    if (b.dataset.act === 'snooze') {
        const min = [5, 10, 15].includes(+b.dataset.min) ? +b.dataset.min : 5;   // pilihan tunda: 5, 10, atau 15 menit
        notes = notes.map(n => n.id === id
            ? { ...n, reminderDate: toLocalInput(new Date(Date.now() + min * 60000)), notified: false } : n);
        saveNotes();
        renderNotes();
    }
    if (b.dataset.act === 'done') toggleComplete(id);
    closeToast(el);
});

enableBtn.addEventListener('click', async () => {
    audio();
    ring();
    if ('Notification' in window) {
        try { await Notification.requestPermission(); } catch (e) { /* diabaikan */ }
    }
    enableBtn.textContent = (window.Notification && Notification.permission === 'granted')
        ? '🔔 Notifikasi aktif' : '🔔 Suara aktif (notifikasi sistem belum diizinkan)';
});

/* ================= EFEK 3D (tilt mengikuti kursor) ================= */
document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const c = e.target.closest('.tilt');
    if (!c) return;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    c.style.transform = `perspective(900px) rotateX(${-y * 9}deg) rotateY(${x * 9}deg) translateZ(8px)`;
});
document.addEventListener('pointerout', e => {
    const c = e.target.closest('.tilt');
    if (c && !c.contains(e.relatedTarget)) c.style.transform = '';
});

/* ================= DATA, KATEGORI, URUTAN ================= */
const CATS = ['Kuliah', 'Pekerjaan', 'Pribadi', 'Belanja', 'Lainnya'];
const REP = { daily: 'Setiap hari', weekly: 'Setiap minggu', monthly: 'Setiap bulan' };
const PR = { high: 3, medium: 2, low: 1 };
let editId = null;

// Catatan lama otomatis mendapat field baru tanpa kehilangan data
notes = notes.map(n => NR.cleanNote({ category: 'Lainnya', repeat: 'none', createdAt: n.id, ...n }));

const fillCats = (el, all) => el.innerHTML = (all ? '<option value="all">Semua kategori</option>' : '') + CATS.map(c => `<option>${c}</option>`).join('');
fillCats($('category'));
fillCats($('filterCat'), true);

function sortNotes(list) {
    const s = $('sortBy').value, far = 9e15;
    const t = n => n.reminderDate && !n.completed ? new Date(n.reminderDate).getTime() : far;
    return [...list].sort((a, b) =>
        s === 'oldest' ? a.createdAt - b.createdAt :
        s === 'priority' ? PR[b.priority] - PR[a.priority] || b.createdAt - a.createdAt :
        s === 'reminder' ? t(a) - t(b) : b.createdAt - a.createdAt);
}

/* ================= DAFTAR CATATAN ================= */
function renderNotes() {
    if (typeof refreshViews === 'function') refreshViews();
    const kw = searchInput.value.toLowerCase(), st = filterStatus.value, cat = $('filterCat').value, now = new Date();
    const list = sortNotes(notes.filter(n =>
        (n.title.toLowerCase().includes(kw) || n.content.toLowerCase().includes(kw)) &&
        (st === 'all' || (st === 'overdue' ? !n.completed && n.reminderDate && new Date(n.reminderDate) < now : (st === 'completed') === n.completed)) &&
        (cat === 'all' || n.category === cat)));

    if (!list.length) {
        notesList.innerHTML = '<div class="empty-state">Belum ada catatan atau pengingat yang sesuai.</div>';
        return;
    }

    notesList.innerHTML = list.map((note, i) => {
        const isOverdue = note.reminderDate && !note.completed && new Date(note.reminderDate) < now;
        const rep = note.repeat !== 'none' && !note.completed;
        const cat = NR.cat(note.category), tint = NR.HEX.test(note.color || '') ? note.color : '';
        return `
            <div class="note-card tilt priority-${note.priority} ${note.completed ? 'completed' : ''}${tint ? ' tinted' : ''}" style="--i:${i};--cc:${cat.color};${tint ? '--nc:' + tint : ''}">
                ${note.completed ? NR.doneDeco(note.id) : ''}
                <div>
                    <div class="note-header">
                        <h3 class="note-title">${note.emoji ? `<span class="note-emoji">${escapeHtml(note.emoji)}</span>` : ''}${escapeHtml(note.title)}</h3>
                        <span class="badge badge-${note.priority}">${getPriorityLabel(note.priority)}</span>
                    </div>
                    <div class="note-meta">
                        <span class="chip chip-cat">${escapeHtml(cat.icon)} ${escapeHtml(note.category)}</span>
                        ${rep ? `<button class="chip chip-btn" onclick="stopRepeat(${note.id})" title="Nonaktifkan pengingat berulang">🔁 ${REP[note.repeat]} ✕</button>` : ''}
                    </div>
                    <p class="note-body">${escapeHtml(note.content)}</p>
                    ${note.reminderDate ? `
                        <div class="note-reminder ${isOverdue ? 'overdue' : ''}">
                            ⏰ ${formatDate(note.reminderDate)} ${isOverdue ? '(Terlewat!)' : ''}
                        </div>` : ''}
                </div>
                <div class="note-actions">
                    <button class="btn-done" onclick="toggleComplete(${note.id})">${note.completed ? 'Batal' : '✓ Selesai'}</button>
                    <button class="btn-edit" onclick="startEdit(${note.id})">Edit</button>
                    <button class="btn-delete" onclick="deleteNote(${note.id})">Hapus</button>
                </div>
            </div>`;
    }).join('');
}

/* ================= TAMBAH / EDIT ================= */
function cancelEdit() {
    editId = null;
    noteForm.reset();
    $('submitBtn').textContent = '+ Simpan Catatan';
    $('cancelEdit').hidden = true;
    $('noteEmoji').value = ''; $('noteColor').value = '';   // input hidden tidak ikut di-reset oleh form.reset()
    if (NR.syncForm) NR.syncForm();
}

function startEdit(id) {
    const n = notes.find(x => x.id === id);
    if (!n) return;
    editId = id;
    $('title').value = n.title;
    $('content').value = n.content;
    $('reminderDate').value = n.reminderDate || '';
    $('priority').value = n.priority;
    $('category').value = n.category;
    $('repeat').value = n.repeat;
    $('noteEmoji').value = n.emoji || '';
    $('noteColor').value = n.color || '';
    $('alarm').value = n.alarm || '';
    if (NR.syncForm) NR.syncForm();
    $('submitBtn').textContent = 'Simpan Perubahan';
    $('cancelEdit').hidden = false;
    switchView('notes');
    noteForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('title').focus();
}
$('cancelEdit').addEventListener('click', cancelEdit);

noteForm.addEventListener('submit', function (e) {
    e.preventDefault();
    audio();
    const d = {
        title: $('title').value.trim(), content: $('content').value.trim(),
        reminderDate: $('reminderDate').value, priority: $('priority').value,
        category: $('category').value, repeat: $('repeat').value,
        emoji: $('noteEmoji').value, color: $('noteColor').value, alarm: $('alarm').value
    };
    NR.cleanNote(d);
    if (d.reminderDate && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();

    if (editId) {   // perbarui catatan yang sama, tidak membuat catatan baru
        notes = notes.map(n => n.id === editId
            ? { ...n, ...d, notified: d.reminderDate === n.reminderDate ? n.notified : false } : n);
    } else {
        notes.unshift({ id: Date.now(), ...d, completed: false, notified: false, createdAt: Date.now() });
    }
    saveNotes();
    cancelEdit();
    renderNotes();
});

function toggleComplete(id) {
    const was = notes.find(n => n.id === id), ev = window.event;
    if (was && !was.completed && ev && ev.clientX != null) NR.burst(ev.clientX, ev.clientY, ['🎉', '⭐', '💖', '✨', '🌸'], 10);   // rayakan tugas selesai
    notes = notes.map(n => n.id === id ? { ...n, completed: !n.completed, doneAt: n.completed ? null : Date.now() } : n);
    saveNotes();
    renderNotes();
}

function stopRepeat(id) {
    notes = notes.map(n => n.id === id ? { ...n, repeat: 'none' } : n);
    saveNotes();
    renderNotes();
}

function deleteNote(id) {
    if (confirm('Yakin ingin menghapus catatan ini?')) {
        notes = notes.filter(n => n.id !== id);
        if (editId === id) cancelEdit();
        saveNotes();
        renderNotes();
    }
}

/* ================= PENGINGAT (termasuk berulang) ================= */
function nextDate(iso, rep) {
    const d = new Date(iso), now = new Date();
    do {
        if (rep === 'daily') d.setDate(d.getDate() + 1);
        else if (rep === 'weekly') d.setDate(d.getDate() + 7);
        else d.setMonth(d.getMonth() + 1);
    } while (d <= now);
    return toLocalInput(d);
}

setInterval(() => {
    const now = new Date();
    let updated = false;
    notes.forEach(n => {
        if (n.reminderDate && !n.completed && !n.notified && new Date(n.reminderDate) <= now) {
            showNotice(n);
            if (n.repeat !== 'none') n.reminderDate = nextDate(n.reminderDate, n.repeat);
            else n.notified = true;
            updated = true;
        }
    });
    if (updated) { saveNotes(); renderNotes(); }
}, 1000);

[searchInput, $('filterStatus'), $('filterCat'), $('sortBy')].forEach(el => el.addEventListener(el === searchInput ? 'input' : 'change', renderNotes));
renderNotes();
