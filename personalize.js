/* NoteRemind - Personalisasi & dekorasi (dimuat PERTAMA, sebelum script.js).
   Menyimpan: tema, suara alarm, ikon/warna kategori, dekorasi kalender.
   Penyimpanan baru memakai kunci sendiri (noteremind_settings, noteremind_caldeco);
   kunci lama (noteremind_data, noteremind_folders, IndexedDB noteremind_docs) tidak diubah strukturnya. */
(function () {
    'use strict';
    const g = id => document.getElementById(id);
    const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const HEX = /^#[0-9a-f]{6}$/i, DATE = /^\d{4}-\d{2}-\d{2}$/;
    const okEmoji = v => typeof v === 'string' && v.length > 0 && v.length <= 16 && !/[<>&"'`\\]/.test(v);
    const KEY = 'noteremind_settings', CALKEY = 'noteremind_caldeco';

    /* ---------- Daftar tema ---------- */
    const THEMES = [
        { id: 'classic', name: 'Klasik Lavender', emoji: '🔔', floats: ['🔔', '✨', '💜', '⭐'], acc: '🔔', hint: 'Tampilan asli' },
        { id: 'pink', name: 'Pink Diary', emoji: '🎀', floats: ['🎀', '💖', '🌸', '💌', '✨'], acc: '🎀', hint: 'Manis & berpita' },
        { id: 'flower', name: 'Flower Garden', emoji: '🌷', floats: ['🌷', '🌸', '🌼', '🌿', '🦋'], acc: '🌼', hint: 'Taman bunga' },
        { id: 'bear', name: 'Cute Bear', emoji: '🧸', floats: ['🧸', '🍯', '🐾', '🍪', '🧁'], acc: '🍯', hint: 'Hangat & lucu' },
        { id: 'cloud', name: 'Cloudy Day', emoji: '☁️', floats: ['☁️', '🌤️', '💧', '🌈', '⭐'], acc: '☁️', hint: 'Langit biru' },
        { id: 'butterfly', name: 'Butterfly Dream', emoji: '🦋', floats: ['🦋', '🌸', '✨', '💜'], acc: '🦋', hint: 'Ungu berkilau' },
        { id: 'minimal', name: 'Minimalist Journal', emoji: '📓', floats: ['✏️', '📓', '🔖'], acc: '✏️', hint: 'Tenang & rapi' }
    ];
    const CAL_THEMES = [
        { id: 'auto', name: '🎨 Ikuti tema aplikasi' }, { id: 'candy', name: '🍬 Permen' }, { id: 'garden', name: '🌿 Taman' },
        { id: 'sky', name: '☁️ Langit' }, { id: 'lilac', name: '🦋 Lilac' }, { id: 'sunny', name: '🌻 Matahari' }, { id: 'plain', name: '⬜ Polos' }
    ];

    /* ---------- Suara alarm (Web Audio, tanpa file: tetap jalan offline) ---------- */
    function tone(c, o) {
        const osc = c.createOscillator(), gn = c.createGain(), t = o.t, dur = o.dur || .3;
        osc.type = o.type || 'sine';
        osc.frequency.setValueAtTime(o.f, t);
        if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
        gn.gain.setValueAtTime(0.0001, t);
        gn.gain.linearRampToValueAtTime(o.v || .3, t + (o.a || .01));
        gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gn).connect(c.destination);
        osc.start(t);
        osc.stop(t + dur + .02);
    }
    const SOUNDS = {
        classic: { name: 'Klasik ting ting', emoji: '⏰', len: .75, play(c, t) { [0, .18, .36, .54].forEach((d, i) => tone(c, { t: t + d, f: i % 2 ? 988 : 784, type: 'triangle', v: .35, a: .02, dur: .16 })); } },
        bell: { name: 'Lonceng kristal', emoji: '🔔', len: 1.9, play(c, t) { [0, .55].forEach(d => [[880, .3], [2429, .12], [4752, .05]].forEach(([f, v]) => tone(c, { t: t + d, f, v, dur: 1.3 }))); } },
        musicbox: { name: 'Kotak musik', emoji: '🎠', len: 1.3, play(c, t) { [1047, 1319, 1568, 2093, 1568, 1319].forEach((f, i) => { tone(c, { t: t + i * .16, f, v: .22, dur: .5 }); tone(c, { t: t + i * .16, f: f * 2, v: .05, dur: .25 }); }); } },
        bird: { name: 'Burung berkicau', emoji: '🐤', len: 1.1, play(c, t) { [[0, 2400, 3600], [.14, 3000, 4000], [.28, 3600, 2600], [.65, 2600, 3800], [.8, 3800, 2800]].forEach(([d, f, f2]) => tone(c, { t: t + d, f, f2, v: .2, dur: .11 })); } },
        doorbell: { name: 'Ding dong', emoji: '🚪', len: 1.8, play(c, t) { [[0, 659, 1], [.55, 523, 1.2]].forEach(([d, f, dur]) => { tone(c, { t: t + d, f, v: .3, dur }); tone(c, { t: t + d, f: f * 2, v: .08, dur: dur * .6 }); }); } },
        harp: { name: 'Harpa lembut', emoji: '🎶', len: 1.3, play(c, t) { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, { t: t + i * .11, f, type: 'triangle', v: .28, a: .005, dur: .75 })); } },
        bubble: { name: 'Gelembung pop', emoji: '💧', len: .9, play(c, t) { [0, .17, .34, .7].forEach(d => tone(c, { t: t + d, f: 350, f2: 1000, v: .3, dur: .12 })); } },
        silent: { name: 'Senyap (getar & notifikasi saja)', emoji: '🔕', len: 0, play() { } }
    };
    const loopMs = id => Math.max(1400, ((SOUNDS[id] || SOUNDS.classic).len + .6) * 1000);

    /* ---------- Data bawaan ---------- */
    const DEF_CATS = {
        Kuliah: { icon: '🎓', color: '#b9c2ff' }, Pekerjaan: { icon: '💼', color: '#ffd3a1' }, Pribadi: { icon: '🌸', color: '#ffbfd4' },
        Belanja: { icon: '🛍️', color: '#aeeacb' }, Lainnya: { icon: '📌', color: '#d8c7ff' }
    };
    const PALETTE = ['#b9c2ff', '#ffbfd4', '#ffd3a1', '#fff0a8', '#aeeacb', '#a8e1ee', '#d8c7ff', '#f6c6ea', '#cfd5da'];
    const CARD_COLORS = ['', '#ffd6e2', '#ffe3cc', '#fff2b8', '#d6f5e3', '#d4eaff', '#e4dcff', '#f8dcf3', '#ebe8e2'];
    const DEF = { theme: 'classic', calTheme: 'auto', alarm: 'classic', holidays: true, floaties: true, cats: DEF_CATS, moods: {}, recent: [], lastBackup: 0 };

    const EMO = {
        '🗓️ Kegiatan': '📚 📝 🎓 💼 💻 📞 📧 🏃 🧘 🏋️ 🛒 🍽️ 🚗 ✈️ 🏥 🧹 🎮 🎵 📷 🖌️ 🗓️ 📌 💊 🧺',
        '🎉 Perayaan': '🎂 🎉 🎁 🎈 🥳 🎊 🎄 🎆 💐 🍰 🥂 🎀 🏆 🎓 💍 👶',
        '😊 Wajah': '😀 😄 😆 😅 😂 😊 😇 🙂 😉 😍 🥰 😘 😋 😎 🤩 🥳 😢 😭 😡 🤔 😴 🤗',
        '💖 Hati': '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💖 💗 💓 💕 💞 💝 💌',
        '🌸 Alam': '🌸 🌷 🌹 🌻 🌼 🌿 🍀 🍁 🌈 ☀️ 🌙 ⭐ 🌟 ✨ ☁️ ⛅ ❄️ 🔥 💧 🌊',
        '🐻 Hewan': '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐧 🐥 🦋 🐝 🐞 🐢 🐙 🐬',
        '🍓 Makanan': '🍎 🍓 🍒 🍑 🍉 🍌 🍰 🧁 🍩 🍪 🍫 🍭 ☕ 🍕 🍔 🍟 🍜 🍣',
        '✅ Simbol': '✅ ❌ ⭐ ❗ ❓ 💯 🔔 ⏰ 💡 🔖 ♻️ ✔️ 🚩 🔒'
    };

    const eyes = '<circle cx="36" cy="56" r="4.5" fill="#3a2f55"/><circle cx="64" cy="56" r="4.5" fill="#3a2f55"/><ellipse cx="26" cy="66" rx="6" ry="3.5" fill="#ff9fb8" opacity=".75"/><ellipse cx="74" cy="66" rx="6" ry="3.5" fill="#ff9fb8" opacity=".75"/><path d="M45 65q5 5 10 0" stroke="#3a2f55" fill="none" stroke-width="2.5" stroke-linecap="round"/>';
    const sv = b => `<svg viewBox="0 0 100 100" aria-hidden="true">${b}${eyes}</svg>`;
    const CAL_STK = {
        bear: sv('<circle cx="24" cy="24" r="13" fill="#e8b98a"/><circle cx="76" cy="24" r="13" fill="#e8b98a"/><circle cx="50" cy="56" r="38" fill="#f3cfa4" stroke="#fff" stroke-width="4"/>'),
        bunny: sv('<ellipse cx="34" cy="18" rx="9" ry="20" fill="#fff"/><ellipse cx="66" cy="18" rx="9" ry="20" fill="#fff"/><circle cx="50" cy="58" r="36" fill="#fff" stroke="#f0e6ff" stroke-width="4"/>'),
        cat: sv('<path d="M14 44L20 6l30 22zM86 44L80 6 50 28z" fill="#ffd9a8"/><circle cx="50" cy="56" r="38" fill="#ffe7c4" stroke="#fff" stroke-width="4"/>'),
        cloud: sv('<path d="M26 82a20 20 0 0 1-2-40 26 26 0 0 1 50-6 22 22 0 0 1 4 46z" fill="#d7ecff" stroke="#fff" stroke-width="4"/>'),
        star: sv('<path d="M50 6l13 28 30 3-22 21 6 30-27-16-27 16 6-30L7 37l30-3z" fill="#ffe58a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'),
        heart: sv('<path d="M50 92C8 62 10 20 34 18c10 0 16 6 16 12 0-6 6-12 16-12 24 2 26 44-16 74z" fill="#ffb3c8" stroke="#fff" stroke-width="4"/>'),
        flower: sv('<g fill="#ffc4de"><circle cx="50" cy="20" r="17"/><circle cx="80" cy="42" r="17"/><circle cx="68" cy="78" r="17"/><circle cx="32" cy="78" r="17"/><circle cx="20" cy="42" r="17"/></g><circle cx="50" cy="54" r="24" fill="#ffe58a"/>'),
        chick: sv('<circle cx="50" cy="56" r="38" fill="#ffe98a" stroke="#fff" stroke-width="4"/><path d="M44 70l6 8 6-8z" fill="#ffa14a"/>')
    };
    const SP_TYPES = {
        birthday: { emoji: '🎂', name: 'Ulang tahun', yearly: true }, anniversary: { emoji: '💖', name: 'Anniversary', yearly: true },
        special: { emoji: '🎉', name: 'Hari spesial', yearly: false }, trip: { emoji: '🏖️', name: 'Liburan', yearly: false },
        exam: { emoji: '📝', name: 'Ujian / deadline', yearly: false }, graduation: { emoji: '🎓', name: 'Wisuda', yearly: false }
    };
    // Hari nasional dengan tanggal tetap (off = libur nasional). Hari raya berbasis kalender bulan tidak dimasukkan karena tanggalnya berubah tiap tahun.
    const HOLIDAYS = {
        '01-01': { e: '🎆', t: 'Tahun Baru Masehi', off: true }, '02-14': { e: '💝', t: 'Hari Valentine' }, '03-08': { e: '🌷', t: 'Hari Perempuan Internasional' },
        '04-21': { e: '🌺', t: 'Hari Kartini' }, '05-01': { e: '👷', t: 'Hari Buruh Internasional', off: true }, '05-02': { e: '📚', t: 'Hari Pendidikan Nasional' },
        '06-01': { e: '🦅', t: 'Hari Lahir Pancasila', off: true }, '08-17': { e: '🎉', t: 'Hari Kemerdekaan RI', off: true }, '10-02': { e: '👘', t: 'Hari Batik Nasional' },
        '10-28': { e: '📣', t: 'Hari Sumpah Pemuda' }, '11-10': { e: '🌟', t: 'Hari Pahlawan' }, '11-25': { e: '🍎', t: 'Hari Guru Nasional' },
        '12-22': { e: '💐', t: 'Hari Ibu' }, '12-25': { e: '🎄', t: 'Hari Natal', off: true }
    };

    /* ---------- Validasi & muat/simpan ---------- */
    function cleanSettings(s) {
        s = s && typeof s === 'object' ? s : {};
        const o = JSON.parse(JSON.stringify(DEF));
        if (THEMES.some(t => t.id === s.theme)) o.theme = s.theme;
        if (CAL_THEMES.some(t => t.id === s.calTheme)) o.calTheme = s.calTheme;
        if (SOUNDS[s.alarm]) o.alarm = s.alarm;
        if (typeof s.holidays === 'boolean') o.holidays = s.holidays;
        if (typeof s.floaties === 'boolean') o.floaties = s.floaties;
        Object.keys(DEF_CATS).forEach(k => {
            const c = s.cats && s.cats[k];
            if (c && okEmoji(c.icon)) o.cats[k].icon = c.icon;
            if (c && HEX.test(c.color)) o.cats[k].color = c.color;
        });
        if (s.moods && typeof s.moods === 'object') Object.keys(s.moods).forEach(k => { if (DATE.test(k) && [1, 2, 3, 4, 5].includes(+s.moods[k])) o.moods[k] = +s.moods[k]; });
        if (Array.isArray(s.recent)) o.recent = s.recent.filter(okEmoji).slice(0, 14);
        if (Number.isFinite(+s.lastBackup)) o.lastBackup = +s.lastBackup;
        return o;
    }
    function cleanCal(c) {
        c = c && typeof c === 'object' ? c : {};
        const o = { days: {}, specials: [] };
        if (c.days && typeof c.days === 'object') Object.keys(c.days).forEach(k => {
            if (!DATE.test(k) || !Array.isArray(c.days[k])) return;
            const list = [...new Set(c.days[k].filter(v => (typeof v === 'string' && v.startsWith('s:') && CAL_STK[v.slice(2)]) || okEmoji(v)))].slice(0, 6);
            if (list.length) o.days[k] = list;
        });
        if (Array.isArray(c.specials)) c.specials.forEach(s => {
            if (!s || !DATE.test(s.date) || !SP_TYPES[s.type]) return;
            const id = Number.isFinite(+s.id) ? +s.id : Date.now() + o.specials.length;
            o.specials.push({ id, date: s.date, type: s.type, label: String(s.label || '').slice(0, 60), yearly: !!s.yearly });
        });
        return o;
    }
    const read = (key, fn) => { try { return fn(JSON.parse(localStorage.getItem(key))); } catch (e) { return fn(null); } };
    const NR = window.NR = {
        THEMES, CAL_THEMES, SOUNDS, sounds: SOUNDS, DEF_CATS, PALETTE, CARD_COLORS, EMO, CAL_STK, SP_TYPES, HOLIDAYS, esc, HEX, DATE, okEmoji, loopMs, cleanSettings, cleanCal,
        settings: read(KEY, cleanSettings), cal: read(CALKEY, cleanCal), storageOk: true
    };
    const put = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { NR.storageOk = false; } };
    NR.saveSettings = () => put(KEY, NR.settings);
    NR.saveCal = () => put(CALKEY, NR.cal);

    NR.cat = name => NR.settings.cats[name] || NR.settings.cats.Lainnya;
    // Catatan lama otomatis mendapat field baru; nilai tak valid dibersihkan agar aman dirender
    NR.cleanNote = n => {
        n.emoji = okEmoji(n.emoji) ? n.emoji : '';
        n.color = HEX.test(n.color) ? n.color : '';
        n.alarm = SOUNDS[n.alarm] ? n.alarm : '';
        return n;
    };
    NR.stk = id => CAL_STK[id] || '';
    // Dekorasi kecil untuk tugas selesai: emoji hadiah (berbeda tiap tugas), stempel, dan kilau
    const DONE = ['🌟', '🎉', '💖', '🍀', '🌈', '🏆', '🍓', '🦄'];
    NR.doneDeco = id => `<span class="done-deco" aria-hidden="true"><b>${DONE[Math.abs(+id || 0) % DONE.length]}</b><span class="stamp">Selesai ✓</span><i class="sp1">✨</i><i class="sp2">✦</i></span>`;

    /* ---------- Tema ---------- */
    NR.theme = () => THEMES.find(t => t.id === NR.settings.theme) || THEMES[0];
    NR.applyTheme = function () {
        const t = NR.theme(), root = document.documentElement;
        root.dataset.theme = t.id;
        const m = document.querySelector('meta[name="theme-color"]');
        if (m) m.content = getComputedStyle(root).getPropertyValue('--primary').trim() || '#7c83ff';
        const logo = document.querySelector('#splash .logo');
        if (logo) logo.textContent = t.emoji;
        // Dekorasi melayang di latar (ikut tema)
        const sc = document.querySelector('.scene');
        if (!sc) return;
        sc.querySelectorAll('.fl').forEach(x => x.remove());
        if (!NR.settings.floaties) return;
        const n = innerWidth < 600 ? 6 : 11;
        for (let i = 0; i < n; i++) {
            const s = document.createElement('span');
            s.className = 'fl';
            s.textContent = t.floats[i % t.floats.length];
            s.style.cssText = `left:${(i * 97 / n + Math.random() * 6) % 96}%;top:${8 + (i * 53 + Math.random() * 20) % 80}%;font-size:${18 + Math.random() * 20}px;animation-delay:${-Math.random() * 9}s;animation-duration:${7 + Math.random() * 7}s`;
            sc.appendChild(s);
        }
    };

    /* ---------- Suara ---------- */
    NR.playSound = (c, id) => { try { (SOUNDS[id] || SOUNDS[NR.settings.alarm] || SOUNDS.classic).play(c, c.currentTime + .02); } catch (e) { /* audio tidak tersedia */ } };

    /* ---------- Efek kecil ---------- */
    const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    NR.burst = function (x, y, list, n) {
        if (reduce()) return;
        list = list && list.length ? list : ['✨', '⭐', '💖', '🌸'];
        for (let i = 0; i < (n || 9); i++) {
            const s = document.createElement('span');
            const a = (Math.PI * 2 * i) / (n || 9) + Math.random() * .6, d = 50 + Math.random() * 60;
            s.className = 'burst';
            s.textContent = list[i % list.length];
            s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 30}px;--r:${Math.round(Math.random() * 120 - 60)}deg`;
            document.body.appendChild(s);
            setTimeout(() => s.remove(), 1000);
        }
    };
    NR.tween = function (from, to, ms, fn) {
        if (reduce() || from === to) { fn(to); return; }
        const t0 = performance.now();
        const step = t => {
            const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
            fn(from + (to - from) * e);
            if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };

    /* ---------- Swatch warna ---------- */
    NR.mountSwatches = function (el, list, current, cb, label) {
        const draw = cur => {
            el.innerHTML = list.map(c => `<button type="button" role="radio" aria-checked="${c === cur}" class="sw${c === cur ? ' on' : ''}${c ? '' : ' none'}" data-c="${c}" style="--sw:${c || 'transparent'}" title="${c ? label + ' ' + c : 'Standar'}" aria-label="${c ? label + ' ' + c : 'Standar'}"></button>`).join('');
        };
        draw(current);
        el.onclick = ev => {
            const b = ev.target.closest('.sw');
            if (!b) return;
            draw(b.dataset.c);
            cb(b.dataset.c);
        };
    };

    /* ---------- Pemilih emoji (dialog modal; juga bisa dibuka dari dialog pengaturan) ---------- */
    let pick = null, pickTab = 0;
    function ensurePicker() {
        if (g('emojiDlg')) return g('emojiDlg');
        const d = document.createElement('dialog');
        d.id = 'emojiDlg';
        d.className = 'dlg sheet';
        d.setAttribute('aria-label', 'Pilih emoji');
        d.innerHTML = `<div class="dlg-in"><div class="dlg-head"><b id="emTitle">Pilih emoji</b><button type="button" class="btn-pill" data-x aria-label="Tutup">✕</button></div>
            <div class="dock-sub" id="emTabs"></div><div class="dock-grid" id="emGrid"></div>
            <div class="dlg-foot"><button type="button" class="btn-pill" id="emClear">Hapus pilihan</button></div></div>`;
        document.body.appendChild(d);
        d.addEventListener('click', ev => {
            if (ev.target === d || ev.target.closest('[data-x]')) return d.close();
            const t = ev.target.closest('[data-tab]');
            if (t) { pickTab = +t.dataset.tab; drawPicker(); return; }
            if (ev.target.id === 'emClear') { const cb = pick && pick.onPick; d.close(); if (cb) cb(''); return; }
            const b = ev.target.closest('[data-v]');
            if (!b) return;
            const v = b.dataset.v, cb = pick && pick.onPick;
            if (!v.startsWith('s:')) {
                NR.settings.recent = [v, ...NR.settings.recent.filter(x => x !== v)].slice(0, 14);
                NR.saveSettings();
            }
            d.close();
            if (cb) cb(v);
        });
        return d;
    }
    function groups() {
        const gs = [];
        if (NR.settings.recent.length) gs.push(['🕘 Terakhir', NR.settings.recent]);
        Object.keys(EMO).forEach(k => gs.push([k, EMO[k].split(' ')]));
        if (pick.stickers) gs.push(['🧸 Stiker', Object.keys(CAL_STK).map(k => 's:' + k)]);
        return gs;
    }
    function drawPicker() {
        const gs = groups();
        pickTab = Math.min(pickTab, gs.length - 1);
        g('emTabs').innerHTML = gs.map((x, i) => `<button type="button" class="chip chip-btn${i === pickTab ? ' on' : ''}" data-tab="${i}">${esc(x[0])}</button>`).join('');
        g('emGrid').innerHTML = gs[pickTab][1].map(v => `<button type="button" data-v="${esc(v)}" aria-label="${v.startsWith('s:') ? 'Stiker ' + v.slice(2) : esc(v)}">${v.startsWith('s:') ? CAL_STK[v.slice(2)] : esc(v)}</button>`).join('');
        g('emClear').hidden = !pick.clearable;
    }
    NR.pickEmoji = function (opts) {
        const d = ensurePicker();
        pick = opts;
        pickTab = 0;
        g('emTitle').textContent = opts.title || 'Pilih emoji';
        drawPicker();
        if (!d.open) d.showModal();
    };

    NR.applyTheme();
    addEventListener('storage', ev => {   // tab lain mengganti tema -> ikut berubah
        if (ev.key === KEY) { NR.settings = read(KEY, cleanSettings); NR.applyTheme(); if (NR.afterChange) NR.afterChange(); }
    });
})();
