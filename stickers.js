/* Emoji, stiker, dekorasi, dan tema halaman untuk My Notes.
   Dekorasi = lapisan #deco di atas halaman; disimpan di cur.deco (IndexedDB) bersama dokumen. */
const stage = $('stage'), deco = $('deco');
let items = [], sel = null, past = [], future = [], dockTab = '', emojiCat = 0, stkCat = 'Cute', uid = Date.now();

const EMOJI = {
    '😊 Wajah': '😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😜 🤪 😎 🤩 🥳 🥹 😢 😭 😡 🤔 🙄 😴 🤗 🫠',
    '💖 Hati': '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💖 💗 💓 💕 💞 💝 💘 💌 🫶',
    '🐻 Hewan': '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐥 🦋 🐝 🐞 🐢 🐙 🐬',
    '🌸 Alam': '🌸 🌷 🌹 🌻 🌼 🌿 🍀 🍁 🌈 ☀️ 🌙 ⭐ 🌟 ✨ ☁️ ⛅ ❄️ 🔥 💧 🌊',
    '🍓 Makanan': '🍎 🍓 🍒 🍑 🍉 🍌 🍰 🧁 🍩 🍪 🍫 🍭 ☕ 🧋 🍕 🍔 🍟 🍜 🍣',
    '🎮 Aktivitas': '⚽ 🏀 🎮 🎧 🎨 🎬 🎤 🎸 📷 ✈️ 🚗 🏖️ 🎉 🎁 🎈',
    '📚 Objek': '📚 ✏️ 📝 📌 📎 💡 ⏰ 📱 💻 🔑 🎒 🧸 🎀 👑 💎',
    '✅ Simbol': '✅ ❌ ⭐ ❗ ❓ 💯 🔔 ➕ ➖ ➡️ ⬅️ ⬆️ ⬇️ ♻️ ✔️'
};
const kw = b => `<svg viewBox="0 0 100 100">${b}<circle cx="36" cy="56" r="4.5" fill="#3a2f55"/><circle cx="64" cy="56" r="4.5" fill="#3a2f55"/><ellipse cx="26" cy="66" rx="6" ry="3.5" fill="#ff9fb8" opacity=".75"/><ellipse cx="74" cy="66" rx="6" ry="3.5" fill="#ff9fb8" opacity=".75"/><path d="M45 65q5 5 10 0" stroke="#3a2f55" fill="none" stroke-width="2.5" stroke-linecap="round"/></svg>`;
const KAWAII = [
    kw('<circle cx="50" cy="54" r="38" fill="#ffd1e0" stroke="#fff" stroke-width="4"/>'),
    kw('<circle cx="24" cy="24" r="13" fill="#e8b98a"/><circle cx="76" cy="24" r="13" fill="#e8b98a"/><circle cx="50" cy="56" r="38" fill="#f3cfa4" stroke="#fff" stroke-width="4"/>'),
    kw('<path d="M26 82a20 20 0 0 1-2-40 26 26 0 0 1 50-6 22 22 0 0 1 4 46z" fill="#d7ecff" stroke="#fff" stroke-width="4"/>'),
    kw('<path d="M50 6l13 28 30 3-22 21 6 30-27-16-27 16 6-30L7 37l30-3z" fill="#ffe58a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'),
    kw('<ellipse cx="34" cy="18" rx="9" ry="20" fill="#fff"/><ellipse cx="66" cy="18" rx="9" ry="20" fill="#fff"/><circle cx="50" cy="58" r="36" fill="#fff" stroke="#f0e6ff" stroke-width="4"/>'),
    kw('<path d="M50 92C8 62 10 20 34 18c10 0 16 6 16 12 0-6 6-12 16-12 24 2 26 44-16 74z" fill="#ffb3c8" stroke="#fff" stroke-width="4"/>')
];
const e = s => s.split(' ').map(v => ({ t: 'emoji', v }));
const STK = {
    Cute: [...KAWAII.map(v => ({ t: 'svg', v })), ...e('🧸 🐰 🐱 🐶 🐥 🐼 🦄 🍓 🍰 🧁 🍭 🎀')],
    Nature: e('🌸 🌷 🌼 🌻 🌿 🍀 🍄 🌈 ☁️ 🌙 ☀️ 🦋 🌺 🪻 🌱 🍃'),
    Love: e('💖 💕 💗 💌 💝 ❤️ 🫶 🌹 💘 😍 🥰 💞 🩷 💓'),
    Study: e('📚 ✏️ 📝 📌 🎒 🔖 📅 💡 🧠 🎓 📎 🖍️ 📖 🗒️'),
    Mood: e('😊 🥹 😴 🤯 😭 🥳 😎 🤔 😡 🫠 🥱 ✨ 😌 🤗'),
    Aesthetic: e('✨ 🫧 🪩 🕯️ 🎞️ 📷 🍃 🪽 🌙 💫 🤍 🖤 🎧 🧿')
};
const S = (b, c = '#ff7fa6') => `<svg viewBox="0 0 100 100" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const FR = (rx, c, sw, dash = '', extra = '') => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><rect x="2" y="2" width="96" height="96" rx="${rx}" stroke="${c}" stroke-width="${sw}" stroke-dasharray="${dash}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${extra}</svg>`;
const DEC = {
    tape: ['#ffc4d6', '#c8e6ff', '#d4f5c9', '#ffe9a8', '#e0d1ff', '#ffd8b8'],
    note: ['#fff3a8', '#ffd1e0', '#d3f0ff', '#d9f7cf'],
    doodle: [S('<path d="M8 55q10-25 21 0t21 0 21 0 21 0"/>'), S('<path d="M50 10l12 26 28 3-21 19 6 28-25-15-25 15 6-28-21-19 28-3z"/>', '#ffbf3c'), S('<path d="M50 85C15 60 15 25 38 25c8 0 12 5 12 10 0-5 4-10 12-10 23 0 23 35-12 60z"/>'), S('<path d="M15 70q5-45 55-40M55 15l17 15-20 10"/>', '#8a8fff'), S('<path d="M50 8q4 38 42 42-38 4-42 42-4-38-42-42 38-4 42-42z"/>', '#b69cff'), S('<path d="M20 80c-15-30 20-60 45-45s5 45-15 30 5-30 15-15"/>', '#5cc9a7')],
    frame: [FR(8, '#ffa6c1', 5), FR(10, '#8ec9ff', 4, '10 8'), FR(6, '#9be3c4', 7, '0 14'), FR(8, '#c9a7ff', 3, '', '<rect x="7" y="7" width="86" height="86" rx="5" stroke="#c9a7ff" stroke-width="3" vector-effect="non-scaling-stroke"/>')],
    orn: [S('<path d="M5 50h35M60 50h35"/><path d="M50 38l12 12-12 12-12-12z"/>', '#c9a7ff'), S('<circle cx="50" cy="50" r="9"/><circle cx="50" cy="26" r="11"/><circle cx="73" cy="43" r="11"/><circle cx="64" cy="70" r="11"/><circle cx="36" cy="70" r="11"/><circle cx="27" cy="43" r="11"/>', '#ff9fc0'), S('<path d="M5 60q9-20 18 0t18 0 18 0 18 0 18 0"/>', '#8ec9ff'), `<svg viewBox="0 0 100 100" fill="#ffb3c8"><circle cx="15" cy="50" r="6"/><circle cx="38" cy="50" r="6"/><circle cx="62" cy="50" r="6"/><circle cx="85" cy="50" r="6"/></svg>`, S('<path d="M10 90V40q0-30 30-30h50"/><circle cx="14" cy="14" r="5"/>', '#9be3c4'), `<svg viewBox="0 0 100 100" fill="#ffd36b"><path d="M50 10l8 24 24 8-24 8-8 24-8-24-24-8 24-8z"/></svg>`]
};
const DEC_T = { tape: 'Washi tape', note: 'Sticky notes', doodle: 'Doodle', frame: 'Frame', orn: 'Ornamen' };
const THEMES = [['plain', '⬜ Polos'], ['pink', '🎀 Pink Diary'], ['flower', '🌷 Flower Garden'], ['bear', '🧸 Cute Bear'], ['cloud', '☁️ Cloudy Day'], ['butterfly', '🦋 Butterfly Dream'], ['minimal', '📓 Minimalist Journal']];

