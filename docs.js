/* My Notes: editor teks kaya (contenteditable). Dokumen disimpan di IndexedDB (muat gambar besar), folder di localStorage. */
let docs = [], folders = JSON.parse(localStorage.getItem('noteremind_folders') || '[]'), curFolder = 'all', cur = null, docOpen = false, saveT, savedRange = null;
const ed = $('editor');
const FONTS = ['Arial', 'Times New Roman', 'Poppins', 'Georgia', 'Nunito', 'Verdana', 'Courier New', 'Merriweather', 'Caveat', 'Trebuchet MS'];
const TPL = {
    'Kosong': '<p><br></p>',
    'Diary': '<h1>Diary</h1><p><i>Hari ini, ' + new Date().toLocaleDateString('id-ID', { dateStyle: 'full' }) + '</i></p><h2>Apa yang terjadi hari ini</h2><p><br></p><h2>Perasaanku</h2><p><br></p><h2>Yang aku syukuri</h2><ul><li><br></li></ul>',
    'Story': '<h1>Judul Cerita</h1><p><i>Genre / tokoh utama:</i></p><h2>Bab 1</h2><p>Pada suatu hari...</p><p><br></p>',
    'Journal': '<h1>Jurnal</h1><h2>Tujuan hari ini</h2><ol><li><br></li></ol><h2>Refleksi</h2><p><br></p><h2>Rencana besok</h2><ul><li><br></li></ul>',
    'Catatan Kuliah': '<h1>Catatan Kuliah</h1><p><b>Mata kuliah:</b> </p><p><b>Dosen:</b> </p><p><b>Tanggal:</b> ' + new Date().toLocaleDateString('id-ID') + '</p><h2>Poin penting</h2><ul><li><br></li></ul><h2>Penjelasan</h2><p><br></p><h2>Tugas / tindak lanjut</h2><ul><li><br></li></ul>'
};

