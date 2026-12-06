/* NoteRemind - fitur personalisasi (dimuat terakhir; memakai fungsi dari script.js, features.js, docs.js).
   Dibungkus IIFE agar tidak bentrok dengan nama global di berkas lain. */
(function () {
    'use strict';
    const esc = NR.esc;

    /* =====================================================================
       1. FORM CATATAN: emoji judul, warna kartu, suara alarm
       ===================================================================== */
    function fillAlarm() {
        const sel = $('alarm'), v = sel.value;
        sel.innerHTML = `<option value="">Ikuti pengaturan (${esc(NR.sounds[NR.settings.alarm].name)})</option>`
            + Object.entries(NR.sounds).map(([k, s]) => `<option value="${k}">${s.emoji} ${esc(s.name)}</option>`).join('');
        sel.value = v;
        if (sel.value !== v) sel.value = '';
    }
    NR.syncForm = function () {
        const em = $('noteEmoji').value, b = $('emojiBtn');
        b.textContent = em || '🙂';
        b.classList.toggle('empty', !em);
        NR.mountSwatches($('colorPick'), NR.CARD_COLORS, $('noteColor').value, c => { $('noteColor').value = c; }, 'Warna kartu');
        fillAlarm();
    };
    $('emojiBtn').onclick = () => NR.pickEmoji({ title: 'Emoji untuk judul tugas', clearable: true, onPick: v => { $('noteEmoji').value = v; NR.syncForm(); $('title').focus(); } });
    $('alarmTest').onclick = () => ring($('alarm').value || undefined);

    // Dipanggil saat pengaturan berubah (juga dari tab lain): segarkan semua halaman
    NR.afterChange = function () {
        NR.applyTheme();
        $('calTheme').value = NR.settings.calTheme;
        NR.syncForm();
        renderNotes();                       // memanggil refreshViews() => dashboard & kalender ikut diperbarui
        if (typeof renderDocs === 'function') renderDocs();
    };

    /* =====================================================================
       2. DIALOG TEMA & PENGATURAN
       ===================================================================== */
    function renderSettings() {
        const S = NR.settings;
        $('settingsBody').innerHTML = `
            <div class="dlg-head"><h2>🎨 Tema &amp; pengaturan</h2><button type="button" class="btn-pill" data-x aria-label="Tutup">✕</button></div>
            <section class="set-sec"><h3>Tema aplikasi</h3><p class="muted">Berlaku untuk semua halaman dan tersimpan otomatis.</p>
                <div class="theme-grid" role="radiogroup" aria-label="Tema aplikasi">${NR.THEMES.map(t => `
                    <button type="button" role="radio" aria-checked="${t.id === S.theme}" class="theme-card${t.id === S.theme ? ' on' : ''}" data-tid="${t.id}">
                        <span class="tc-prev" data-pv="${t.id}"><span class="tc-emoji" aria-hidden="true">${t.emoji}</span><i></i><i></i><i></i></span>
                        <span class="tc-name">${t.name}</span><small>${t.hint}</small></button>`).join('')}</div></section>
            <section class="set-sec"><h3>Suara alarm bawaan</h3>
                <div class="sound-list" role="radiogroup" aria-label="Suara alarm bawaan">${Object.entries(NR.sounds).map(([k, s]) => `
                    <div class="sound-item${k === S.alarm ? ' on' : ''}"><label><input type="radio" name="alarmSet" value="${k}"${k === S.alarm ? ' checked' : ''}><span>${s.emoji} ${esc(s.name)}</span></label>
                    <button type="button" class="btn-pill" data-play="${k}" aria-label="Putar ${esc(s.name)}">▶</button></div>`).join('')}</div>
                <p class="muted">Tiap catatan bisa memakai suara sendiri lewat formulir catatan.</p></section>
            <section class="set-sec"><h3>Kategori: ikon &amp; warna</h3>
                <div class="cat-list">${Object.keys(NR.DEF_CATS).map(k => `
                    <div class="cat-row"><button type="button" class="emoji-btn" data-cat-icon="${k}" aria-label="Ganti ikon kategori ${k}">${esc(S.cats[k].icon)}</button><b>${k}</b>
                    <div class="swatches" data-cat-sw="${k}" role="radiogroup" aria-label="Warna kategori ${k}"></div>
                    <input type="color" class="color-in" data-cat-color="${k}" value="${S.cats[k].color}" aria-label="Warna lain untuk ${k}"></div>`).join('')}</div></section>
            <section class="set-sec"><h3>Tampilan</h3>
                <label class="switch"><input type="checkbox" id="setFloat"${S.floaties ? ' checked' : ''}><span>Dekorasi melayang di latar</span></label>
                <label class="switch"><input type="checkbox" id="setHol"${S.holidays ? ' checked' : ''}><span>Tampilkan hari nasional di kalender</span></label>
                <div class="set-reset"><button type="button" class="btn-pill" id="setReset">Kembalikan tampilan ke awal</button><small class="muted">Catatan, dokumen, dan dekorasi kalender tidak ikut terhapus.</small></div></section>`;
        mountCatSwatches();
    }
    function mountCatSwatches() {
        document.querySelectorAll('[data-cat-sw]').forEach(el => {
            const k = el.dataset.catSw;
            NR.mountSwatches(el, NR.PALETTE, NR.settings.cats[k].color, c => setCat(k, { color: c }), 'Warna ' + k);
        });
    }
    function setCat(k, patch) {
        Object.assign(NR.settings.cats[k], patch);
        NR.saveSettings();
        const ci = document.querySelector(`[data-cat-color="${k}"]`);
        if (ci) ci.value = NR.settings.cats[k].color;
        const ib = document.querySelector(`[data-cat-icon="${k}"]`);
        if (ib) ib.textContent = NR.settings.cats[k].icon;
        NR.afterChange();
    }
    const dlg = $('settingsDlg');
    $('settingsBtn').onclick = () => { renderSettings(); dlg.showModal(); };
    dlg.addEventListener('click', ev => {
        if (ev.target === dlg || ev.target.closest('[data-x]')) return dlg.close();
        const th = ev.target.closest('[data-tid]');
        if (th) {
            NR.settings.theme = th.dataset.tid;
            NR.saveSettings();
            dlg.querySelectorAll('.theme-card').forEach(c => { const on = c === th; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); });
            NR.afterChange();
            return;
        }
        const pl = ev.target.closest('[data-play]');
        if (pl) return ring(pl.dataset.play);
        const ic = ev.target.closest('[data-cat-icon]');
        if (ic) return NR.pickEmoji({ title: 'Ikon kategori ' + ic.dataset.catIcon, onPick: v => { if (v) setCat(ic.dataset.catIcon, { icon: v }); } });
        if (ev.target.id === 'setReset' && confirm('Kembalikan tema, suara alarm, ikon & warna kategori ke pengaturan awal? Data Anda tidak akan dihapus.')) {
            const S = NR.settings;
            NR.settings = NR.cleanSettings({ moods: S.moods, recent: S.recent, lastBackup: S.lastBackup });
            NR.saveSettings();
            renderSettings();
            NR.afterChange();
        }
    });
    dlg.addEventListener('change', ev => {
        const t = ev.target;
        if (t.name === 'alarmSet') {
            NR.settings.alarm = t.value; NR.saveSettings();
            dlg.querySelectorAll('.sound-item').forEach(r => r.classList.toggle('on', r.contains(t)));
            ring(t.value); fillAlarm();
        } else if (t.id === 'setFloat') { NR.settings.floaties = t.checked; NR.saveSettings(); NR.applyTheme(); }
        else if (t.id === 'setHol') { NR.settings.holidays = t.checked; NR.saveSettings(); NR.afterChange(); }
        else if (t.dataset.catColor) setCat(t.dataset.catColor, { color: t.value }), mountCatSwatches();
    });

    /* =====================================================================
       3. DASHBOARD: maskot, motivasi harian, mood, progres kategori
       ===================================================================== */
    const QUOTES = [
        ['Langkah kecil setiap hari lebih berarti daripada rencana besar yang tidak pernah dimulai.', '🌱'],
        ['Tidak perlu sempurna. Selesai lebih baik daripada menunggu sempurna.', '✅'],
        ['Hari ini cukup lakukan satu hal dengan sepenuh hati.', '💖'],
        ['Istirahat bukan tanda menyerah, melainkan bagian dari perjalanan.', '☁️'],
        ['Kamu sudah melangkah sejauh ini. Teruskan pelan-pelan.', '🐢'],
        ['Tugas besar terasa ringan kalau dipecah menjadi bagian-bagian kecil.', '🧩'],
        ['Mulai dulu, rapikan belakangan.', '🚀'],
        ['Setiap centang kecil adalah kemenangan kecil.', '⭐'],
        ['Bunga pun tidak mekar dalam semalam.', '🌷'],
        ['Fokus pada langkah berikutnya, bukan seluruh perjalanan.', '🧭'],
        ['Kamu tidak harus cepat. Kamu hanya perlu terus berjalan.', '🦋'],
        ['Hari yang berat pun akan lewat. Kerjakan yang bisa kamu kerjakan.', '🌈'],
        ['Rapikan satu hal kecil, pikiranmu ikut lebih lega.', '🧹'],
        ['Konsisten kecil mengalahkan semangat besar yang cepat padam.', '🔥'],
        ['Percaya pada dirimu yang sudah berusaha sampai hari ini.', '🧸'],
        ['Satu tugas selesai berarti satu beban berkurang.', '🎈'],
        ['Kesalahan hanyalah tanda bahwa kamu sedang belajar.', '📚'],
        ['Jadwal yang jelas membuat hati lebih tenang.', '🗓️'],
        ['Minum air, tarik napas, lalu lanjutkan.', '💧'],
        ['Kamu layak merayakan kemajuan sekecil apa pun.', '🎉'],
        ['Mulai dari yang paling mudah untuk membangun semangat.', '🍀'],
        ['Hari ini adalah halaman baru. Tulis sesuatu yang kamu banggakan.', '📓'],
        ['Tidak apa-apa pelan, asal tidak berhenti.', '🐌'],
        ['Rencanakan dengan jelas, kerjakan dengan tenang.', '🌿'],
        ['Kamu lebih kuat dari daftar tugasmu.', '💪'],
        ['Satu senyuman bisa mengubah suasana hari.', '😊'],
        ['Beri dirimu waktu untuk bernapas, lalu lanjutkan dengan senang hati.', '🍵'],
        ['Disiplin kecil hari ini adalah hadiah untuk dirimu besok.', '🎁'],
        ['Setiap pagi adalah kesempatan untuk mencoba lagi.', '🌞'],
        ['Selesaikan satu, lalu istirahat sebentar. Kamu hebat.', '🏆'],
        ['Mimpi besar dimulai dari catatan kecil.', '✨']
    ];
    const MOODS = [['😢', 'Sedih'], ['😕', 'Kurang baik'], ['😐', 'Biasa saja'], ['🙂', 'Baik'], ['🥰', 'Senang sekali']];
    const MOOD_REPLY = ['Hari yang berat ya. Istirahat sebentar, kamu sudah berusaha. 🤗', 'Pelan-pelan saja. Satu tugas kecil sudah cukup hari ini. 🌱',
        'Hari biasa juga berharga. Tetap melangkah ya. ☕', 'Bagus! Pertahankan ritme baikmu. ✨', 'Senang mendengarnya! Bawa semangat itu seharian. 🌈'];
    const CHEER = ['💪', '🌟', '💖', '👏', '🔥', '🌈'];

    const ACC = { classic: [['🔔', 80, 36, 26]], pink: [['🎀', 116, 42, 32]], flower: [['🌸', 54, 42, 22], ['🌼', 80, 34, 24], ['🌸', 106, 42, 22]],
        bear: [['🍯', 36, 152, 30]], cloud: [['☁️', 80, 28, 38]], butterfly: [['🦋', 118, 42, 30]], minimal: [['✏️', 118, 48, 28]] };
    const MOOD_LABEL = { sleepy: 'mengantuk', happy: 'senang', cheer: 'bersemangat', party: 'merayakan', worry: 'khawatir' };
    function mascot(mood) {
        const ink = '#3a2f55', raised = mood === 'cheer' || mood === 'party';
        const eyes = {
            happy: `<ellipse class="eye" cx="64" cy="78" rx="5" ry="6.5" fill="${ink}"/><ellipse class="eye" cx="96" cy="78" rx="5" ry="6.5" fill="${ink}"/><circle cx="66" cy="75.5" r="1.8" fill="#fff"/><circle cx="98" cy="75.5" r="1.8" fill="#fff"/>`,
            cheer: `<path d="M57 82q7-11 14 0M89 82q7-11 14 0" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
            sleepy: `<path d="M57 79q7 6 14 0M89 79q7 6 14 0" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
            worry: `<ellipse class="eye" cx="64" cy="80" rx="5" ry="6.5" fill="${ink}"/><ellipse class="eye" cx="96" cy="80" rx="5" ry="6.5" fill="${ink}"/><path d="M56 66l15 4M104 66l-15 4" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`
        };
        eyes.party = eyes.cheer;
        const mouth = {
            happy: `<path d="M72 98q8 8 16 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
            cheer: `<path d="M71 96q9 15 18 0z" fill="#ff8aa6" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`,
            sleepy: `<ellipse cx="80" cy="99" rx="3.5" ry="4.5" fill="${ink}"/>`,
            worry: `<path d="M72 102q8-7 16 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`
        };
        mouth.party = mouth.cheer;
        const extra = { sleepy: '<text class="zz" x="124" y="40" font-size="20" fill="#8a8fff" font-weight="800">z</text><text class="zz z2" x="136" y="26" font-size="15" fill="#8a8fff" font-weight="800">z</text>',
            worry: '<text x="122" y="64" font-size="20">💦</text>', party: '<text class="spark" x="26" y="34" font-size="22">🎉</text><text class="spark s2" x="132" y="30" font-size="20">✨</text>',
            cheer: '<text class="spark" x="130" y="34" font-size="20">✨</text>', happy: '' }[mood];
        const arm = (x, rot) => `<ellipse class="fur" cx="${x}" cy="${raised ? 104 : 136}" rx="11" ry="18" transform="rotate(${rot} ${x} ${raised ? 104 : 136})"/>`;
        const acc = (ACC[NR.settings.theme] || ACC.classic).map(([t, x, y, s]) => `<text class="acc" x="${x}" y="${y}" font-size="${s}" text-anchor="middle">${t}</text>`).join('');
        return `<svg class="mascot ${mood}" viewBox="0 0 160 170" role="img" aria-label="Maskot Momo sedang ${MOOD_LABEL[mood]}">
            <g class="mbody">
                ${arm(34, raised ? -40 : 18)}${arm(126, raised ? 40 : -18)}
                <ellipse class="fur" cx="80" cy="142" rx="40" ry="28"/><ellipse class="fur2" cx="80" cy="148" rx="24" ry="18"/>
                <circle class="fur" cx="38" cy="46" r="19"/><circle class="fur2" cx="38" cy="46" r="10"/><circle class="fur" cx="122" cy="46" r="19"/><circle class="fur2" cx="122" cy="46" r="10"/>
                <ellipse class="fur" cx="80" cy="86" rx="54" ry="48"/><ellipse class="fur2" cx="80" cy="100" rx="22" ry="16"/>
                <ellipse cx="46" cy="96" rx="9" ry="5.5" fill="#ff9fb8" opacity=".7"/><ellipse cx="114" cy="96" rx="9" ry="5.5" fill="#ff9fb8" opacity=".7"/>
                <ellipse cx="80" cy="91" rx="6.5" ry="4.8" fill="${ink}"/>
                ${eyes[mood]}${mouth[mood]}${acc}
            </g>${extra}</svg>`;
    }

    let heroSig = '', motivSig = '', catSig = '', quoteShift = 0;
    const hello = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };

    function renderHero(d) {
        const { total, done, late, pct } = d, tk = todayStr();
        const mood = total === 0 ? 'sleepy' : late > 0 ? 'worry' : done === total ? 'party' : pct >= 60 ? 'cheer' : 'happy';
        const msg = { sleepy: 'Belum ada catatan. Tulis satu hal kecil untuk memulai hari ini.',
            worry: `Ada ${late} tugas yang lewat waktu. Selesaikan satu per satu, kamu pasti bisa.`,
            party: 'Semua tugas selesai! Saatnya istirahat dan hadiahi dirimu.',
            cheer: `Hebat, sudah ${pct}% selesai. Sedikit lagi!`,
            happy: `Ada ${total - done} tugas menunggu. Mulai dari yang paling mudah.` }[mood];
        const em = { sleepy: '🌱', worry: '💪', party: '🎉', cheer: '🌟', happy: '😊' }[mood];
        const now = new Date();
        const todayN = notes.filter(n => !n.completed && n.reminderDate && n.reminderDate.slice(0, 10) === tk).length;
        const next = notes.filter(n => !n.completed && n.reminderDate && new Date(n.reminderDate) >= now).sort((a, b) => a.reminderDate.localeCompare(b.reminderDate))[0];
        const m = NR.settings.moods[tk] || 0, greet = hello();
        const sig = [mood, total, done, late, todayN, next ? next.id + next.reminderDate + next.title : '', m, NR.settings.theme, greet, JSON.stringify(NR.settings.moods)].join('|');
        if (sig === heroSig) return;
        heroSig = sig;
        const week = [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); return [ymd(x), x.toLocaleDateString('id-ID', { weekday: 'short' })]; });
        $('dashHero').innerHTML = `
            <button type="button" class="hero-art" data-mascot aria-label="Sapa maskot">${mascot(mood)}</button>
            <div class="hero-txt">
                <p class="greet">${greet}! ${em}</p>
                <h3 class="hero-msg">${esc(msg)}</h3>
                <div class="hero-chips"><span class="chip">📅 Hari ini: ${todayN} pengingat</span>${next ? `<span class="chip">⏰ Berikutnya: ${esc(next.title)} • ${esc(formatDate(next.reminderDate))}</span>` : ''}</div>
                <div class="mood"><span class="mood-q">Bagaimana perasaanmu hari ini?</span>
                    <div class="mood-row" role="radiogroup" aria-label="Mood hari ini">${MOODS.map(([e, l], i) => `<button type="button" role="radio" aria-checked="${m === i + 1}" class="mood-btn${m === i + 1 ? ' on' : ''}" data-mood="${i + 1}" title="${l}" aria-label="${l}">${e}</button>`).join('')}</div>
                    <p class="mood-reply" aria-live="polite">${m ? esc(MOOD_REPLY[m - 1]) : 'Pilih emoji yang paling mewakili harimu.'}</p>
                    <div class="mood-week" aria-label="Mood 7 hari terakhir">${week.map(([k, l]) => { const v = NR.settings.moods[k]; return `<span title="${l}${v ? ': ' + MOODS[v - 1][1] : ''}"><i>${v ? MOODS[v - 1][0] : '·'}</i><small>${l}</small></span>`; }).join('')}</div>
                </div>
            </div>`;
    }
    $('dashHero').addEventListener('click', ev => {
        const mb = ev.target.closest('[data-mood]');
        if (mb) {
            NR.settings.moods[todayStr()] = +mb.dataset.mood;
            NR.saveSettings();
            NR.burst(ev.clientX, ev.clientY, [MOODS[mb.dataset.mood - 1][0], '✨', '💖'], 8);
            renderHero(lastDash);
            return;
        }
        const ma = ev.target.closest('[data-mascot]');
        if (ma) {
            const r = ma.getBoundingClientRect();
            ma.classList.remove('hop'); void ma.offsetWidth; ma.classList.add('hop');   // maskot melompat
            NR.burst(r.left + r.width / 2, r.top + r.height / 3, CHEER, 9);
        }
    });

    function renderMotiv() {
        const day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
        const i = (day + quoteShift) % QUOTES.length, sig = i + '|' + NR.settings.theme;
        if (sig === motivSig) return;
        motivSig = sig;
        const [q, e] = QUOTES[i];
        $('motiv').innerHTML = `<div class="mv-ic" aria-hidden="true">${e}</div>
            <div class="mv-body"><h3>Motivasi hari ini</h3><blockquote>${esc(q)}</blockquote></div>
            <div class="mv-act"><button type="button" class="btn-pill" data-q="next">🔄 Kutipan lain</button><button type="button" class="btn-pill" data-q="copy">📋 Salin</button></div>`;
    }
    $('motiv').addEventListener('click', async ev => {
        const b = ev.target.closest('[data-q]');
        if (!b) return;
        if (b.dataset.q === 'next') { quoteShift++; renderMotiv(); NR.burst(ev.clientX, ev.clientY, ['✨', '⭐'], 5); return; }
        const t = $('motiv').querySelector('blockquote').textContent;
        try { await navigator.clipboard.writeText(t); b.textContent = '✓ Tersalin'; } catch (e) { b.textContent = 'Tidak bisa menyalin'; }
        setTimeout(() => { b.textContent = '📋 Salin'; }, 1500);
    });

    function renderCatProg(fresh) {
        const rows = CATS.map(c => { const l = notes.filter(n => n.category === c); return { c, t: l.length, d: l.filter(n => n.completed).length }; }).filter(r => r.t);
        const sig = JSON.stringify([rows, NR.settings.cats]);
        if (!fresh && sig === catSig) return;
        catSig = sig;
        $('catProg').innerHTML = rows.length ? rows.map(r => `<button type="button" class="cp-row" data-cat="${esc(r.c)}" style="--cc:${NR.cat(r.c).color}" title="Buka catatan kategori ${esc(r.c)}">
            <span class="cp-l">${esc(NR.cat(r.c).icon)} ${esc(r.c)}</span><span class="cp-bar"><i style="width:0" data-w="${Math.round(r.d / r.t * 100)}"></i></span><span class="cp-n">${r.d}/${r.t}</span></button>`).join('')
            : '<p class="muted">Belum ada catatan. Progres tiap kategori akan muncul di sini.</p>';
        requestAnimationFrame(() => requestAnimationFrame(() => $('catProg').querySelectorAll('i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; })));
    }
    $('catProg').addEventListener('click', ev => {
        const b = ev.target.closest('[data-cat]');
        if (!b) return;
        $('searchInput').value = ''; $('filterStatus').value = 'all'; $('filterCat').value = b.dataset.cat;
        switchView('notes'); renderNotes();
        $('notesList').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    let lastDash = { total: 0, done: 0, late: 0, pct: 0 };
    NR.dashExtras = function (d) {
        lastDash = d;
        if (d.fresh) { heroSig = motivSig = catSig = ''; }
        renderHero(d); renderMotiv(); renderCatProg(d.fresh);
        showLast();
    };

    /* =====================================================================
       4. KALENDER: emoji/stiker per tanggal & hari spesial
       ===================================================================== */
    let decoSig = '';
    NR.renderCalDeco = function () {
        const k = calSel, items = NR.cal.days[k] || [], sig = k + '|' + items.join(',');
        if (sig === decoSig && $('calDeco').children.length) return;       // jangan menimpa isian formulir yang sedang diketik
        decoSig = sig;
        $('calDeco').innerHTML = `
            <h3>✨ Hias tanggal ini</h3>
            <p class="muted" style="margin-bottom:12px">Tandai kegiatan dengan emoji atau stiker (maksimal 6 per tanggal). Tampil di kotak tanggal kalender.</p>
            <div class="deco-chips">${items.map((v, i) => `<button type="button" class="deco-chip" data-rm="${i}" aria-label="Hapus ${v.startsWith('s:') ? 'stiker ' + v.slice(2) : esc(v)}">${v.startsWith('s:') ? NR.stk(v.slice(2)) : esc(v)}<i aria-hidden="true">✕</i></button>`).join('')}
                <button type="button" class="btn-pill" id="dcAdd"${items.length >= 6 ? ' disabled' : ''}>＋ Emoji / stiker</button></div>
            <div class="sp-form"><h4>🎂 Tambah hari spesial</h4>
                <div class="form-row"><div class="form-group"><label for="spType">Jenis</label><select id="spType">${Object.entries(NR.SP_TYPES).map(([id, t]) => `<option value="${id}">${t.emoji} ${t.name}</option>`).join('')}</select></div>
                <div class="form-group"><label for="spLabel">Nama (opsional)</label><input type="text" id="spLabel" maxlength="60" placeholder="Contoh: Ulang tahun Ibu"></div></div>
                <label class="chk"><input type="checkbox" id="spYearly" checked> Ulangi setiap tahun</label>
                <button type="button" class="btn-primary" id="spSave">Simpan hari spesial</button></div>`;
    };
    $('calDeco').addEventListener('click', ev => {
        const rm = ev.target.closest('[data-rm]');
        if (rm) {
            const l = (NR.cal.days[calSel] || []).slice();
            l.splice(+rm.dataset.rm, 1);
            if (l.length) NR.cal.days[calSel] = l; else delete NR.cal.days[calSel];
            NR.saveCal(); renderCal();
            return;
        }
        if (ev.target.closest('#dcAdd')) {
            const day = calSel;
            NR.pickEmoji({ title: 'Emoji / stiker untuk ' + day, stickers: true, onPick: v => {
                if (!v) return;
                const l = NR.cal.days[day] || [];
                if (l.length < 6 && !l.includes(v)) NR.cal.days[day] = [...l, v];
                NR.saveCal(); renderCal();
            } });
            return;
        }
        if (ev.target.closest('#spSave')) {
            const type = $('spType').value, label = $('spLabel').value.trim().slice(0, 60);
            NR.cal.specials.push({ id: Date.now(), date: calSel, type, label, yearly: $('spYearly').checked });
            NR.saveCal();
            $('spLabel').value = '';
            renderCal();
            const r = ev.target.getBoundingClientRect();
            NR.burst(r.left + r.width / 2, r.top, type === 'birthday' ? ['🎂', '🎈', '🎉'] : ['🎉', '✨', '⭐'], 12);
        }
    });
    $('calDeco').addEventListener('change', ev => { if (ev.target.id === 'spType') $('spYearly').checked = NR.SP_TYPES[ev.target.value].yearly; });

    /* =====================================================================
       5. BACKUP LENGKAP & PEMULIHAN (aman: hanya menggabungkan, tidak menimpa)
       ===================================================================== */
    // --- Pembersih data impor: isi backup tidak dipercaya begitu saja (mencegah skrip tersisip lewat file) ---
    const BAD_TAGS = 'script,iframe,frame,frameset,object,embed,link,meta,style,base,form,input,button,textarea,select,audio,video,source,svg,math,template,noscript';
    function stripAttrs(root, svgMode) {
        [root, ...root.querySelectorAll('*')].forEach(el => {      // termasuk elemen akar itu sendiri
            [...el.attributes].forEach(a => {
                const n = a.name.toLowerCase(), v = a.value.replace(/[\u0000-\u0020\u00a0]+/g, '').toLowerCase();
                if (n.startsWith('on') || n === 'srcdoc' || n === 'formaction') el.removeAttribute(a.name);
                else if (svgMode && (n === 'href' || n === 'xlink:href')) el.removeAttribute(a.name);
                else if (['href', 'src', 'xlink:href', 'action', 'data', 'background', 'poster'].includes(n)
                    && (/^(javascript|vbscript):/.test(v) || (/^data:/.test(v) && !/^data:image\/(png|jpe?g|gif|webp);/.test(v)))) el.removeAttribute(a.name);
                else if (n === 'style' && /(expression\(|javascript:|@import|behavior:|-moz-binding)/i.test(a.value)) el.removeAttribute(a.name);
            });
        });
    }
    function cleanHtml(html) {
        const doc = new DOMParser().parseFromString('<body>' + String(html == null ? '' : html) + '</body>', 'text/html');   // dokumen inert: skrip tidak jalan
        doc.body.querySelectorAll(BAD_TAGS).forEach(n => n.remove());
        stripAttrs(doc.body, false);
        return doc.body.innerHTML;
    }
    function cleanSvg(str) {
        if (typeof str !== 'string' || str.length > 60000) return '';
        const doc = new DOMParser().parseFromString('<body>' + str + '</body>', 'text/html'), svg = doc.body.querySelector('svg');
        if (!svg) return '';
        svg.querySelectorAll('script,foreignObject,style,iframe,object,embed,animate,set,animateTransform,animateMotion,use,image,a').forEach(n => n.remove());
        stripAttrs(svg, true);
        if (/^(javascript|vbscript):/i.test(svg.getAttribute('href') || '')) svg.removeAttribute('href');
        return svg.outerHTML;
    }
    const num = (x, lo, hi, d) => Number.isFinite(+x) && x !== null && x !== '' ? Math.min(hi, Math.max(lo, +x)) : d;
    const DOC_THEMES = ['plain', 'pink', 'flower', 'bear', 'cloud', 'butterfly', 'minimal'];
    function cleanDeco(list) {
        if (!Array.isArray(list)) return [];
        const out = [], used = new Set();
        list.slice(0, 500).forEach(it => {
            if (!it || typeof it !== 'object' || !['emoji', 'svg', 'img', 'tape', 'note', 'frame'].includes(it.type)) return;
            let v = it.v;
            if (it.type === 'emoji') { if (!NR.okEmoji(v)) return; }
            else if (it.type === 'img') { if (typeof v !== 'string' || !/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) return; }
            else if (it.type === 'tape' || it.type === 'note') { if (!NR.HEX.test(v)) return; }
            else { v = cleanSvg(v); if (!v) return; }
            let id = Number.isFinite(+it.id) && +it.id > 0 ? Math.round(+it.id) : Date.now() + out.length;
            while (used.has(id)) id++;
            used.add(id);
            const o = { id, type: it.type, v, x: num(it.x, -.5, 1.5, .3), y: num(it.y, 0, 1e5, 40), w: num(it.w, .02, 1.5, .2), rot: num(it.rot, -360, 360, 0), z: Math.round(num(it.z, 1, 9999, 1)) };
            if (it.ar != null && Number.isFinite(+it.ar)) o.ar = num(it.ar, .1, 10, 1);
            if (it.type === 'note') o.text = String(it.text || '').slice(0, 2000);
            out.push(o);
        });
        return out;
    }
    function cleanDoc(d) {
        if (!d || typeof d !== 'object' || !Number.isFinite(+d.id) || +d.id <= 0) return null;
        const t = Number.isFinite(+d.createdAt) ? +d.createdAt : Date.now();
        return { id: Math.round(+d.id), title: String(d.title == null ? '' : d.title).slice(0, 300), html: cleanHtml(d.html), folder: String(d.folder || '').slice(0, 80),
            bg: NR.HEX.test(d.bg) ? d.bg : '#ffffff', theme: DOC_THEMES.includes(d.theme) ? d.theme : 'plain', deco: cleanDeco(d.deco),
            createdAt: t, updatedAt: Number.isFinite(+d.updatedAt) ? +d.updatedAt : t };
    }
    NR._clean = { cleanHtml, cleanSvg, cleanDeco, cleanDoc };      // dipakai pengujian

    // --- Ekspor ---
    function showLast() {
        const t = NR.settings.lastBackup, el = $('lastBackup');
        if (!el) return;
        el.textContent = t ? `Backup lengkap terakhir: ${new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}${Date.now() - t > 7 * 864e5 ? ' (sudah lebih dari 7 hari, sebaiknya backup lagi)' : ''}`
            : 'Belum pernah membuat backup lengkap.';
    }
    $('expFull').onclick = async () => {
        try {
            if (typeof docOpen !== 'undefined' && docOpen) await flush();      // simpan dulu dokumen yang sedang dibuka
            const all = await dbAll();
            const data = { app: 'NoteRemind', version: 3, exportedAt: new Date().toISOString(), notes, folders, docs: all, settings: NR.settings, calendar: NR.cal };
            const json = JSON.stringify(data);
            const media = all.reduce((s, d) => s + ((String(d.html).match(/<img\b/g) || []).length) + (d.deco || []).length, 0);
            download(`noteremind-backup-lengkap-${todayStr()}.json`, json, 'application/json');
            NR.settings.lastBackup = Date.now();
            NR.saveSettings();
            showLast();
            say(`Backup lengkap tersimpan: ${notes.length} catatan, ${all.length} dokumen (${media} gambar/stiker/dekorasi), ${folders.length} folder • ${Math.max(1, Math.round(json.length / 1024))} KB.`);
        } catch (e) { say('Backup gagal dibuat: ' + (e && e.message ? e.message : e)); }
    };

    // --- Impor / pemulihan ---
    const PRI = ['high', 'medium', 'low'], REPS = ['none', 'daily', 'weekly', 'monthly'];
    function importNotes(arr) {
        const ids = new Set(notes.map(n => n.id));
        let added = 0;
        arr.forEach((n, i) => {
            if (!n || typeof n !== 'object' || !n.title) return;
            const id = Number.isFinite(+n.id) && +n.id > 0 ? +n.id : Date.now() + i;
            if (ids.has(id)) return;
            notes.push(NR.cleanNote({ category: 'Lainnya', repeat: 'none', priority: 'medium', content: '', completed: false, notified: false, createdAt: id, ...n, id,
                title: String(n.title), content: String(n.content == null ? '' : n.content), category: String(n.category || 'Lainnya'),
                priority: PRI.includes(n.priority) ? n.priority : 'medium', repeat: REPS.includes(n.repeat) ? n.repeat : 'none',
                reminderDate: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(n.reminderDate || '') ? n.reminderDate : '', completed: !!n.completed }));
            ids.add(id);
            added++;
        });
        if (added) saveNotes();
        return added;
    }
    async function importDocs(list, extraFolders) {
        const existing = await dbAll(), byId = new Map(existing.map(d => [d.id, d]));
        const r = { added: 0, same: 0, copies: 0, folders: 0 }, want = [];
        for (const raw of list) {
            const c = cleanDoc(raw);
            if (!c) continue;
            const ex = byId.get(c.id);
            if (!ex) { await dbPut(c); byId.set(c.id, c); r.added++; }
            else if (cleanHtml(ex.html) === c.html && (ex.title || '') === c.title && JSON.stringify(cleanDeco(ex.deco)) === JSON.stringify(c.deco)) { r.same++; }
            else {   // id sama tetapi isi berbeda: simpan sebagai salinan, dokumen yang ada tidak disentuh
                let nid = Date.now();
                while (byId.has(nid)) nid++;
                const copy = { ...c, id: nid, title: (c.title || 'Tanpa judul') + ' (pemulihan)' };
                await dbPut(copy); byId.set(nid, copy); r.copies++;
            }
            if (c.folder) want.push(c.folder);
        }
        [...extraFolders, ...want].filter(f => typeof f === 'string' && f.trim()).map(f => f.trim().slice(0, 80)).forEach(f => { if (!folders.includes(f)) { folders.push(f); r.folders++; } });
        saveFolders();
        docs = await dbAll();
        return r;
    }
    function importCalendar(raw) {
        const inc = NR.cleanCal(raw);
        let n = 0;
        Object.keys(inc.days).forEach(k => {
            const cur2 = NR.cal.days[k] || [], merged = [...new Set([...cur2, ...inc.days[k]])].slice(0, 6);
            n += merged.length - cur2.length;
            if (merged.length) NR.cal.days[k] = merged;
        });
        inc.specials.forEach(s => {
            const dup = NR.cal.specials.some(x => x.id === s.id || (x.date === s.date && x.type === s.type && x.label === s.label && x.yearly === s.yearly));
            if (!dup) { NR.cal.specials.push(s); n++; }
        });
        NR.saveCal();
        return n;
    }
    const LOOK = s => JSON.stringify([s.theme, s.calTheme, s.alarm, s.holidays, s.floaties, s.cats]);
    function importSettings(raw) {
        const inc = NR.cleanSettings(raw), S = NR.settings;
        Object.keys(inc.moods).forEach(k => { if (!S.moods[k]) S.moods[k] = inc.moods[k]; });      // mood: gabungkan
        inc.recent.forEach(e => { if (!S.recent.includes(e)) S.recent.push(e); });
        S.recent = S.recent.slice(0, 14);
        let applied = false;
        if (LOOK(inc) !== LOOK(S) && confirm('Backup ini membawa tema, suara alarm, dan warna kategori yang berbeda dari pengaturan Anda sekarang.\n\nTerapkan pengaturan dari backup?\n(Batal = pertahankan pengaturan Anda saat ini)')) {
            Object.assign(S, { theme: inc.theme, calTheme: inc.calTheme, alarm: inc.alarm, holidays: inc.holidays, floaties: inc.floaties, cats: inc.cats });
            applied = true;
        }
        NR.saveSettings();
        return applied;
    }
    async function importData(data) {
        const arr = Array.isArray(data) ? data : (data && Array.isArray(data.notes) ? data.notes : null);
        const hasDocs = !!(data && !Array.isArray(data) && Array.isArray(data.docs));
        const hasMore = !!(data && !Array.isArray(data) && (data.settings || data.calendar || Array.isArray(data.folders)));
        if (!arr && !hasDocs && !hasMore) throw new Error('format');
        if (typeof docOpen !== 'undefined' && docOpen) await flush();
        const out = [];
        if (arr) { const a = importNotes(arr); out.push(`${a} catatan ditambahkan` + (arr.length - a ? ` (${arr.length - a} dilewati karena sudah ada)` : '')); }
        if (hasDocs || (data && Array.isArray(data.folders))) {
            const r = await importDocs(hasDocs ? data.docs : [], Array.isArray(data.folders) ? data.folders : []);
            if (hasDocs) out.push(`${r.added} dokumen My Notes dipulihkan` + (r.same ? `, ${r.same} sudah ada` : '') + (r.copies ? `, ${r.copies} disimpan sebagai salinan karena isinya berbeda` : ''));
            if (r.folders) out.push(`${r.folders} folder ditambahkan`);
        }
        if (data && data.calendar) { const n = importCalendar(data.calendar); out.push(`${n} dekorasi/hari spesial kalender digabungkan`); }
        if (data && data.settings) out.push(importSettings(data.settings) ? 'pengaturan tema diterapkan' : 'pengaturan Anda dipertahankan');
        NR.afterChange();
        return out.join(' • ') + '.';
    }
    NR.importData = importData;
    NR.importFile = async function (f) {
        let data;
        try { data = JSON.parse(await f.text()); } catch (e) { say('File tidak valid. Gunakan file JSON hasil export NoteRemind.'); return; }
        try { say('Memulihkan... ' + await importData(data)); }
        catch (e) { say(e && e.message === 'format' ? 'File tidak valid. Gunakan file JSON hasil export NoteRemind.' : 'Pemulihan terhenti: ' + (e && e.message ? e.message : e) + '. Data yang sudah ada tidak diubah.'); }
    };

    /* ---------- Mulai ---------- */
    NR.syncForm();
    showLast();
    if (!NR.storageOk) say('Peringatan: penyimpanan browser penuh atau dinonaktifkan, pengaturan mungkin tidak tersimpan.');
})();