/* ---------- Render item ---------- */
const css = it => `left:${it.x * 100}%;top:${it.y}px;width:${it.w * 100}%;transform:rotate(${it.rot}deg);z-index:${it.z};${it.ar ? `aspect-ratio:1/${it.ar}` : ''}`;
const inner = it => it.type === 'emoji' ? `<span class="se">${escapeHtml(it.v)}</span>` :
    it.type === 'img' ? `<img src="${it.v}" alt="" draggable="false">` :
    it.type === 'tape' ? `<div class="tape" style="--c:${it.v}"></div>` :
    it.type === 'note' ? `<div class="snote" style="--c:${it.v}"><div class="grip"></div><div class="ntext" contenteditable="true" data-id="${it.id}">${escapeHtml(it.text || '')}</div></div>` : it.v;
function drawItems(root, list, live) {
    root.innerHTML = list.map(it => `<div class="it ${it.type}" data-id="${it.id}" style="${css(it)}">${inner(it)}</div>`).join('');
}
const drawAll = () => { drawItems(deco, items, true); if (sel != null) setSel(sel); };
const HANDLES = '<i class="h" data-h="del" title="Hapus">✕</i><i class="h" data-h="rot" title="Putar">⟳</i><i class="h" data-h="size" title="Ubah ukuran"></i>';