/* ---------- IndexedDB ---------- */
const idb = new Promise((ok, no) => {
    const r = indexedDB.open('noteremind_docs', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
});
const tx = async (mode, fn) => { const db = await idb; return new Promise((ok, no) => { const t = db.transaction('docs', mode), q = fn(t.objectStore('docs')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); };
const dbPut = d => tx('readwrite', s => s.put(d));
const dbDel = id => tx('readwrite', s => s.delete(id));
const dbAll = () => tx('readonly', s => s.getAll());

/* ---------- Daftar dokumen ---------- */
const saveFolders = () => localStorage.setItem('noteremind_folders', JSON.stringify(folders));
const plain = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.trim(); };

function renderDocs() {
    const kw = $('docSearch').value.toLowerCase();
    $('folderRow').innerHTML = ['all', ...folders, ''].map(f => f === '' ? '' :
        `<button class="chip chip-btn${f === curFolder ? ' on' : ''}" data-f="${escapeHtml(f)}">${f === 'all' ? 'Semua' : '📁 ' + escapeHtml(f)}</button>`).join('');
    $('delFolder').hidden = curFolder === 'all';
    const list = docs.filter(d => (curFolder === 'all' || d.folder === curFolder) && (d.title.toLowerCase().includes(kw) || plain(d.html).toLowerCase().includes(kw)))
        .sort((a, b) => b.updatedAt - a.updatedAt);
    $('docGrid').innerHTML = list.length ? list.map((d, i) => `
        <div class="note-card tilt" style="--i:${i}">
            <div>
                <div class="note-header"><h3 class="note-title">${escapeHtml(d.title || 'Tanpa judul')}</h3></div>
                <div class="note-meta">${d.folder ? `<span class="chip">📁 ${escapeHtml(d.folder)}</span>` : ''}<span class="chip">${new Date(d.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>${(d.deco || []).length ? `<span class="chip">✨ ${d.deco.length} dekorasi</span>` : ''}</div>
                <p class="note-body">${escapeHtml(plain(d.html).slice(0, 110)) || '<i>Kosong</i>'}</p>
            </div>
            <div class="note-actions">
                <button class="btn-edit" onclick="openDoc(${d.id})">Buka</button>
                <button class="btn-done" onclick="dupDoc(${d.id})">Duplikat</button>
                <button class="btn-delete" onclick="delDoc(${d.id})">Hapus</button>
            </div>
        </div>`).join('') : '<div class="empty-state">Belum ada dokumen. Pilih template di atas untuk mulai menulis.</div>';
}

function showDocList() { docOpen = false; $('docEdit').hidden = true; $('docList').hidden = false; renderDocs(); }
$('tplRow').innerHTML = Object.keys(TPL).map(k => `<button class="btn-pill" data-t="${k}">${k === 'Kosong' ? '+ Kosong' : k}</button>`).join('');
$('tplRow').onclick = e => { const b = e.target.closest('[data-t]'); if (b) newDoc(b.dataset.t); };
$('docSearch').oninput = renderDocs;
$('folderRow').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { curFolder = b.dataset.f; renderDocs(); } };
$('addFolder').onclick = () => {
    const n = (prompt('Nama folder baru:') || '').trim();
    if (n && !folders.includes(n)) { folders.push(n); saveFolders(); curFolder = n; renderDocs(); }
};
$('delFolder').onclick = async () => {
    if (!confirm(`Hapus folder "${curFolder}"? Dokumen di dalamnya tidak dihapus.`)) return;
    for (const d of docs.filter(x => x.folder === curFolder)) { d.folder = ''; await dbPut(d); }
    folders = folders.filter(f => f !== curFolder); saveFolders(); curFolder = 'all'; renderDocs();
};

async function newDoc(t) {
    const d = { id: Date.now(), title: t === 'Kosong' ? '' : t, html: TPL[t], folder: curFolder === 'all' ? '' : curFolder, bg: '#ffffff', createdAt: Date.now(), updatedAt: Date.now() };
    docs.unshift(d); await dbPut(d); openDoc(d.id);
}
async function dupDoc(id) {
    const o = docs.find(d => d.id === id), d = { ...o, deco: JSON.parse(JSON.stringify(o.deco || [])), id: Date.now(), title: (o.title || 'Tanpa judul') + ' (salinan)', createdAt: Date.now(), updatedAt: Date.now() };
    docs.unshift(d); await dbPut(d); renderDocs();
}
async function delDoc(id) {
    if (!confirm('Yakin ingin menghapus dokumen ini?')) return;
    docs = docs.filter(d => d.id !== id); await dbDel(id); renderDocs();
}

/* ---------- Editor ---------- */
function openDoc(id) {
    cur = docs.find(d => d.id === id);
    docOpen = true;
    $('docList').hidden = true; $('docEdit').hidden = false;
    $('docTitle').value = cur.title;
    $('docFolder').innerHTML = '<option value="">Tanpa folder</option>' + folders.map(f => `<option value="${escapeHtml(f)}">📁 ${escapeHtml(f)}</option>`).join('');
    $('docFolder').value = cur.folder || '';
    ed.innerHTML = cur.html;
    loadDeco(); setTheme(cur.theme || 'plain');
    count(); $('saveSt').textContent = 'Tersimpan';
    scrollTo({ top: 0, behavior: 'smooth' });
    ed.focus();
}

async function flush() {
    if (!cur) return;
    clearTimeout(saveT);
    cur.title = $('docTitle').value; cur.html = ed.innerHTML; cur.folder = $('docFolder').value; cur.bg = $('fBg').value; cur.updatedAt = Date.now();
    try { await dbPut(cur); $('saveSt').textContent = 'Tersimpan ✓'; } catch (e) { $('saveSt').textContent = 'Gagal menyimpan'; }
}
function dirty() { $('saveSt').textContent = 'Menyimpan...'; count(); clearTimeout(saveT); saveT = setTimeout(flush, 600); }
function count() {
    const t = ed.innerText.replace(/\u200b/g, '').trim();
    $('wc').textContent = `${t ? t.split(/\s+/).length : 0} kata • ${t.length} karakter`;
}
ed.addEventListener('input', dirty);
['docTitle', 'docFolder'].forEach(i => $(i).addEventListener('input', dirty));
$('docBack').onclick = async () => { await flush(); showDocList(); };
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

// Simpan posisi kursor agar perintah dari dropdown/color picker tetap mengenai teks yang dipilih
document.addEventListener('selectionchange', () => {
    const s = getSelection();
    if (s.rangeCount && ed.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange();
});
function run(cmd, val) {
    ed.focus();
    if (savedRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); }
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(cmd, false, val);
    dirty();
}

$('fFont').innerHTML = FONTS.map(f => `<option style="font-family:'${f}'">${f}</option>`).join('');
$('fSize').innerHTML = Array.from({ length: 23 }, (_, i) => `<option${i + 10 === 16 ? ' selected' : ''}>${i + 10}</option>`).join('');
$('fFont').onchange = e => run('fontName', e.target.value);
$('fSize').onchange = e => {   // ukuran dalam px (10-32): pakai ukuran 7 sementara lalu diganti
    run('fontSize', '7');
    ed.querySelectorAll('font[size="7"], span[style*="xxx-large"]').forEach(el => {
        el.removeAttribute('size'); el.style.fontSize = e.target.value + 'px';
        if (el.tagName === 'FONT') { const sp = document.createElement('span'); sp.style.cssText = el.style.cssText; sp.innerHTML = el.innerHTML; el.replaceWith(sp); }
    });
    dirty();
};
$('fColor').oninput = e => run('foreColor', e.target.value);
$('fHi').oninput = e => run('hiliteColor', e.target.value);
$('fBg').oninput = e => { setTheme('plain'); ed.style.background = e.target.value; dirty(); };

// Tombol toolbar: mousedown dicegah agar fokus/seleksi tidak hilang
$('rtBar').addEventListener('mousedown', e => { if (e.target.closest('.tb') && !e.target.closest('.clr')) e.preventDefault(); });
$('rtBar').addEventListener('click', e => {
    const b = e.target.closest('.tb');
    if (!b) return;
    if (b.dataset.cmd) run(b.dataset.cmd);
    if (b.dataset.block) run('formatBlock', b.dataset.block);
});

// Gambar: diperkecil dulu (maks 1000px) agar dokumen tetap ringan
$('fImg').onclick = () => $('imgFile').click();
$('imgFile').onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
        const k = Math.min(1, 1000 / img.width), c = document.createElement('canvas');
        c.width = img.width * k; c.height = img.height * k;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        run('insertImage', c.toDataURL(f.type === 'image/png' ? 'image/png' : 'image/jpeg', .85));
        URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
    e.target.value = '';
};

/* ---------- Export PDF (dialog cetak browser: pilih "Simpan sebagai PDF") ---------- */
$('docPdf').onclick = async () => {
    await flush();
    let p = $('printArea');
    if (!p) { p = document.createElement('div'); p.id = 'printArea'; document.body.appendChild(p); }
    const th = cur.theme || 'plain';
    p.style.background = 'none';
    p.innerHTML = `<div class="stage"><div class="paper" data-theme="${th}" style="${th === 'plain' ? 'background:' + cur.bg : ''}"><h1 class="pt">${escapeHtml(cur.title || 'Tanpa judul')}</h1>${cur.html}</div><div class="deco"></div></div>`;
    drawItems(p.querySelector('.deco'), items, false);
    const old = document.title; document.title = cur.title || 'My Notes';
    print();
    document.title = old;
};

/* ---------- Mulai ---------- */
dbAll().then(r => { docs = r || []; renderDocs(); });
