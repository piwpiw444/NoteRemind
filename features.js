/* Dashboard, kalender, backup, dan PWA - semua membaca array `notes` yang sama */
const ymd = d => toLocalInput(d).slice(0, 10);
const todayStr = () => ymd(new Date());

function switchView(v) {
    ['notes', 'dash', 'cal', 'docs'].forEach(k => { $('view-' + k).hidden = k !== v; });
    document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    refreshViews(v === 'dash');          // membuka Dashboard memutar ulang animasi progres
    if (v === 'docs' && typeof showDocList === 'function' && !docOpen) showDocList();
}
document.querySelector('.nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) switchView(b.dataset.view); });

function refreshViews(fresh) {
    if (!$('view-dash').hidden) renderDash(fresh);
    if (!$('view-cal').hidden) renderCal();
}

/* ---------- Dashboard ---------- */
const STAT_CARDS = [['total', '📝', 'Total catatan', '#aab0ff', 'all'], ['done', '✅', 'Selesai', 'var(--mint)', 'completed'],
                    ['active', '⏳', 'Belum selesai', 'var(--butter)', 'active'], ['late', '⏰', 'Terlewat', 'var(--rose)', 'overdue']];
let dashShown = { total: 0, done: 0, active: 0, late: 0, pct: 0 }, chartSig = '';

function renderDash(fresh) {
    const now = new Date(), total = notes.length, done = notes.filter(n => n.completed).length;
    const late = notes.filter(n => !n.completed && n.reminderDate && new Date(n.reminderDate) < now).length;
    const pct = total ? Math.round(done / total * 100) : 0;
    const vals = { total, done, active: total - done, late };
    if (fresh) { dashShown = { total: 0, done: 0, active: 0, late: 0, pct: 0 }; chartSig = ''; }

    // Kartu statistik interaktif: dibuat sekali, angkanya dianimasikan dengan halus
    if (fresh || $('stats').children.length !== STAT_CARDS.length) {
        $('stats').innerHTML = STAT_CARDS.map(([k, ic, l, c, go]) =>
            `<button type="button" class="stat" style="--c:${c}" data-go="${go}" title="Buka daftar: ${l}">
                <i class="s-ic" aria-hidden="true">${ic}</i><b data-k="${k}">${dashShown[k]}</b><span>${l}</span><small>Lihat daftar</small></button>`).join('');
    }
    STAT_CARDS.forEach(([k]) => {
        const b = $('stats').querySelector(`b[data-k="${k}"]`);
        NR.tween(dashShown[k], vals[k], 800, v => { b.textContent = Math.round(v); });
        dashShown[k] = vals[k];
    });

    NR.tween(dashShown.pct, pct, 1000, v => { $('ring').style.setProperty('--p', v); $('ringTxt').textContent = Math.round(v) + '%'; });
    dashShown.pct = pct;
    $('ringSub').textContent = `${done} dari ${total} tugas selesai`;

    const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6 + i); return d; });
    const on = (ts, d) => ts && new Date(ts).toDateString() === d.toDateString();
    const made = days.map(d => notes.filter(n => on(n.createdAt, d)).length);
    const fin = days.map(d => notes.filter(n => on(n.doneAt, d)).length);
    const sig = JSON.stringify([made, fin]);
    if (sig !== chartSig) {            // grafik hanya dibangun ulang bila datanya berubah, lalu batang tumbuh halus
        chartSig = sig;
        const max = Math.max(1, ...made, ...fin);
        const h = v => v ? Math.max(8, v / max * 100) : 0;
        $('chart').innerHTML = days.map((d, i) => `<div class="col"><div class="bars">
            <i class="b1" style="height:0" data-h="${h(made[i])}" title="Dibuat: ${made[i]}"></i>
            <i class="b2" style="height:0" data-h="${h(fin[i])}" title="Selesai: ${fin[i]}"></i></div>
            <small>${d.toLocaleDateString('id-ID', { weekday: 'short' })}</small></div>`).join('');
        requestAnimationFrame(() => requestAnimationFrame(() => $('chart').querySelectorAll('i[data-h]').forEach(i => { i.style.height = i.dataset.h + '%'; })));
    }
    if (NR.dashExtras) NR.dashExtras({ total, done, late, pct, fresh });
}

// Klik kartu statistik -> buka daftar catatan dengan filter yang sesuai
$('stats').addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    NR.burst(e.clientX, e.clientY, ['✨', '⭐'], 6);
    $('searchInput').value = ''; $('filterCat').value = 'all'; $('filterStatus').value = b.dataset.go;
    switchView('notes');
    renderNotes();
    $('notesList').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ---------- Kalender ---------- */