function setSel(id) {
    deco.querySelectorAll('.it.sel').forEach(el => { el.classList.remove('sel'); el.querySelectorAll('.h').forEach(h => h.remove()); });
    sel = id;
    const el = id != null && deco.querySelector(`.it[data-id="${id}"]`);
    if (el) { el.classList.add('sel'); el.insertAdjacentHTML('beforeend', HANDLES); } else sel = null;
    syncBar();
}
function syncBar() {
    const it = items.find(i => i.id === sel);
    $('itemBar').hidden = !it;
    if (it) { $('rSize').value = Math.round(it.w * 100); $('rRot').value = it.rot; }
}
function changed() { cur.deco = items; dirty(); syncBar(); }

/* ---------- Undo / redo dekorasi ---------- */
const snap = () => { past.push(JSON.stringify(items)); if (past.length > 60) past.shift(); future = []; };
function restore(s) { items = JSON.parse(s); sel = null; drawAll(); changed(); }
const undoDeco = () => { if (past.length) { future.push(JSON.stringify(items)); restore(past.pop()); } };
const redoDeco = () => { if (future.length) { past.push(JSON.stringify(items)); restore(future.pop()); } };

function loadDeco() { items = cur.deco = cur.deco || []; past = []; future = []; sel = null; drawAll(); syncBar(); }

function addItem(type, v, o = {}) {
    snap();
    const w = o.w || .2, r = stage.getBoundingClientRect();
    const y = Math.round(Math.max(10, Math.min(innerHeight * .4 - r.top, r.height - 140)));
    const it = { id: ++uid, type, v, x: (1 - w) / 2 + (Math.random() - .5) * .12, y, w, rot: 0, z: Math.max(1, ...items.map(i => i.z || 1)) + 1, ...o };
    items.push(it);
    drawAll(); setSel(it.id); changed();
}

/* ---------- Geser, ubah ukuran, putar ---------- */
deco.addEventListener('pointerdown', ev => {
    const el = ev.target.closest('.it');
    if (!el) return;
    const it = items.find(i => String(i.id) === el.dataset.id), h = ev.target.dataset.h;
    if (sel !== it.id) setSel(it.id);
    if (h === 'del') { snap(); items = items.filter(i => i !== it); sel = null; drawAll(); changed(); return; }
    if (ev.target.closest('.ntext')) return;     // mengetik di sticky note
    ev.preventDefault();
    snap();
    const r = stage.getBoundingClientRect(), sx = ev.clientX, sy = ev.clientY, o = { x: it.x, y: it.y, w: it.w, ar: it.ar };
    const move = m => {
        if (h === 'size') { it.w = Math.max(.04, Math.min(1, o.w + (m.clientX - sx) / r.width)); if (o.ar) it.ar = Math.max(.15, o.ar + (m.clientY - sy) / (r.width * o.w)); }
        else if (h === 'rot') { const b = el.getBoundingClientRect(); it.rot = Math.round(Math.atan2(m.clientY - (b.top + b.height / 2), m.clientX - (b.left + b.width / 2)) * 180 / Math.PI + 90); }
        else { it.x = Math.max(-.1, Math.min(1 - it.w + .1, o.x + (m.clientX - sx) / r.width)); it.y = Math.max(0, Math.round(o.y + m.clientY - sy)); }
        el.style.cssText = css(it);
        syncBar();
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); changed(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
deco.addEventListener('input', ev => {
    const t = ev.target.closest('.ntext');
    if (!t) return;
    items.find(i => String(i.id) === t.dataset.id).text = t.innerText;
    changed();
});
document.addEventListener('pointerdown', ev => { if (sel != null && !ev.target.closest('.it, #itemBar, #dock')) setSel(null); });
document.addEventListener('keydown', ev => {
    if (sel != null && (ev.key === 'Delete' || ev.key === 'Backspace') && !ev.target.isContentEditable && !/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) {
        snap(); items = items.filter(i => i.id !== sel); sel = null; drawAll(); changed();
    }
});

// Bilah item terpilih
['rSize', 'rRot'].forEach(id => {
    $(id).addEventListener('pointerdown', snap);
    $(id).addEventListener('input', () => {
        const it = items.find(i => i.id === sel); if (!it) return;
        if (id === 'rSize') it.w = $(id).value / 100; else it.rot = +$(id).value;
        deco.querySelector(`.it[data-id="${it.id}"]`).style.cssText = css(it);
        cur.deco = items; dirty();
    });
});
$('iDel').onclick = () => { snap(); items = items.filter(i => i.id !== sel); sel = null; drawAll(); changed(); };
$('iDup').onclick = () => { const it = items.find(i => i.id === sel); if (it) { snap(); const c = { ...it, id: ++uid, x: it.x + .04, y: it.y + 24, z: it.z + 1 }; items.push(c); drawAll(); setSel(c.id); changed(); } };
$('iFront').onclick = () => { const it = items.find(i => i.id === sel); if (it) { snap(); it.z = Math.max(...items.map(i => i.z)) + 1; drawAll(); changed(); } };

/* ---------- Tema halaman ---------- */
function setTheme(t) {
    cur.theme = t; ed.dataset.theme = t;
    ed.style.background = t === 'plain' ? cur.bg : '';
    $('fBg').value = cur.bg;
    document.querySelectorAll('[data-th]').forEach(b => b.classList.toggle('on', b.dataset.th === t));
}

/* ---------- Dock: emoji, stiker, dekorasi, tema ---------- */
const TABS = { emoji: '😊 Emoji', sticker: '🧸 Stiker', deco: '🎀 Dekorasi', theme: '🌷 Tema' };
function buildDock() {
    $('dock').hidden = !dockTab;
    if (!dockTab) return;
    $('dockTabs').innerHTML = Object.entries(TABS).map(([k, v]) => `<button class="btn-pill${k === dockTab ? ' on' : ''}" data-tab="${k}">${v}</button>`).join('')
        + '<span class="sp"></span><button class="btn-pill" id="dUndo" title="Undo dekorasi">↶ Dekorasi</button><button class="btn-pill" id="dRedo" title="Redo dekorasi">↷ Dekorasi</button><button class="btn-pill" data-tab="">✕</button>';
    let h = '';
    if (dockTab === 'emoji') {
        const cats = Object.keys(EMOJI);
        h = `<div class="dock-sub">${cats.map((c, i) => `<button class="chip chip-btn${i === emojiCat ? ' on' : ''}" data-ec="${i}">${c}</button>`).join('')}</div>
             <div class="dock-grid">${EMOJI[cats[emojiCat]].split(' ').map(x => `<button data-e="${x}">${x}</button>`).join('')}</div>`;
    } else if (dockTab === 'sticker') {
        h = `<div class="dock-sub">${Object.keys(STK).map(c => `<button class="chip chip-btn${c === stkCat ? ' on' : ''}" data-sc="${c}">${c}</button>`).join('')}<button class="chip chip-btn" id="upBtn">⬆ Upload gambar sendiri</button></div>
             <div class="dock-grid">${STK[stkCat].map((s, i) => `<button data-s="${i}">${s.t === 'svg' ? s.v : s.v}</button>`).join('')}</div>`;
    } else if (dockTab === 'deco') {
        h = Object.keys(DEC).map(k => `<p class="dock-h">${DEC_T[k]}</p><div class="dock-grid${k === 'tape' || k === 'note' || k === 'frame' ? ' wide' : ''}">${DEC[k].map((v, i) =>
            `<button data-d="${k}:${i}">${k === 'tape' ? `<div class="tape" style="--c:${v}"></div>` : k === 'note' ? `<div class="snote" style="--c:${v}"></div>` : v}</button>`).join('')}</div>`).join('');
    } else {
        h = `<div class="dock-grid wide">${THEMES.map(([k, l]) => `<button data-th="${k}" class="${k === cur.theme ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    }
    $('dockBody').innerHTML = h;
}
const openDock = t => { dockTab = dockTab === t ? '' : t; buildDock(); };
$('bEmoji').onclick = () => openDock('emoji');
$('bDeco').onclick = () => openDock('sticker');
$('dock').addEventListener('mousedown', ev => { if (ev.target.closest('button')) ev.preventDefault(); });
$('dock').addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.tab !== undefined) { dockTab = d.tab; buildDock(); }
    else if (d.ec) { emojiCat = +d.ec; buildDock(); }
    else if (d.sc) { stkCat = d.sc; buildDock(); }
    else if (d.e) run('insertText', d.e);
    else if (d.s) { const s = STK[stkCat][d.s]; addItem(s.t === 'svg' ? 'svg' : 'emoji', s.v, { w: s.t === 'svg' ? .2 : .14 }); }
    else if (d.d) {
        const [k, i] = d.d.split(':'), v = DEC[k][+i];
        if (k === 'tape') addItem('tape', v, { w: .3 });
        else if (k === 'note') addItem('note', v, { w: .28, text: '' });
        else if (k === 'frame') addItem('frame', v, { w: .8, ar: 1.2 });
        else addItem('svg', v, { w: k === 'orn' ? .4 : .22 });
    }
    else if (d.th) { setTheme(d.th); dirty(); buildDock(); }
    else if (b.id === 'upBtn') $('stkFile').click();
    else if (b.id === 'dUndo') undoDeco();
    else if (b.id === 'dRedo') redoDeco();
});

// Upload gambar sendiri jadi stiker (PNG transparan tetap transparan)
$('stkFile').onchange = ev => {
    const f = ev.target.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
        const k = Math.min(1, 500 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        addItem('img', c.toDataURL(f.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', .9), { w: .25 });
        URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
    ev.target.value = '';
};