let calDate = new Date(), calSel = todayStr(), calMode = 'month';
const notesOn = k => notes.filter(n => n.reminderDate && n.reminderDate.slice(0, 10) === k).sort((a, b) => a.reminderDate.localeCompare(b.reminderDate));

// Hari spesial (ulang tahun dll), hari nasional tetap, dan emoji/stiker yang dipilih pengguna pada tanggal tersebut
function dayInfo(k) {
    const md = k.slice(5), hol = NR.settings.holidays && NR.HOLIDAYS[md];
    return {
        specials: NR.cal.specials.filter(s => s.date === k || (s.yearly && s.date.slice(5) === md && s.date <= k)),
        hol: hol || null, items: NR.cal.days[k] || []
    };
}
NR.dayInfo = dayInfo;

function calMarks(list, info, max) {
    const out = [];
    info.specials.forEach(s => out.push(NR.SP_TYPES[s.type].emoji));
    if (info.hol) out.push(info.hol.e);
    info.items.forEach(v => out.push(v));
    list.forEach(n => n.emoji && out.push(n.emoji));
    const u = [...new Set(out)];
    return u.slice(0, max).map(v => v.startsWith('s:') ? `<span class="mk stk">${NR.stk(v.slice(2))}</span>` : `<span class="mk">${NR.esc(v)}</span>`).join('')
        + (u.length > max ? `<span class="mk more">+${u.length - max}</span>` : '');
}

function renderCal() {
    const m = calDate.getMonth(), wkMode = calMode === 'week';
    const start = new Date(calMode === 'month' ? new Date(calDate.getFullYear(), m, 1) : calDate);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));   // minggu mulai Senin
    $('calWrap').dataset.cal = NR.settings.calTheme;
    $('calTitle').textContent = calMode === 'month'
        ? calDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
        : 'Minggu ' + start.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    let h = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(x => `<div class="dow">${x}</div>`).join('');
    for (let i = 0; i < (wkMode ? 7 : 42); i++) {
        const d = new Date(start); d.setDate(start.getDate() + i);
        const k = ymd(d), list = notesOn(k), info = dayInfo(k), sp = info.specials[0];
        const cats = [...new Set(list.map(n => n.category))].slice(0, 3);
        const marks = calMarks(list, info, wkMode ? 5 : 2);
        const label = k + (list.length ? `, ${list.length} catatan` : '') + (sp ? ', ' + (sp.label || NR.SP_TYPES[sp.type].name) : '') + (info.hol ? ', ' + info.hol.t : '');
        h += `<button class="day${wkMode ? ' wk' : ''}${!wkMode && d.getMonth() !== m ? ' out' : ''}${k === todayStr() ? ' today' : ''}${k === calSel ? ' sel' : ''}${sp ? ' sp sp-' + sp.type : ''}${info.hol ? (info.hol.off ? ' hol off' : ' hol') : ''}" data-d="${k}" aria-label="${NR.esc(label)}">
            <span class="dn">${d.getDate()}</span>
            ${marks ? `<span class="mks">${marks}</span>` : ''}
            ${cats.length ? `<span class="dots">${cats.map(c => `<i class="dot" style="--cc:${NR.cat(c).color}"></i>`).join('')}</span>` : ''}
            ${wkMode ? `${info.specials.map(s => `<em class="spl">${NR.SP_TYPES[s.type].emoji} ${escapeHtml(s.label || NR.SP_TYPES[s.type].name)}</em>`).join('')}${info.hol ? `<em class="hl">${info.hol.e} ${escapeHtml(info.hol.t)}</em>` : ''}${list.slice(0, 3).map(n => `<em style="--cc:${NR.cat(n.category).color}">${n.emoji ? escapeHtml(n.emoji) + ' ' : ''}${escapeHtml(n.title)}</em>`).join('')}` : ''}</button>`;
    }
    $('calGrid').innerHTML = h;
    $('calLegend').innerHTML = CATS.map(c => `<span class="lg"><i class="dot" style="--cc:${NR.cat(c).color}"></i>${escapeHtml(NR.cat(c).icon)} ${c}</span>`).join('');

    const list = notesOn(calSel), info = dayInfo(calSel);
    $('calDay').textContent = new Date(calSel + 'T00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('calBanners').innerHTML = info.specials.map(s => {
        const T = NR.SP_TYPES[s.type];
        return `<div class="banner sp-${s.type}"><span class="b-ic">${T.emoji}</span><div><b>${NR.esc(s.label || T.name)}</b><small>${T.name}${s.yearly ? ' • berulang tiap tahun' : ''}</small></div>
            <button type="button" class="b-del" data-sp="${s.id}" aria-label="Hapus hari spesial ${NR.esc(s.label || T.name)}">✕</button></div>`;
    }).join('') + (info.hol ? `<div class="banner hol${info.hol.off ? ' off' : ''}"><span class="b-ic">${info.hol.e}</span><div><b>${NR.esc(info.hol.t)}</b><small>${info.hol.off ? 'Libur nasional' : 'Hari peringatan nasional'}</small></div></div>` : '');
    $('calList').innerHTML = list.length ? list.map(n => `<div class="cal-item" style="--cc:${NR.cat(n.category).color}"><b>${n.completed ? '✓ ' : ''}${n.emoji ? escapeHtml(n.emoji) + ' ' : ''}${escapeHtml(n.title)}</b>
        <span>${n.reminderDate.slice(11)} • ${escapeHtml(NR.cat(n.category).icon)} ${escapeHtml(n.category)}</span></div>`).join('')
        : '<p class="muted">Belum ada catatan di tanggal ini.</p>';
    if (NR.renderCalDeco) NR.renderCalDeco();
}
$('calGrid').addEventListener('click', e => {
    const b = e.target.closest('.day');
    if (!b) return;
    const changed = calSel !== b.dataset.d;
    calSel = b.dataset.d;
    renderCal();
    // Tanggal ulang tahun / hari spesial: hujan konfeti kecil
    const sp = dayInfo(calSel).specials[0];
    if (changed && sp) NR.burst(e.clientX, e.clientY, sp.type === 'birthday' ? ['🎂', '🎈', '🎉', '✨'] : ['🎉', '✨', '⭐'], 12);
});
$('calBanners').addEventListener('click', e => {
    const b = e.target.closest('[data-sp]');
    if (!b) return;
    NR.cal.specials = NR.cal.specials.filter(s => String(s.id) !== b.dataset.sp);
    NR.saveCal();
    renderCal();
});
const calStep = dir => { calMode === 'month' ? calDate.setMonth(calDate.getMonth() + dir, 1) : calDate.setDate(calDate.getDate() + 7 * dir); renderCal(); };
$('calPrev').onclick = () => calStep(-1);
$('calNext').onclick = () => calStep(1);
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
    calMode = b.dataset.mode;
    calDate = new Date(calSel + 'T00:00');
    document.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x === b));
    renderCal();
});
$('calAdd').onclick = () => { cancelEdit(); switchView('notes'); $('reminderDate').value = calSel + 'T09:00'; noteForm.scrollIntoView({ behavior: 'smooth', block: 'center' }); $('title').focus(); };
$('calTheme').innerHTML = NR.CAL_THEMES.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
$('calTheme').value = NR.settings.calTheme;
$('calTheme').onchange = e => { NR.settings.calTheme = e.target.value; NR.saveSettings(); renderCal(); };

/* ---------- Backup, export, import ---------- */
const say = t => { $('backupMsg').textContent = t; };
function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
$('expJson').onclick = () => { download(`noteremind-${todayStr()}.json`, JSON.stringify({ app: 'NoteRemind', version: 2, notes }, null, 2), 'application/json'); say(`${notes.length} catatan diexport ke JSON.`); };
$('expCsv').onclick = () => {
    const cols = ['title', 'content', 'category', 'priority', 'reminderDate', 'repeat', 'completed', 'createdAt', 'emoji', 'color', 'alarm'];
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    download(`noteremind-${todayStr()}.csv`, '\ufeff' + [cols.join(','), ...notes.map(n => cols.map(c => q(n[c])).join(','))].join('\r\n'), 'text/csv');
    say(`${notes.length} catatan diexport ke CSV.`);
};
// Backup lengkap & pemulihan (catatan, My Notes, pengaturan, kalender) ada di extras.js
$('impBtn').onclick = () => $('impFile').click();
$('impFile').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) NR.importFile(f);
};
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();   // minta browser tidak menghapus data otomatis

/* ---------- PWA ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
let installEvt;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('installBtn').hidden = false; });
$('installBtn').onclick = async () => { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('installBtn').hidden = true; } };
addEventListener('appinstalled', () => { $('installBtn').hidden = true; });

refreshViews();
