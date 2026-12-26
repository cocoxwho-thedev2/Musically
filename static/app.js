/* Musically 1.1.7-CxW6 — CxW Production (frontend) */
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- logo Musically (kotak putih monokrom + equalizer hitam, gaya sendiri) ---------- */
let logoSeq = 0;
function LOGO_SVG() {
  const gid = 'musicallyGrad' + (++logoSeq);
  return `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9a9a9a"/></linearGradient></defs>
<rect width="100" height="100" rx="26" fill="url(#${gid})"/>
<rect x="26" y="40" width="10" height="22" rx="5" fill="#000000"/>
<rect x="45" y="27" width="10" height="46" rx="5" fill="#000000"/>
<rect x="64" y="42" width="10" height="17" rx="5" fill="#000000"/>
</svg>`;
}

const I = {
  play: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  playLg: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 20.7C6.4 17 3 13.9 3 10.4 3 7.6 5.2 5.4 8 5.4c1.6 0 3.1.8 4 2 .9-1.2 2.4-2 4-2 2.8 0 5 2.2 5 5 0 3.5-3.4 6.6-9 10.3z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 5a1 1 0 0 1 1 1v5h5a1 1 0 1 1 0 2h-5v5a1 1 0 1 1-2 0v-5H6a1 1 0 1 1 0-2h5V6a1 1 0 0 1 1-1z"/></svg>',
  plusCircle: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4z"/></svg>',
  dots: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M6.4 4.9 12 10.5l5.6-5.6 1.5 1.5-5.6 5.6 5.6 5.6-1.5 1.5L12 13.5l-5.6 5.6-1.5-1.5 5.6-5.6L4.9 6.4z"/></svg>',
  music: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M9 18.5V6.2l10-2v11.3a3.5 3.5 0 1 1-2-3.1V6.6L11 7.9v10.6a3.5 3.5 0 1 1-2-3.1z"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.2 14.9-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4z"/></svg>',
};
const eqHTML = (playing) => `<span class="eq${playing ? '' : ' paused'}"><span></span><span></span><span></span><span></span></span>`;
/* hati ala Spotify: outline saat belum disukai, terisi hijau saat disukai */
const HEART_PATH = 'M12 20.7C6.4 17 3 13.9 3 10.4 3 7.6 5.2 5.4 8 5.4c1.6 0 3.1.8 4 2 .9-1.2 2.4-2 4-2 2.8 0 5 2.2 5 5 0 3.5-3.4 6.6-9 10.3z';
const heartHTML = liked => liked
  ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="${HEART_PATH}"/></svg>`
  : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${HEART_PATH}"/></svg>`;

/* ================= util ================= */
const fmtMs = ms => { if (ms == null) return '–'; const s = Math.round(ms / 1000); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; };
const fmtSec = s => { if (!isFinite(s) || s < 0) s = 0; s = Math.round(s); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; };
const fmtCount = n => { if (n == null) return ''; try { return new Intl.NumberFormat('id-ID',{notation:'compact',maximumFractionDigits:1}).format(n); } catch { return String(n); } };
const totalDur = tracks => { if (!(tracks||[]).some(t=>t.duration_ms)) return ''; return fmtMs((tracks||[]).reduce((a,t)=>a+(t.duration_ms||0),0)); };
/* format durasi ala Spotify: "45 menit" / "2 jam 45 menit" */
const durWords = tracks => {
  const ms = (tracks || []).reduce((a, t) => a + (t.duration_ms || 0), 0);
  if (!ms) return '';
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} menit`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} jam ${r} menit` : `${h} jam`;
};

let toastTimer = null;
function toast(msg, green=false) {
  const t = $('#toast'); t.textContent = msg; t.className = green ? 'green' : ''; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>{ t.hidden = true; }, 3200);
}

async function api(method, path, body) {
  const opts = { method, headers: {}, credentials: 'same-origin' };
  if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  const r = await fetch(path, opts);
  let data = null; try { data = await r.json(); } catch {}
  if (!r.ok) { const e = new Error((data && data.error) || `Permintaan gagal (HTTP ${r.status})`); e.status = r.status; throw e; }
  return data;
}

/* registry semua track yang pernah dirender (untuk tombol like dsb.) */
const trackMap = new Map();
/* registry kartu + pool per section (untuk klik kartu yang benar) */
const cardItems = new Map();
const pools = new Map();
let cardSeq = 0, poolSeq = 0;
function registerPool(items) {
  const key = 'pool' + (++poolSeq);
  const arr = (items || []).map((it, i) => ({...it, _idx: i, _pool: key}));
  pools.set(key, arr);
  return arr;
}
function normTrack(t) {
  if (!t || !t.id) return null;
  const out = {
    id: t.id, title: t.title || t.name || 'Tanpa judul',
    artist: t.artist || (t.artists ? t.artists.join(', ') : '') || '',
    album: t.album || '', albumId: t.albumId || null,
    cover: t.cover || t.image || null,
    duration_ms: t.duration_ms || null,
    directUrl: t.preview && t.type === 'episode' ? t.preview : (t.directUrl || null),
    type: t.type || 'track',
    addedAt: t.addedAt || null, releaseDate: t.releaseDate || null,
    playcount: t.playcount ? Number(t.playcount) : null,
  };
  trackMap.set(out.id, out);
  return out;
}
const isLiked = id => !!(state.user && state.user.liked.some(t => t.id === id));
const isFollowing = id => !!(state.user && (state.user.followed_artists || []).some(a => a.id === id));
const isAlbumSaved = id => !!(state.user && (state.user.saved_albums || []).some(a => a.id === id));
async function toggleFollowArtist(artist) {
  if (!artist?.id || !state.user) return false;
  /* warisan localStorage lama tetap dihormati sebagai status awal */
  try {
    const d = await api('POST', '/api/library/follow-artist', { artist: { id: artist.id, name: artist.name || '', image: artist.image || null } });
    state.user.followed_artists = d.user.followed_artists;
    renderLibrary();
    return isFollowing(artist.id);
  } catch (e) { toast(e.message); return isFollowing(artist.id); }
}
async function toggleSaveAlbum(album) {
  if (!album?.id || !state.user) return false;
  try {
    const d = await api('POST', '/api/library/save-album', { album: { id: album.id, title: album.title || '', artist: album.artist || '', cover: album.cover || null } });
    state.user.saved_albums = d.user.saved_albums;
    renderLibrary();
    return isAlbumSaved(album.id);
  } catch (e) { toast(e.message); return isAlbumSaved(album.id); }
}
function refreshFollowButtons() {
  $$('[data-follow-id]').forEach(b => {
    const on = isFollowing(b.dataset.followId);
    b.textContent = on ? 'Mengikuti' : 'Ikuti';
    b.classList.toggle('following', on);
  });
}

/* warna gradasi hero: abu monokrom dari cover (tema hitam-putih) */
const colorCache = new Map();
const PALETTE = ['#2e2e30','#242426','#333335','#1d1d1f','#3a3a3c','#262628','#2b2b2d','#222224'];
function paletteFor(s) { let h = 0; for (const c of String(s||'')) h = (h*31 + c.charCodeAt(0)) >>> 0; return PALETTE[h % PALETTE.length]; }
function coverColor(url, seed) {
  if (!url) return Promise.resolve(paletteFor(seed));
  if (colorCache.has(url)) return Promise.resolve(colorCache.get(url));
  return new Promise(res => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 24;
        const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, 24, 24);
        const d = ctx.getImageData(0,0,24,24).data; let r=0,g=0,b=0,n=0;
        for (let i=0;i<d.length;i+=16) { if (d[i+3] < 200) continue; r+=d[i]; g+=d[i+1]; b+=d[i+2]; n++; }
        if (!n) throw 0;
        const lum = Math.round((0.2126*r/n + 0.7152*g/n + 0.0722*b/n) * .5);
        const col = `rgb(${lum},${lum},${lum})`;
        colorCache.set(url, col); res(col);
      } catch { res(paletteFor(seed)); }
    };
    img.onerror = () => res(paletteFor(seed));
    img.src = url;
  });
}

/* ================= state ================= */
const state = {
  user: null,
  view: { name: 'home' },
  sideFilter: 'all',
  sidebarMini: false,
  rightPanelOpen: false,
  appInfo: null,
  lyricsOpen: false,
  viewBeforeLyrics: null,
  fsOpen: false,
  fsLyricMode: false,
  room: null, roomSnap: null, roomApplying: false, roomTimer: null,
  rpMode: 'now', // 'now' | 'queue' — seperti panel Spotify web
  libSearch: '',
  libSort: 'recent',
  libGrid: false,
  miniOpen: false,
};
/* riwayat navigasi ala tombol panah Spotify */
const navStack = [], fwdStack = [];
let navGuard = false;
function updateNavButtons() {
  $('#navBackBtn').disabled = !navStack.length;
  $('#navFwdBtn').disabled = !fwdStack.length;
}
function setView(v) {
  const same = JSON.stringify(state.view) === JSON.stringify(v);
  if (!navGuard && !same) { navStack.push({ ...state.view }); if (navStack.length > 80) navStack.shift(); fwdStack.length = 0; }
  state.view = v;
  updateNavButtons();
  renderLibraryActive();
  syncMobileNav();
}
function navGo(dir) {
  if (state.lyricsOpen) { navGuard = true; try { closeLyricsView(); } finally { navGuard = false; } updateNavButtons(); return; }
  const from = dir < 0 ? navStack : fwdStack;
  const to = dir < 0 ? fwdStack : navStack;
  if (!from.length) return;
  to.push({ ...state.view });
  const target = from.pop();
  navGuard = true;
  try { routeView(target); } finally { navGuard = false; }
  /* show* async memasang view secara sinkron di awal, jadi tumpukan sudah benar */
  updateNavButtons();
}
$('#navBackBtn').addEventListener('click', () => navGo(-1));
$('#navFwdBtn').addEventListener('click', () => navGo(1));
let lastHomeSections = [], seekHovered = false;
const audio = $('#audio');

function setUser(u) {
  state.user = u;
  const initial = ((u.name || u.email || 'M').trim()[0] || 'M').toUpperCase();
  $('#avatarInitial').textContent = initial;
  $('#menuInitial').textContent = initial;
  $('#menuName').textContent = u.name || 'Pengguna';
  $('#menuEmail').textContent = u.email;
  renderLibrary();
  syncLikeButtons();
}

/* ================= AUTH ================= */
let authMode = 'signup';
function renderAuthMode() {
  const signup = authMode === 'signup';
  $('#authTitle').textContent = signup ? 'Daftar untuk mulai mendengarkan musik' : 'Masuk ke Musically';
  $('#authPassword').placeholder = signup ? 'Buat kata sandi' : 'Kata sandi kamu';
  $('#confirmWrap').hidden = !signup;
  $('#authSubmit').textContent = signup ? 'Buat akun' : 'Masuk';
  $('#authSwitchText').textContent = signup ? 'Sudah punya akun?' : 'Belum punya akun?';
  $('#authSwitchBtn').textContent = signup ? 'Masuk di sini' : 'Daftar di sini';
  $('#authError').hidden = true;
}
function showAuth() {
  $('#appView').hidden = true; $('#authView').hidden = false; renderAuthMode();
}
$('#authLogo').innerHTML = LOGO_SVG();
$('#logoBtn').innerHTML = LOGO_SVG();
$('#authSwitchBtn').addEventListener('click', () => { authMode = authMode === 'signup' ? 'signin' : 'signup'; renderAuthMode(); });
$('#authForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('#authEmail').value.trim();
  const password = $('#authPassword').value;
  const errEl = $('#authError');
  const fail = m => { errEl.textContent = m; errEl.hidden = false; };
  errEl.hidden = true;
  if (authMode === 'signup') {
    if (password.length < 6) return fail('Kata sandi minimal 6 karakter.');
    if (password !== $('#authConfirm').value) return fail('Kata sandi dan konfirmasi tidak sama.');
  }
  const btn = $('#authSubmit'); btn.disabled = true; btn.textContent = 'Tunggu sebentar…';
  try {
    const path = authMode === 'signup' ? '/api/auth/signup' : '/api/auth/signin';
    const body = { email, password };
    if (authMode === 'signup') body.confirm = $('#authConfirm').value;
    const data = await api('POST', path, body);
    await enterApp(data.user);
    toast(authMode === 'signup' ? `Selamat datang di Musically, ${data.user.name}!` : `Selamat datang kembali, ${data.user.name}!`, true);
  } catch (err) { fail(err.message); }
  finally { btn.disabled = false; renderAuthMode(); }
});

async function enterApp(user) {
  $('#authView').hidden = true; $('#appView').hidden = false;
  setUser(user);
  showHome();
  try {
    const info = await api('GET', '/api/info');
    state.appInfo = info;
    $('#versionChip').textContent = 'v' + info.version;
  } catch {}
}

/* keluar */
async function signOut() {
  try { await api('POST', '/api/auth/signout'); } catch {}
  audio.pause(); Player.queue = []; Player.index = -1; Player.updateChrome();
  state.user = null; showAuth();
}
$('#menuLogout').addEventListener('click', () => { $('#userMenu').hidden = true; signOut(); });
$('#menuProfile').addEventListener('click', () => { $('#userMenu').hidden = true; showProfile(); });
$('#menuSettings').addEventListener('click', () => { $('#userMenu').hidden = true; showSettings(); });
$('#menuShortcuts').addEventListener('click', () => { $('#userMenu').hidden = true; showShortcuts(); });
$('#bellBtn').addEventListener('click', e => { e.stopPropagation(); $('#userMenu').hidden = true; $('#notifMenu').hidden = !$('#notifMenu').hidden; });
$('#passToggle').addEventListener('click', () => {
  const p = $('#authPassword');
  p.type = p.type === 'password' ? 'text' : 'password';
  p.focus();
});
$('#menuLiked').addEventListener('click', () => { $('#userMenu').hidden = true; showLiked(); });
$('#menuAbout').addEventListener('click', () => { $('#userMenu').hidden = true; showAbout(); });
$('#versionChip').addEventListener('click', showAbout);
$('#avatarBtn').addEventListener('click', e => { e.stopPropagation(); $('#userMenu').hidden = !$('#userMenu').hidden; });
document.addEventListener('click', e => {
  if (!e.target.closest('.avatar-wrap')) $('#userMenu').hidden = true;
  if (!e.target.closest('#bellBtn') && !e.target.closest('#notifMenu')) $('#notifMenu').hidden = true;
  if (!e.target.closest('#popupMenu') && !e.target.closest('[data-popup-anchor]')) closePopup();
});

/* Skala font lirik seragam berdasarkan baris terpanjang agar tiap baris
   muat SATU baris visual (tidak wrap jadi 2 baris yang "dibaca" sekaligus).
   Pengukuran lebar teks presisi via Canvas, bukan layout berulang. */
function fitLyrics(box) {
  if (!box) return;
  const lines = box.querySelectorAll('p[data-line]');
  if (!lines.length) return;
  lines.forEach(el => { el.style.fontSize = ''; });
  const base = parseFloat(getComputedStyle(lines[0]).fontSize) || 44;
  const cs = getComputedStyle(box);
  const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  if (!avail) return;
  const ctx = fitLyrics._ctx || (fitLyrics._ctx = document.createElement('canvas').getContext('2d'));
  ctx.font = `800 ${base}px Figtree, sans-serif`;
  let maxW = 0;
  lines.forEach(el => { maxW = Math.max(maxW, ctx.measureText(el.textContent || '').width); });
  if (maxW > avail) {
    const fs = Math.max(16, base * Math.max(0.5, (avail * 0.97) / maxW)).toFixed(1) + 'px';
    lines.forEach(el => { el.style.fontSize = fs; });
  }
}

/* kontainer scroll terdekat (layar lirik: #main, panel kanan: .rp-body) */
function scrollParentOf(box) {
  let el = box;
  while (el) {
    if (/(auto|scroll)/.test(getComputedStyle(el).overflowY)) return el;
    el = el.parentElement;
  }
  return $('#main');
}
/* Gulir lirik halus via rAF easing (lebih mulus & bisa dibatalkan user
   daripada scrollIntoView smooth bawaan browser) */
function smoothScrollLine(box, el) {
  const cont = scrollParentOf(box);
  if (!cont) return;
  const cRect = cont.getBoundingClientRect(), eRect = el.getBoundingClientRect();
  const target = cont.scrollTop + (eRect.top - cRect.top) - cont.clientHeight / 2 + eRect.height / 2;
  const start = cont.scrollTop, dist = target - start, t0 = performance.now(), dur = 650;
  if (box._scrollAnim) cancelAnimationFrame(box._scrollAnim);
  if (Math.abs(dist) < 4) { cont.scrollTop = target; return; }
  const step = now => {
    const t = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - t, 3);
    cont.scrollTop = start + dist * e;
    if (t < 1) box._scrollAnim = requestAnimationFrame(step);
    else box._scrollAnim = null;
  };
  box._scrollAnim = requestAnimationFrame(step);
}
/* Normalisasi lirik dari server: waktu valid, terurut, tanpa duplikat.
   Ini sumber utama lirik "tidak sesuai" bila data datang acak/tidak rapi. */
/* offset sinkronisasi lirik per perangkat (tombol −/+ di tampilan lirik, tersimpan lokal) */
let lyricOffsetMs = 0;
try { lyricOffsetMs = Math.max(-10000, Math.min(10000, parseInt(localStorage.getItem('musically:lyricOffset') || '0', 10) || 0)); } catch {}
function setLyricOffset(ms) {
  lyricOffsetMs = Math.max(-10000, Math.min(10000, ms));
  try { localStorage.setItem('musically:lyricOffset', String(lyricOffsetMs)); } catch {}
}
const fmtOffset = () => (lyricOffsetMs / 1000).toFixed(1).replace('.', ',') + ' dtk';
function normalizeLyrics(lines) {
  const clean = (lines || []).map(l => {
    if (!l) return null;
    const start = Number(l.startTimeMs);
    if (!isFinite(start) || start < 0) return null;
    let end = Number(l.endTimeMs);
    if (!isFinite(end) || end <= start) end = null;
    return {
      startTimeMs: start, endTimeMs: end,
      words: String(l.words || '').replace(/\s+/g, ' ').trim(),
      syllables: Array.isArray(l.syllables) ? l.syllables : null,
    };
  }).filter(Boolean).sort((a, b) => a.startTimeMs - b.startTimeMs);
  const out = [];
  for (const l of clean) {
    const prev = out[out.length - 1];
    if (prev && prev.startTimeMs === l.startTimeMs) {
      if (l.words.length > prev.words.length) out[out.length - 1] = l;
      continue;
    }
    out.push(l);
  }
  return out;
}

/* info lagu yang sedang diputar di panel notifikasi (+ titik indikator di lonceng) */
function renderNotifNow(tr, playing) {
  const box = $('#notifNow');
  if (!box) return;
  const emp = $('#notifEmpty');
  const dot = $('#bellDot');
  if (dot) dot.hidden = !(tr && playing);
  if (!tr) { box.innerHTML = ''; if (emp) emp.hidden = false; return; }
  if (emp) emp.hidden = true;
  box.innerHTML = `<button class="notif-now-card ${playing ? 'playing' : ''}" id="notifNowCard" title="Buka layar penuh">
    ${tr.cover ? `<img src="${esc(tr.cover)}" alt="">` : `<span class="notif-now-tile">${I.music}</span>`}
    <span class="notif-now-meta">
      <span class="notif-now-label">${playing ? 'Sedang diputar' : 'Terakhir diputar'}</span>
      <span class="notif-now-title">${esc(tr.title)}</span>
      <span class="notif-now-artist">${esc(tr.artist || '')}</span>
    </span>
    ${eqHTML(playing)}
  </button>`;
  const c = $('#notifNowCard');
  if (c) c.onclick = () => { $('#notifMenu').hidden = true; openFsView(); };
}

/* ================= PLAYER ================= */
const Player = {
  queue: [], index: -1, shuffle: false, repeat: 0, // 0 off, 1 all, 2 one
  contextId: null, fallbackUsed: false, seeking: false, manuallyQueued: 0,
  lyrics: null, lyricsCache: new Map(), streamCache: new Map(), _playGen: 0, _streamRetry: false,
  artistCache: new Map(), history: [],

  current() { return this.index >= 0 ? this.queue[this.index] : null; },

  async playQueue(tracks, startIdx = 0, contextId = null) {
    const list = (tracks || []).map(normTrack).filter(Boolean);
    if (!list.length) { toast('Tidak ada lagu untuk diputar.'); return; }
    this.queue = list; this.contextId = contextId; this.history = []; this.manuallyQueued = 0;
    await this.playAt(startIdx);
  },

  /* "Tambahkan ke antrean" / "Putar berikutnya" ala Spotify */
  addToQueue(track, playNext = false) {
    const tr = normTrack(track); if (!tr) return;
    if (!this.queue.length || this.index < 0) { this.playQueue([tr], 0, 'manual'); return; }
    const at = playNext ? this.index + 1 : this.index + 1 + this.manuallyQueued;
    this.queue.splice(at, 0, tr);
    this.manuallyQueued++;
    toast(playNext ? 'Akan diputar berikutnya' : 'Ditambahkan ke antrean', true);
    if (state.rightPanelOpen) this.renderRightPanel(true);
  },

  removeFromQueue(idx) {
    if (idx <= this.index || idx >= this.queue.length) return;
    this.queue.splice(idx, 1);
    if (idx <= this.index + this.manuallyQueued) this.manuallyQueued = Math.max(0, this.manuallyQueued - 1);
    toast('Dihapus dari antrean.');
    if (state.rightPanelOpen) this.renderRightPanel(true);
  },

  clearQueue() {
    if (!this.queue.length || this.index < 0) return;
    this.queue = this.queue.slice(0, this.index + 1);
    this.manuallyQueued = 0;
    toast('Antrean dikosongkan.');
    if (state.rightPanelOpen) this.renderRightPanel(true);
  },

  /* resolusi URL mp3 penuh via JSON; force=true meminta URL segar ke server */
  async resolveStream(id, force = false) {
    if (!force && this.streamCache.has(id)) return this.streamCache.get(id);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 45000);
    try {
      const r = await fetch(`/api/stream-url/${id}${force ? '?fresh=1' : ''}`, { credentials: 'same-origin', signal: ctrl.signal });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.url) throw new Error((d && d.error) || 'Gagal memuat audio penuh');
      this.streamCache.set(id, d.url);
      if (this.streamCache.size > 80) this.streamCache.clear();
      return d.url;
    } finally { clearTimeout(timer); }
  },

  fallbackToPreview(tr) {
    if (this.fallbackUsed || !tr) return;
    this.fallbackUsed = true;
    toast('Audio penuh gagal dimuat — memutar pratinjau resmi…');
    audio.dataset.trackId = tr.id;
    audio.src = `/api/preview/${tr.id}`;
    audio.play().catch(() => {});
  },

  async playAt(i) {
    if (state.room && !state.room.isHost && !state.roomApplying) { toast('Hanya host yang bisa mengganti lagu'); return; }
    if (i < 0 || i >= this.queue.length) return;
    if (this.index >= 0 && this.index !== i) this.history.push(this.index);
    if (i > this.index) {
      this.manuallyQueued = (i <= this.index + this.manuallyQueued) ? Math.max(0, this.manuallyQueued - (i - this.index)) : 0;
    } else if (i < this.index) this.manuallyQueued = 0;
    this.index = i;
    const tr = this.current();
    this.fallbackUsed = false; this._streamRetry = false;
    const gen = ++this._playGen;
    audio.dataset.trackId = tr.id;
    this.updateChrome();
    if (state.rightPanelOpen) this.renderRightPanel(true);
    if (state.lyricsOpen) renderLyricsView();
    document.body.classList.add('resolving');
    try {
      if (tr.directUrl) {
        audio.src = tr.directUrl;
      } else if (this.streamCache.has(tr.id)) {
        audio.src = this.streamCache.get(tr.id);
      } else {
        /* PENTING: pasang src redirect & panggil play() SYNCHRONOUS di dalam gestur klik.
           Menunggu resolusi JSON dulu membuat browser menolak autoplay (di luar gestur). */
        audio.src = `/api/stream/${tr.id}`;
      }
      if (gen !== this._playGen) return;
      await audio.play();
    } catch (e) { /* error handler yang menangani */ }
    finally { if (gen === this._playGen) document.body.classList.remove('resolving'); }
    if (state.user && tr.type === 'track') {
      api('POST', '/api/library/recent', { track: tr }).then(d => { if (d.user) { state.user.recents = d.user.recents; renderLibrary(); } }).catch(()=>{});
    }
    if (state.room?.isHost && !state.roomApplying) roomSend('track', { track: tr, position_ms: 0 });
  },

  toggle() {
    if (roomLocked()) return;
    if (!this.current()) { if (this.queue.length) this.playAt(0); else toast('Pilih lagu untuk diputar terlebih dahulu.'); return; }
    if (audio.paused) audio.play().catch(()=>{}); else audio.pause();
  },

  next(manual = true) {
    if (roomLocked()) return;
    if (!this.queue.length) return;
    if (this.shuffle && this.queue.length > 1) {
      let n; do { n = Math.floor(Math.random() * this.queue.length); } while (n === this.index);
      this.playAt(n); return;
    }
    if (this.index < this.queue.length - 1) this.playAt(this.index + 1);
    else if (this.repeat === 1) this.playAt(0);
    else { audio.pause(); audio.currentTime = 0; this.updateChrome(); }
  },

  prev() {
    if (roomLocked()) return;
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    if (this.shuffle && this.history.length) { this.playAt(this.history.pop()); return; }
    if (this.index > 0) this.playAt(this.index - 1); else audio.currentTime = 0;
  },

  updateChrome() {
    const tr = this.current();
    const playing = tr && !audio.paused;
    // elemen <svg> tidak punya properti .hidden — pakai atribut langsung
    $('#playIcon').toggleAttribute('hidden', playing);
    $('#pauseIcon').toggleAttribute('hidden', !playing);
    if (tr) {
      $('#plTitle').textContent = tr.title;
      $('#plArtist').textContent = tr.artist || '—';
      $('#durTime').textContent = fmtMs(tr.duration_ms);
      if (tr.cover) {
        const pc = $('#plCover');
        if (pc.src !== tr.cover) {
          pc.src = tr.cover;
          pc.style.animation = 'none'; void pc.offsetWidth; pc.style.animation = '';
        }
        pc.hidden = false; $('#plCoverEmpty').hidden = true;
      }
      else { $('#plCover').hidden = true; $('#plCoverEmpty').hidden = false; }
      document.title = `${tr.title} • ${tr.artist || ''} — Musically`;
      /* cahaya ambient mengikuti warna dominan cover (gaya modern) */
      if (tr.cover) coverColor(tr.cover, tr.title).then(c => {
        document.documentElement.style.setProperty('--glow', c.replace('rgb(', 'rgba(').replace(')', ',0.32)'));
      }).catch(() => {});
      const likeBtn = $('#plLikeBtn');
      likeBtn.classList.toggle('liked', isLiked(tr.id));
      likeBtn.innerHTML = heartHTML(isLiked(tr.id)); likeBtn.style.color = '';
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: tr.title, artist: tr.artist, album: tr.album || '',
          artwork: tr.cover ? [{ src: tr.cover, sizes: '512x512' }] : [],
        });
      }
      const fsC = $('#fsCover');
      if (fsC) {
        if (tr.cover) { fsC.src = tr.cover; $('#fsBg').style.backgroundImage = `url('${tr.cover}')`; }
        $('#fsTitle').textContent = tr.title;
        $('#fsArtist').textContent = tr.artist || '';
      }
      const miniC = $('#miniCover');
      if (miniC && tr.cover && miniC.src !== tr.cover) miniC.src = tr.cover;
      $('#miniTitle').textContent = tr.title;
      $('#miniArtist').textContent = tr.artist || '';
      $('#miniPlayIcon').toggleAttribute('hidden', playing);
      $('#miniPauseIcon').toggleAttribute('hidden', !playing);
      /* now playing penuh: ikon putar/jeda, tombol suka, status acak/ulang */
      $('#fsPlayIcon')?.toggleAttribute('hidden', playing);
      $('#fsPauseIcon')?.toggleAttribute('hidden', !playing);
      const fsLike = $('#fsLikeBtn');
      if (fsLike) { fsLike.classList.toggle('liked', isLiked(tr.id)); fsLike.innerHTML = heartHTML(isLiked(tr.id)); }
      $('#fsShuffle')?.classList.toggle('active', this.shuffle);
      $('#fsRepeat')?.classList.toggle('active', this.repeat > 0);
      const fd = $('#fsDurTime'); if (fd) fd.textContent = fmtMs(tr.duration_ms);
    } else {
      $('#plTitle').textContent = 'Tidak ada lagu diputar';
      $('#plArtist').textContent = '—';
      document.title = 'Musically — Musik untuk semua orang';
    }
    // baris yang sedang diputar di semua tampilan
    $$('.track-row,.song-row,.rp-queue-item').forEach(row => {
      const on = tr && row.dataset.trackId === tr.id;
      row.classList.toggle('playing', !!on);
      const eq = row.querySelector('.eq'); if (eq) eq.classList.toggle('paused', !playing);
      const num = row.querySelector('.track-num .num'); if (num) num.style.display = on ? 'none' : '';
      const hp = row.querySelector('.hover-play'); if (hp) hp.innerHTML = on ? eqHTML(playing) : I.play;
    });
    renderLibraryActive();
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    }
    renderNotifNow(tr, playing);
  },

  async renderRightPanel(resetScroll = false) {
    const tr = this.current();
    const body = $('#rpBody');
    if (!tr) { body.innerHTML = '<p class="rp-empty">Pilih lagu untuk melihat info dan antrean di sini.</p>'; return; }
    $('#rpTitle').textContent = state.rpMode === 'queue' ? 'Antrean putar' : 'Sedang diputar';
    const qRow = (q, i, isCur) => `
      <div class="rp-queue-item ${isCur ? 'current' : ''}" data-qindex="${i}" data-track-id="${esc(q.id)}">
        ${q.cover ? `<img src="${esc(q.cover)}" alt="">` : `<div class="side-cover-tile" style="width:40px;height:40px;background:#2A2A2A">${I.music}</div>`}
        <div style="flex:1;min-width:0">
          <div class="tr-title" style="font-size:14px">${esc(q.title)}</div>
          <div class="tr-artist" style="font-size:12px">${esc(q.artist)}</div>
        </div>
        ${isCur ? eqHTML(!audio.paused) : `<span class="tr-dur">${fmtMs(q.duration_ms)}</span>
        <button class="icon-btn small q-remove" data-remove-q="${i}" title="Hapus dari antrean">${I.x}</button>`}
      </div>`;
    const bindQ = () => {
      body.querySelectorAll('.rp-queue-item').forEach(el => el.addEventListener('click', () => this.playAt(+el.dataset.qindex)));
      body.querySelectorAll('[data-remove-q]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.removeFromQueue(+b.dataset.removeQ); }));
      const clr = $('#clearQueueBtn');
      if (clr) clr.onclick = () => this.clearQueue();
    };
    if (state.rpMode === 'queue') {
      const manual = this.queue.slice(this.index + 1, this.index + 1 + this.manuallyQueued);
      const rest = this.queue.slice(this.index + 1 + this.manuallyQueued);
      body.innerHTML = `
        <div class="rp-sec-title">Sedang diputar</div>
        ${qRow(tr, this.index, true)}
        ${manual.length ? `<div class="rp-sec-title" style="margin-top:20px">Berikutnya dalam antrean</div>
        ${manual.map((q, k) => qRow(q, this.index + 1 + k, false)).join('')}` : ''}
        <div class="rp-sec-title" style="margin-top:20px">Berikutnya dari ${esc(this.contextLabel())}</div>
        ${rest.length ? rest.map((q, k) => qRow(q, this.index + 1 + this.manuallyQueued + k, false)).join('') : '<p class="rp-empty">Tidak ada lagu berikutnya.</p>'}
        ${(manual.length || rest.length) ? '<div style="margin-top:18px"><button class="queue-clear-btn" id="clearQueueBtn">Hapus antrean</button></div>' : ''}`;
      if (resetScroll) $('#rightPanel .rp-body').scrollTop = 0;
      bindQ();
      return;
    }
    const nextUp = this.queue.slice(this.index + 1, this.index + 6);
    body.innerHTML = `
      ${tr.cover ? `<img class="rp-cover" src="${esc(tr.cover)}" alt="">` : `<div class="rp-cover" style="background:#2A2A2A;display:grid;place-items:center;color:#B3B3B3">${I.music}</div>`}
      <div class="rp-track-line">
        <div style="min-width:0">
          <div class="rp-track-title">${esc(tr.title)}</div>
          <div class="rp-track-artist" data-artist-name="${esc((tr.artist || '').split(',')[0].trim())}">${esc(tr.artist)}</div>
        </div>
        <button class="icon-btn like-btn ${isLiked(tr.id) ? 'liked' : ''}" data-like-id="${esc(tr.id)}" title="Sukai lagu ini">${heartHTML(isLiked(tr.id))}</button>
      </div>
      <div id="rpAbout"><p class="rp-empty">Memuat info artis…</p></div>
      <div class="rp-card">
        <div class="rp-card-title">Lirik <button class="icon-btn small rp-lyrics-expand" id="rpLyricsExpand" title="Perluas lirik"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><use href="/icons.svg#i-expand"/></svg></button></div>
        <div id="rpLyrics" class="rp-lyrics"><p class="rp-empty">Memuat lirik…</p></div>
      </div>
      <div class="rp-card">
        <div class="rp-card-title">Kredit</div>
        <div class="rp-credit-row"><span class="k">Artis</span><span class="v">${esc(tr.artist || '—')}</span></div>
        ${tr.album ? `<div class="rp-credit-row"><span class="k">Album</span><span class="v">${esc(tr.album)}</span></div>` : ''}
        <div class="rp-credit-row"><span class="k">Durasi</span><span class="v">${fmtMs(tr.duration_ms)}</span></div>
        ${tr.releaseDate ? `<div class="rp-credit-row"><span class="k">Rilis</span><span class="v">${esc(String(tr.releaseDate).slice(0, 10))}</span></div>` : ''}
      </div>
      <div class="rp-card">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <div class="rp-card-title" style="margin-bottom:0">Berikutnya dalam antrean</div>
          <button class="queue-clear-btn" id="rpOpenQueue">Buka antrean</button>
        </div>
        <div style="margin-top:10px">${nextUp.length ? nextUp.map((q, k) => qRow(q, this.index + 1 + k, false)).join('') : '<p class="rp-empty">Tidak ada lagu berikutnya.</p>'}</div>
      </div>`;
    if (resetScroll) $('#rightPanel .rp-body').scrollTop = 0;
    bindQ();
    const exp = $('#rpLyricsExpand'); if (exp) exp.onclick = () => openLyricsView();
    const oq = $('#rpOpenQueue'); if (oq) oq.onclick = () => switchRpMode('queue');
    const artEl = body.querySelector('[data-artist-name]');
    if (artEl) artEl.addEventListener('click', async () => {
      const name = artEl.dataset.artistName; if (!name) return;
      try { const s = await api('GET', `/api/search?q=${encodeURIComponent(name)}`); const a = (s.artists || [])[0]; if (a) showDetail('artist', a.id); } catch {}
    });
    this.loadLyrics(tr);
    this.loadArtistAbout(tr);
  },

  contextLabel() {
    const c = this.contextId || '';
    if (c === 'liked') return 'Lagu yang disukai';
    if (c.startsWith('playlist:')) { const pl = state.user?.playlists?.find(p => p.id === c.slice(9)); return pl ? pl.name : 'playlist'; }
    if (c.startsWith('album:')) return 'album ini';
    if (c.startsWith('artist:')) return 'artis ini';
    if (c.startsWith('search:')) return 'hasil pencarian';
    if (c === 'recent') return 'Baru saja diputar';
    if (c === 'manual') return 'antrean manual';
    return 'sumber putar';
  },

  async loadLyrics(tr) {
    if (!tr) return;
    if (tr.type === 'episode') { this.lyrics = []; this.paintLyrics(); return; }
    if (this.lyricsCache.has(tr.id)) { this.lyrics = this.lyricsCache.get(tr.id); this.paintLyrics(); return; }
    this.lyrics = null; this.paintLyrics();
    try {
      const d = await api('GET', `/api/lyrics/${tr.id}`);
      const norm = normalizeLyrics(d.lines);
      this.lyricsCache.set(tr.id, norm);
      if (this.lyricsCache.size > 60) this.lyricsCache.clear();
      if (this.current()?.id === tr.id) { this.lyrics = norm; this.paintLyrics(); }
    } catch {
      if (this.current()?.id === tr.id) { this.lyrics = []; this.paintLyrics(); }
    }
  },

  paintLyrics() {
    const lines = this.lyrics;
    const wordsHTML = txt => String(txt || '').split(' ').filter(Boolean).map(w => `<span class="w">${esc(w)}</span>`).join(' ');
    const fillRp = () => {
      const box = $('#rpLyrics'); if (!box) return;
      if (lines === null) { box.innerHTML = '<p class="rp-empty">Memuat lirik…</p>'; return; }
      if (!lines.length) { box.innerHTML = '<p class="rp-empty">Lirik tidak tersedia untuk lagu ini.</p>'; return; }
      box.innerHTML = lines.map((l, i) => `<p data-line="${i}" class="${l.words ? '' : 'spacer'}">${wordsHTML(l.words)}</p>`).join('');
    };
    const fillLv = () => {
      const box = $('#lvLines'); if (!box) return;
      if (lines === null) { box.innerHTML = '<p style="font-size:22px">Memuat lirik…</p>'; return; }
      if (!lines.length) { box.innerHTML = '<p style="font-size:22px">Lirik tidak tersedia untuk lagu ini.</p>'; return; }
      box.innerHTML = lines.map((l, i) => `<p data-line="${i}" class="${l.words ? '' : 'spacer'}">${wordsHTML(l.words)}</p>`).join('');
    };
    const fillFs = () => {
      const box = $('#fsLyrics'); if (!box) return;
      if (lines === null) { box.innerHTML = '<p class="rp-empty">Memuat lirik…</p>'; return; }
      if (!lines.length) { box.innerHTML = '<p class="rp-empty">Lirik tidak tersedia untuk lagu ini.</p>'; return; }
      box.innerHTML = lines.map((l, i) => `<p data-line="${i}" class="${l.words ? '' : 'spacer'}">${wordsHTML(l.words)}</p>`).join('');
    };
    fillRp(); fillLv(); fillFs();
    ['#lvLines', '#rpLyrics', '#fsLyrics'].forEach(s => { const b = $(s); if (b) { b._scrolledIdx = -1; b._holdUntil = 0; b._manualIdx = -1; } });
    fitLyrics($('#lvLines'));
    fitLyrics($('#fsLyrics'));
    if (document.fonts?.ready) document.fonts.ready.then(() => { fitLyrics($('#lvLines')); fitLyrics($('#fsLyrics')); });
    this.syncLyrics(true);
  },

  syncLyrics(force = false) {
    if (!this.lyrics || !this.lyrics.length) return;
    const t = (audio.currentTime || 0) * 1000 + lyricOffsetMs;
    /* pencarian biner baris aktif: baris terakhir yang startTimeMs <= sekarang */
    let lo = 0, hi = this.lyrics.length - 1, idx = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (this.lyrics[mid].startTimeMs <= t) { idx = mid; lo = mid + 1; } else hi = mid - 1;
    }
    const prevIdx = this._activeIdx;
    this._activeIdx = idx;
    const clamp01 = v => Math.min(1, Math.max(0, v));
    /* progres dalam satu baris: pakai endTimeMs bila valid (jeda antar baris
       tidak membuat kata meluber), lalu pertajam dengan timing syllables bila ada */
    const lineProg = i => {
      const line = this.lyrics[i];
      const start = line.startTimeMs;
      const nextStart = this.lyrics[i + 1]?.startTimeMs;
      let end = nextStart ?? ((audio.duration || 0) * 1000);
      if (line.endTimeMs && line.endTimeMs > start && (nextStart == null || line.endTimeMs <= nextStart)) end = line.endTimeMs;
      let prog = end > start ? clamp01((t - start) / (end - start)) : 1;
      const syl = line.syllables;
      if (Array.isArray(syl) && syl.length && end > start) {
        const items = syl.map(s => (typeof s === 'string' ? { text: s } : s)).filter(s => s && typeof s.text === 'string' && isFinite(Number(s.startTimeMs)));
        const total = items.reduce((a, s) => a + s.text.length, 0);
        if (items.length && total > 0) {
          let acc = 0;
          for (const s of items) {
            const st = Number(s.startTimeMs);
            let en = Number(s.endTimeMs);
            if (!isFinite(en) || en <= st) en = st + (end - start) / Math.max(1, items.length);
            if (t < st) { prog = acc / total; break; }
            if (t < en) { prog = (acc + ((t - st) / Math.max(1, en - st)) * s.text.length) / total; break; }
            acc += s.text.length; prog = acc / total;
          }
          prog = clamp01(prog);
        }
      }
      return prog;
    };
    /* highlight per-kata: kata selesai putih penuh, kata berjalan terisi gradasi, sisanya redup */
    const paintWords = (el, i) => {
      /* cache daftar kata per baris: menghindari querySelectorAll tiap frame (penyebab lirik patah-patah) */
      let words = el._wcache;
      if (!words) {
        words = [...el.querySelectorAll('.w')];
        el._wcache = words;
        el._wtotal = words.reduce((a, w) => a + w.textContent.length, 0) + Math.max(0, words.length - 1);
      }
      if (!words.length) return;
      const prog = lineProg(i);
      if (el._lastProg != null && Math.abs(prog - el._lastProg) < 0.004) return;
      el._lastProg = prog;
      const total = el._wtotal;
      if (!total) return;
      let acc = 0;
      words.forEach(w => {
        const len = w.textContent.length;
        const startF = acc / total, endF = (acc + len) / total;
        if (prog >= endF) { w.classList.add('sung'); w.classList.remove('curr'); }
        else if (prog >= startF) {
          w.classList.remove('sung'); w.classList.add('curr');
          const wp = Math.round(((prog - startF) / Math.max(1e-6, endF - startF)) * 200) / 200;
          const v = (wp * 100).toFixed(1) + '%';
          if (w.dataset.wpQ !== v) { w.dataset.wpQ = v; w.style.setProperty('--wp', v); }
        } else { w.classList.remove('sung', 'curr'); }
        acc += len + 1;
      });
    };
    const boxes = [];
    if (state.lyricsOpen) { const b = $('#lvLines'); if (b) boxes.push(b); }
    if (state.rightPanelOpen) { const b = $('#rpLyrics'); if (b) boxes.push(b); }
    if (state.fsOpen && state.fsLyricMode) { const b = $('#fsLyrics'); if (b) boxes.push(b); }
    if (!boxes.length && !force) return;
    const idxChanged = force || idx !== prevIdx;
    boxes.forEach(box => {
      if (idxChanged) {
        /* bersihkan highlight kata basi dari baris sebelumnya (mis. setelah seek mundur) */
        const prevEl = box.querySelector('p.active');
        if (prevEl && +prevEl.dataset.line !== idx) { prevEl._lastProg = -1; prevEl.querySelectorAll('.w').forEach(w => { w.classList.remove('sung', 'curr'); w.style.removeProperty('--wp'); delete w.dataset.wpQ; }); }
        box.querySelectorAll('p[data-line]').forEach(p => {
          const li = +p.dataset.line;
          p.classList.toggle('active', li === idx);
          p.classList.toggle('past', idx >= 0 && li < idx);
          p.classList.toggle('nextline', li === idx + 1);
        });
      }
      const el = idx >= 0 ? box.querySelector(`p[data-line="${idx}"]`) : null;
      if (el) paintWords(el, idx);
    });
    /* gulir halus mengikuti nyanyian, kecuali saat user sedang menggeser manual */
    if (!idxChanged || idx < 0) return;
    boxes.forEach(box => {
      if (box._scrolledIdx === idx) return;
      box._scrolledIdx = idx;
      if (performance.now() < (box._holdUntil || 0)) return;
      const el = box.querySelector(`p[data-line="${idx}"]`);
      if (el) smoothScrollLine(box, el);
    });
  },

  async loadArtistAbout(tr) {
    const box = $('#rpAbout'); if (!box || !tr.artist) { if (box) box.innerHTML = '<p class="rp-empty">Info artis tidak tersedia.</p>'; return; }
    const name = tr.artist.split(',')[0].trim();
    try {
      let info = this.artistCache.get(name);
      if (!info) {
        const s = await api('GET', `/api/search?q=${encodeURIComponent(name)}`);
        const a = (s.artists || []).find(x => (x.name||'').toLowerCase() === name.toLowerCase()) || (s.artists || [])[0];
        if (!a) throw new Error('no artist');
        const d = await api('GET', `/api/detail?type=artist&id=${a.id}`);
        info = { id: a.id, name: d.name || a.name, image: d.image || a.image, listeners: d.monthlyListeners || a.monthlyListeners, bio: d.biography || '' };
        this.artistCache.set(name, info);
      }
      if (this.current()?.id !== tr.id || !$('#rpAbout')) return;
      const following = isFollowing(info.id);
      $('#rpAbout').innerHTML = `
        <div class="rp-about-card">
          <div class="rp-about-head" ${info.image ? `style="background-image:url('${esc(info.image)}')"` : ''}><span>Tentang artis</span></div>
          <div class="rp-about-body">
            <div class="rp-about-name-row">
              <div style="font-weight:700;font-size:15px">${esc(info.name)}</div>
              <button class="follow-btn ${following ? 'following' : ''}" id="rpFollowBtn" data-follow-id="${esc(info.id)}">${following ? 'Mengikuti' : 'Ikuti'}</button>
            </div>
            <div class="rp-about-meta">${info.listeners ? fmtCount(info.listeners) + ' pendengar bulanan' : ''}</div>
            ${info.bio ? `<p class="rp-about-text">${esc(info.bio)}</p>` : ''}
          </div>
        </div>`;
      const fb = $('#rpFollowBtn');
      if (fb) fb.addEventListener('click', async () => {
        const now = await toggleFollowArtist(info);
        refreshFollowButtons();
        toast(now ? `Kamu mengikuti ${info.name}` : `Berhenti mengikuti ${info.name}`, now);
      });
    } catch {
      if ($('#rpAbout') && this.current()?.id === tr.id) $('#rpAbout').innerHTML = '<p class="rp-empty">Info artis tidak tersedia.</p>';
    }
  },
};

function openRightPanel(mode) {
  state.rpMode = mode || 'now';
  state.rightPanelOpen = true;
  $('#rightPanel').hidden = false;
  $('#queueBtn').classList.toggle('active', state.rpMode === 'queue');
  Player.renderRightPanel();
  requestAnimationFrame(() => requestAnimationFrame(() => $('#middle').classList.remove('no-rp')));
}
function toggleRightPanel() {
  if (state.rightPanelOpen) {
    state.rightPanelOpen = false;
    $('#queueBtn').classList.remove('active');
    $('#middle').classList.add('no-rp');
    setTimeout(() => { if (!state.rightPanelOpen) $('#rightPanel').hidden = true; }, 410);
  } else {
    openRightPanel('now');
  }
}
function switchRpMode(mode) {
  state.rpMode = mode;
  $('#queueBtn').classList.toggle('active', mode === 'queue');
  Player.renderRightPanel(true);
}
$('#rpClose').addEventListener('click', () => { if (state.rightPanelOpen) toggleRightPanel(); });
$('#lyricsBtn').addEventListener('click', () => toggleLyricsView());
$('#queueBtn').addEventListener('click', () => {
  if (!state.rightPanelOpen) openRightPanel('queue');
  else if (state.rpMode !== 'queue') switchRpMode('queue');
  else toggleRightPanel();
});
$('#deviceBtn').addEventListener('click', () => showDevices());
function showDevices() {
  const tr = Player.current();
  const m = openModal(`
    <h2>Hubungkan ke perangkat</h2>
    <p>Musically di browser ini terhubung sebagai satu-satunya perangkat aktif. Perangkat lain di jaringan yang sama akan muncul di sini saat tersedia.</p>
    <div class="device-row">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><use href="/icons.svg#i-devices"/></svg>
      <div style="flex:1;min-width:0">
        <div style="font-weight:800;font-size:16px">Musically Web Player</div>
        <div style="font-size:13px;opacity:.75">Perangkat ini${tr ? ` · ${esc(tr.title)} — ${esc(tr.artist || '')}` : ''}</div>
      </div>
      ${tr ? eqHTML(!audio.paused) : ''}
    </div>
    <div class="set-row" style="border:none;padding-bottom:0">
      <div><div class="set-label">Volume</div><div class="set-desc">Mengontrol volume perangkat ini</div></div>
    </div>
    <input type="range" class="slider" id="devVol" min="0" max="100" style="width:100%;margin-top:8px">
    <div class="modal-btns"><button class="btn-pill primary" id="mOk">Tutup</button></div>`);
  const dv = m.querySelector('#devVol');
  dv.value = audio.muted ? 0 : vol.value;
  paintSlider(dv);
  dv.addEventListener('input', () => { vol.value = dv.value; audio.muted = dv.value === 0; applyVolume(); paintSlider(dv); });
  m.querySelector('#mOk').onclick = closeModal;
}

/* ================= ROUTER TAMPIAN & LIRIK BESAR ================= */
function routeView(v) {
  if (!v) return showHome();
  switch (v.name) {
    case 'search': { const inp = $('#searchInput'); if (inp) { inp.value = v.q || ''; $('#searchClear').hidden = !v.q; } return showSearch(v.q); }
    case 'browse': return showBrowse();
    case 'category': return showCategory({ name: v.q });
    case 'detail': return showDetail(v.type, v.id);
    case 'liked': return showLiked();
    case 'playlist': return showPlaylist(v.id);
    case 'section': return showSectionGrid(v.title, v.items || pools.get(v.pool) || []);
    default: return showHome();
  }
}
function showSectionGrid(title, items) {
  setView({ name: 'section', title, pool: items?.[0]?._pool || null, items });
  setMain(`<div class="view-pad" style="padding-bottom:6px"><h1 style="font-size:30px;font-weight:800">${esc(title)}</h1></div>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,180px);gap:16px;padding:14px 24px">${(items || []).map(it => cardHTML(it)).join('')}</div>`);
  Player.updateChrome();
}
function renderLyricsView() {
  const tr = Player.current(); if (!tr) return;
  setMain(`
    <div class="lyrics-view" id="lyricsView">
      <div class="lv-bg" id="lvBg" ${tr.cover ? `style="background-image:url('${esc(tr.cover)}')"` : ''}></div>
      <div class="lv-shade"></div>
      <div class="lv-head">
        ${tr.cover ? `<img src="${esc(tr.cover)}" alt="">` : `<div style="width:52px;height:52px;border-radius:6px;background:#2A2A2A;display:grid;place-items:center;color:#B3B3B3">${I.music}</div>`}
        <div><div class="lv-head-title">${esc(tr.title)}</div><div class="lv-head-artist">${esc(tr.artist)}</div></div>
        <div class="lv-offset" title="Geser sinkronisasi lirik bila meleset dari suara">
          <button class="icon-btn small" id="lvOffMinus" title="Lirik lebih lambat (−0,5 dtk)">−</button>
          <span id="lvOffVal">${fmtOffset()}</span>
          <button class="icon-btn small" id="lvOffPlus" title="Lirik lebih cepat (+0,5 dtk)">+</button>
        </div>
        <button class="icon-btn lv-close" id="lvClose" title="Tutup lirik (Esc)">${I.x}</button>
      </div>
      <div class="lv-lines" id="lvLines"><p style="font-size:22px">Memuat lirik…</p></div>
      <p class="lv-hint">Ketuk baris lirik untuk melompat ke bagian lagu tersebut.</p>
    </div>`);
  $('#lvClose')?.addEventListener('click', closeLyricsView);
  const bumpOff = d => { setLyricOffset(lyricOffsetMs + d); const v = $('#lvOffVal'); if (v) v.textContent = fmtOffset(); Player.syncLyrics(true); };
  $('#lvOffMinus')?.addEventListener('click', () => bumpOff(-500));
  $('#lvOffPlus')?.addEventListener('click', () => bumpOff(500));
  coverColor(tr.cover, tr.title).then(c => {
    const lv = $('#lyricsView');
    if (lv) lv.style.background = `linear-gradient(180deg, ${c.replace('rgb(', 'rgba(').replace(')', ',0.35)')} 0%, #12121c 72%)`;
  });
  Player.paintLyrics();
  Player.loadLyrics(tr);
}
function toggleLyricsView() { state.lyricsOpen ? closeLyricsView() : openLyricsView(); }
function openLyricsView() {
  if (!Player.current()) { toast('Putar lagu terlebih dahulu untuk melihat lirik.'); return; }
  if (state.lyricsOpen) return;
  if (state.view?.name !== 'lyrics') state.viewBeforeLyrics = { ...state.view };
  state.lyricsOpen = true; state.view = { name: 'lyrics' };
  $('#lyricsBtn').classList.add('active');
  renderLyricsView();
}
function closeLyricsView() {
  if (!state.lyricsOpen) return;
  state.lyricsOpen = false;
  $('#lyricsBtn').classList.remove('active');
  routeView(state.viewBeforeLyrics);
}
/* klik baris lirik = lompat ke bait itu (seperti Spotify) */
document.addEventListener('click', e => {
  const lp = e.target.closest('#lvLines p[data-line], #rpLyrics p[data-line], #fsLyrics p[data-line]');
  if (!lp || !Player.lyrics) return;
  const line = Player.lyrics[+lp.dataset.line];
  if (!line) return;
  const lvB = $('#lvLines'); if (lvB) lvB._manualIdx = -1;
  audio.currentTime = line.startTimeMs / 1000;
  if (audio.paused) audio.play().catch(() => {});
});

/* ================= LAYAR PENUH LAGU ================= */
function toggleFsView() { state.fsOpen ? closeFsView() : openFsView(); }
function openFsView() {
  if (!Player.current()) { toast('Putar lagu terlebih dahulu.'); return; }
  state.fsOpen = true; $('#fsView').hidden = false; Player.updateChrome(); syncFsProgress(); syncMobileNav();
  const lg = $('#fsLogo'); if (lg && !lg.innerHTML) lg.innerHTML = LOGO_SVG() + '<span>Musically</span>';
  /* pulihkan mode lirik terakhir */
  let savedMode = false;
  try { savedMode = localStorage.getItem('musically:fsLyricMode') === '1'; } catch {}
  if (savedMode !== state.fsLyricMode || savedMode) setFsLyricMode(savedMode);
  else Player.syncLyrics(true);
}
function closeFsView() { state.fsOpen = false; $('#fsView').hidden = true; syncMobileNav(); }
$('#fsBtn').addEventListener('click', toggleFsView);
$('#miniBtn').addEventListener('click', () => {
  if (!Player.current()) { toast('Putar lagu terlebih dahulu.'); return; }
  state.miniOpen = !state.miniOpen;
  $('#miniPlayer').hidden = !state.miniOpen;
  $('#miniBtn').classList.toggle('active', state.miniOpen);
  Player.updateChrome();
});
$('#miniClose').addEventListener('click', () => { state.miniOpen = false; $('#miniPlayer').hidden = true; $('#miniBtn').classList.remove('active'); });
$('#miniPlayBtn').addEventListener('click', () => Player.toggle());
$('#miniNext').addEventListener('click', () => Player.next(true));
$('#miniPrev').addEventListener('click', () => Player.prev());
$('#miniCover').addEventListener('dblclick', toggleFsView);
$('#fsClose').addEventListener('click', closeFsView);
/* kontrol now playing penuh */
$('#fsPlayBtn')?.addEventListener('click', () => Player.toggle());
$('#fsPrev')?.addEventListener('click', () => Player.prev());
$('#fsNext')?.addEventListener('click', () => Player.next(true));
$('#fsShuffle')?.addEventListener('click', () => $('#shuffleBtn').click());
$('#fsRepeat')?.addEventListener('click', () => $('#repeatBtn').click());
$('#fsLikeBtn')?.addEventListener('click', () => { const tr = Player.current(); if (tr) toggleLike(tr); });
/* Mode layar penuh ke-2: lirik berjalan di kanan, logo + kontrol di kiri.
   Mode terakhir diingat (localStorage) dan diterapkan tiap layar penuh dibuka. */
function setFsLyricMode(on) {
  state.fsLyricMode = !!on;
  const v = $('#fsView');
  v?.classList.toggle('fs-lyrics-mode', state.fsLyricMode);
  const pane = $('#fsLyricPane');
  if (pane) pane.hidden = !state.fsLyricMode;
  $('#fsLyricsBtn')?.classList.toggle('active', state.fsLyricMode);
  try { localStorage.setItem('musically:fsLyricMode', state.fsLyricMode ? '1' : '0'); } catch {}
  if (state.fsLyricMode) {
    Player.paintLyrics();
    requestAnimationFrame(() => { fitLyrics($('#fsLyrics')); Player.syncLyrics(true); });
  }
}
$('#fsLyricsBtn')?.addEventListener('click', () => setFsLyricMode(!state.fsLyricMode));
$('#fsQueueBtn')?.addEventListener('click', () => { closeFsView(); openRightPanel('queue'); });
/* ponsel: ketuk area lagu di player ringkas membuka now playing penuh */
$('#plLeft')?.addEventListener('click', e => {
  if (e.target.closest('#plLikeBtn')) return;
  if (window.matchMedia('(max-width: 860px)').matches && Player.current()) openFsView();
});
$('#plCover').addEventListener('dblclick', toggleFsView);
$('#plCover').addEventListener('click', () => {
  if (!Player.current()) return;
  if (!state.rightPanelOpen) openRightPanel('now');
  else if (state.rpMode !== 'now') switchRpMode('now');
});

/* kontrol player */
$('#playBtn').addEventListener('click', () => Player.toggle());
$('#nextBtn').addEventListener('click', () => Player.next(true));
$('#prevBtn').addEventListener('click', () => Player.prev());
$('#shuffleBtn').addEventListener('click', e => {
  Player.shuffle = !Player.shuffle;
  e.currentTarget.classList.toggle('active', Player.shuffle);
  toast(Player.shuffle ? 'Putar acak aktif' : 'Putar acak nonaktif');
});
$('#repeatBtn').addEventListener('click', e => {
  Player.repeat = (Player.repeat + 1) % 3;
  e.currentTarget.classList.toggle('active', Player.repeat > 0);
  $('#repeatOne').hidden = Player.repeat !== 2;
  toast(Player.repeat === 0 ? 'Ulangi nonaktif' : Player.repeat === 1 ? 'Ulangi semua' : 'Ulangi lagu ini');
});
$('#plLikeBtn').addEventListener('click', () => { const tr = Player.current(); if (tr) toggleLike(tr); else toast('Putar lagu terlebih dahulu.'); });

const seek = $('#seekSlider');
seek.addEventListener('input', () => { Player.seeking = true; paintSeek(); });
seek.addEventListener('change', () => {
  const d = audio.duration && isFinite(audio.duration) ? audio.duration : (Player.current()?.duration_ms || 0) / 1000;
  if (d > 0) audio.currentTime = (seek.value / 1000) * d;
  Player.seeking = false; paintSeek(); Player.syncLyrics(true);
});
seek.addEventListener('mouseenter', () => { seekHovered = true; paintSeek(); });
seek.addEventListener('mouseleave', () => { seekHovered = false; paintSeek(); });
function paintSlider(el) {
  const pct = (el.value / el.max) * 100;
  el.style.setProperty('--p', pct + '%');
}
let seekPaintKey = '';
function paintSeek() {
  const d = audio.duration && isFinite(audio.duration) ? audio.duration : (Player.current()?.duration_ms || 0) / 1000;
  const p = seek.value / 1000;
  let b = p;
  try { if (d > 0 && audio.buffered.length) b = Math.min(1, audio.buffered.end(audio.buffered.length - 1) / d); } catch {}
  const key = `${Math.round(p * 500)}|${Math.round(b * 200)}|${seekHovered ? 1 : 0}`;
  if (key === seekPaintKey) return;
  seekPaintKey = key;
  const c1 = '#ffffff', c2 = seekHovered ? '#e8e8e8' : '#d9d9d9';
  seek.style.backgroundImage = `linear-gradient(90deg, ${c1}, ${c2}), linear-gradient(rgba(255,255,255,.25),rgba(255,255,255,.25))`;
  seek.style.backgroundSize = `${p * 100}% 100%, ${b * 100}% 100%`;
  seek.style.backgroundRepeat = 'no-repeat';
  seek.style.backgroundColor = 'rgba(255,255,255,.13)';
}
/* cermin progres ke now playing penuh */
const fsSeek = $('#fsSeek');
function syncFsProgress() {
  if (!fsSeek) return;
  const d = audio.duration && isFinite(audio.duration) ? audio.duration : (Player.current()?.duration_ms || 0) / 1000;
  if (!Player.seeking && !(document.activeElement === fsSeek) && d > 0) fsSeek.value = Math.round((audio.currentTime / d) * 1000);
  paintSlider(fsSeek);
  const ct = $('#fsCurTime'); if (ct) ct.textContent = fmtSec(audio.currentTime);
  if (d > 0) { const dt = $('#fsDurTime'); if (dt) dt.textContent = fmtSec(d); }
}
fsSeek?.addEventListener('input', () => { Player.seeking = true; paintSlider(fsSeek); });
fsSeek?.addEventListener('change', () => {
  const d = audio.duration && isFinite(audio.duration) ? audio.duration : (Player.current()?.duration_ms || 0) / 1000;
  if (d > 0) audio.currentTime = (fsSeek.value / 1000) * d;
  Player.seeking = false; paintSlider(fsSeek); Player.syncLyrics(true);
});
const vol = $('#volSlider');
function setVolIcon() {
  const u = $('#volUse'); if (!u) return;
  const v = audio.muted ? 0 : +vol.value;
  const id = v === 0 ? 'i-vol-mute' : (v < 55 ? 'i-vol-low' : 'i-vol-high');
  u.setAttribute('href', `/icons.svg#${id}`);
}
function applyVolume() { audio.volume = vol.value / 100; localStorage.setItem('musically:vol', vol.value); paintSlider(vol); setVolIcon(); }
vol.addEventListener('input', () => { audio.muted = false; applyVolume(); });
$('#muteBtn').addEventListener('click', () => { audio.muted = !audio.muted; setVolIcon(); toast(audio.muted ? 'Dibisukan' : 'Suara dinyalakan'); });

audio.addEventListener('timeupdate', () => {
  const d = audio.duration && isFinite(audio.duration) ? audio.duration : (Player.current()?.duration_ms || 0) / 1000;
  $('#curTime').textContent = fmtSec(audio.currentTime);
  if (d > 0) $('#durTime').textContent = fmtSec(d);
  if (!Player.seeking && d > 0) { seek.value = Math.round((audio.currentTime / d) * 1000); }
  paintSeek();
  syncFsProgress();
  Player.syncLyrics();
});
audio.addEventListener('loadedmetadata', () => {
  if (isFinite(audio.duration)) {
    $('#durTime').textContent = fmtSec(audio.duration);
    const tr = Player.current();
    if (tr && !tr.duration_ms && !Player.fallbackUsed) {
      tr.duration_ms = Math.round(audio.duration * 1000);
      trackMap.set(tr.id, tr);
      $$(`.track-row[data-track-id="${tr.id}"] .tr-dur`).forEach(el => el.textContent = fmtSec(audio.duration));
    }
  }
});
audio.addEventListener('play', () => {
  if (state.roomPlayBlocked) { state.roomPlayBlocked = false; updateRoomLock(); }
  document.body.classList.remove('resolving');
  Player.updateChrome(); startProgressLoop(); Player.syncLyrics(true);
  if (state.room?.isHost && !state.roomApplying) roomSend('play', { position_ms: Math.round((audio.currentTime || 0) * 1000) });
  /* prefetch URL lagu berikutnya agar transisi tanpa jeda resolusi */
  const nx = Player.queue[Player.index + 1];
  if (nx && !nx.directUrl && nx.type === 'track' && !Player.streamCache.has(nx.id)) Player.resolveStream(nx.id).catch(() => {});
});
/* loop 60fps: progress bar + karaoke bergerak halus (bukan steppy ~4x/detik) */
let progressRaf = null, lastCurSec = -1, lastPosStateAt = 0;
function startProgressLoop() {
  if (progressRaf) return;
  const tick = () => {
    progressRaf = requestAnimationFrame(tick);
    if (audio.paused) { cancelAnimationFrame(progressRaf); progressRaf = null; return; }
    const d = audio.duration && isFinite(audio.duration) ? audio.duration : (Player.current()?.duration_ms || 0) / 1000;
    const sec = Math.floor(audio.currentTime || 0);
    if (sec !== lastCurSec) {
      lastCurSec = sec; $('#curTime').textContent = fmtSec(audio.currentTime); if (d > 0) $('#durTime').textContent = fmtSec(d);
      /* posisi di kontrol media OS (notifikasi layar kunci / pusat notifikasi Windows & Android) */
      if ('mediaSession' in navigator && d > 0 && performance.now() - lastPosStateAt > 900) {
        lastPosStateAt = performance.now();
        try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(audio.currentTime || 0, d), playbackRate: 1 }); } catch {}
      }
    }
    if (!Player.seeking && d > 0) seek.value = Math.round((audio.currentTime / d) * 1000);
    paintSeek();
    syncFsProgress();
    Player.syncLyrics();
  };
  progressRaf = requestAnimationFrame(tick);
}
audio.addEventListener('pause', () => { Player.updateChrome(); Player.syncLyrics(true); if (state.room?.isHost && !state.roomApplying) roomSend('pause', { position_ms: Math.round((audio.currentTime || 0) * 1000) }); });
/* seek selesai / metadata baru: paksa lirik menyesuaikan waktu sekarang (juga saat berhenti) */
audio.addEventListener('seeked', () => { Player.syncLyrics(true); if (state.room?.isHost && !state.roomApplying) roomSend('seek', { position_ms: Math.round((audio.currentTime || 0) * 1000) }); });
audio.addEventListener('ended', () => {
  if (Player.repeat === 2) { audio.currentTime = 0; audio.play().catch(()=>{}); return; }
  Player.next(false);
});
audio.addEventListener('error', () => {
  const tr = Player.current(); if (!tr) return;
  /* MEDIA_ERR_ABORTED (1): lagu diganti user — jangan fallback ke preview */
  if (audio.error?.code === 1) return;
  if (audio.dataset.trackId && audio.dataset.trackId !== tr.id) return;
  document.body.classList.remove('resolving');
  const previewOn = localStorage.getItem('musically:previewFallback') !== '0';
  /* coba sekali dengan URL mp3 segar sebelum menyerah ke preview */
  if (!Player._streamRetry && !Player.fallbackUsed && !tr.directUrl && tr.type === 'track') {
    Player._streamRetry = true;
    Player.streamCache.delete(tr.id);
    (async () => {
      try {
        const url = await Player.resolveStream(tr.id, true);
        if (Player.current()?.id !== tr.id || audio.dataset.trackId !== tr.id) return;
        audio.src = url;
        audio.play().catch(() => {});
      } catch {
        if (previewOn) Player.fallbackToPreview(tr);
        else { Player.updateChrome(); toast('Tidak dapat memutar lagu ini saat ini. Coba lagi nanti.'); }
      }
    })();
    return;
  }
  if (!Player.fallbackUsed && previewOn && !tr.directUrl && tr.type === 'track') {
    Player.fallbackToPreview(tr);
    return;
  }
  Player.updateChrome();
  toast('Tidak dapat memutar lagu ini saat ini. Coba lagi nanti.');
});
if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('play', () => audio.play().catch(()=>{}));
  navigator.mediaSession.setActionHandler('pause', () => audio.pause());
  navigator.mediaSession.setActionHandler('nexttrack', () => Player.next(true));
  navigator.mediaSession.setActionHandler('previoustrack', () => Player.prev());
  try { navigator.mediaSession.setActionHandler('seekbackward', d => { audio.currentTime = Math.max(0, (audio.currentTime || 0) - (d.seekOffset || 10)); }); } catch {}
  try { navigator.mediaSession.setActionHandler('seekforward', d => { audio.currentTime = Math.min(audio.duration || 0, (audio.currentTime || 0) + (d.seekOffset || 10)); }); } catch {}
  try { navigator.mediaSession.setActionHandler('seekto', d => { if (d.seekTime != null) audio.currentTime = d.seekTime; }); } catch {}
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#appView').hidden) {
    if (state.fsOpen) closeFsView();
    else if (state.lyricsOpen) closeLyricsView();
    closePopup(); return;
  }
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
  if ($('#appView').hidden) return;
  if (e.code === 'Space' || e.code === 'KeyK') { e.preventDefault(); Player.toggle(); }
  else if (e.code === 'ArrowRight') audio.currentTime = Math.min((audio.currentTime||0) + 10, (audio.duration||0));
  else if (e.code === 'ArrowLeft') audio.currentTime = Math.max(0, (audio.currentTime||0) - 10);
  else if ((e.code === 'ArrowUp' && (e.altKey || e.ctrlKey || e.metaKey))) { e.preventDefault(); vol.value = Math.min(100, +vol.value + 10); applyVolume(); }
  else if ((e.code === 'ArrowDown' && (e.altKey || e.ctrlKey || e.metaKey))) { e.preventDefault(); vol.value = Math.max(0, +vol.value - 10); applyVolume(); }
  else if (e.code === 'KeyF') toggleFsView();
  else if (e.code === 'KeyM') { audio.muted = !audio.muted; setVolIcon(); }
  else if (e.code === 'KeyN') Player.next(true);
  else if (e.code === 'KeyP') Player.prev();
  else if (e.code === 'KeyS') $('#shuffleBtn').click();
  else if (e.code === 'KeyR') $('#repeatBtn').click();
  else if (e.code === 'KeyL') toggleLyricsView();
  else if (e.code === 'KeyQ') $('#queueBtn').click();
  else if (e.key === '?') showShortcuts();
  else if (e.code === 'Slash' && !e.shiftKey) { e.preventDefault(); $('#searchInput').focus(); }
});

/* ================= LIKE / PLAYLIST (library user) ================= */
function syncLikeButtons() {
  $$('[data-like-id]').forEach(b => {
    const on = isLiked(b.dataset.likeId);
    b.classList.toggle('liked', on);
    b.innerHTML = heartHTML(on);
  });
}
async function toggleLike(track) {
  const tr = normTrack(track); if (!tr) return;
  try {
    const d = await api('POST', '/api/library/like', { track: tr });
    state.user.liked = d.user.liked;
    toast(isLiked(tr.id) ? 'Ditambahkan ke Lagu yang disukai' : 'Dihapus dari Lagu yang disukai', true);
    renderLibrary(); syncLikeButtons(); Player.updateChrome();
    if (state.view.name === 'liked') showLiked(true);
  } catch (e) { toast(e.message); }
}
document.addEventListener('click', e => {
  const likeBtn = e.target.closest('[data-like-id]');
  if (likeBtn) { e.stopPropagation(); const tr = trackMap.get(likeBtn.dataset.likeId); if (tr) toggleLike(tr); }
});

/* popup menu "+ tambah ke playlist" */
function closePopup() { $('#popupMenu').hidden = true; }
function showPopupInserted(items, placeX, placeY) {
  const menu = $('#popupMenu');
  menu.innerHTML = items.map((it, i) => it.head
    ? `<div class="popup-head">${esc(it.head)}</div>`
    : `<button class="popup-item ${it.danger ? 'danger' : ''}" data-pi="${i}">${it.icon || ''}<span>${esc(it.label)}</span></button>`).join('');
  menu.hidden = false;
  menu.style.visibility = 'hidden'; menu.style.left = '0px'; menu.style.top = '0px';
  const mw = menu.offsetWidth, mh = menu.offsetHeight;
  menu.style.left = Math.max(8, Math.min(placeX(mw), window.innerWidth - mw - 8)) + 'px';
  menu.style.top = Math.max(8, Math.min(placeY(mh), window.innerHeight - mh - 8)) + 'px';
  menu.style.visibility = 'visible';
  menu.querySelectorAll('[data-pi]').forEach(b => b.addEventListener('click', () => { closePopup(); items[+b.dataset.pi].onclick && items[+b.dataset.pi].onclick(); }));
}
function openPopup(anchor, items) {
  anchor.setAttribute('data-popup-anchor', '1');
  const r = anchor.getBoundingClientRect();
  showPopupInserted(items, mw => r.right - mw, mh => (r.bottom + mh + 8 < window.innerHeight ? r.bottom + 6 : r.top - mh - 6));
}
function openPopupAt(x, y, items) {
  showPopupInserted(items, () => x, () => y);
}
function trackMenuItems(tr, list, idx, ctx) {
  const items = [
    { label: isLiked(tr.id) ? 'Tidak sukai lagu ini' : 'Sukai lagu ini', icon: heartHTML(isLiked(tr.id)), onclick: () => toggleLike(tr) },
    { label: 'Putar', icon: I.play, onclick: () => { if (Player.current()?.id === tr.id) Player.toggle(); else Player.playQueue(list, idx, ctx); } },
  ];
  items.push(
    { label: 'Putar berikutnya', icon: I.play, onclick: () => Player.addToQueue(tr, true) },
    { label: 'Tambahkan ke antrean', icon: I.plusCircle, onclick: () => Player.addToQueue(tr, false) },
  );
  items.push(...trackPopupItems(tr));
  if (tr.artist) items.push({
    label: 'Lihat artis', icon: I.music,
    onclick: async () => { try { const s = await api('GET', `/api/search?q=${encodeURIComponent(tr.artist.split(',')[0].trim())}`); const a = (s.artists || [])[0]; if (a) showDetail('artist', a.id); } catch {} },
  });
  if (tr.albumId) items.push({ label: 'Buka album', icon: I.music, onclick: () => showDetail('album', tr.albumId) });
  items.push({
    label: 'Salin tautan lagu', icon: I.plus,
    onclick: () => {
      const url = `https://open.spotify.com/track/${tr.id}`;
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Tautan lagu disalin', true)).catch(() => toast(url));
      else toast(url);
    },
  });
  return items;
}
function trackPopupItems(tr) {
  const items = [{ head: 'Tambahkan ke playlist' }];
  (state.user?.playlists || []).forEach(pl => items.push({
    label: pl.name, icon: I.music,
    onclick: async () => {
      try { const d = await api('POST', `/api/library/playlists/${pl.id}/tracks`, { track: tr }); state.user.playlists = d.user.playlists; renderLibrary(); toast(`Ditambahkan ke ${pl.name}`, true); }
      catch (e) { toast(e.message); }
    },
  }));
  items.push({ label: 'Playlist baru', icon: I.plus, onclick: () => createPlaylistModal(async pl => {
    try { const d = await api('POST', `/api/library/playlists/${pl.id}/tracks`, { track: tr }); state.user.playlists = d.user.playlists; renderLibrary(); toast(`Ditambahkan ke ${pl.name}`, true); }
    catch (e) { toast(e.message); }
  })});
  return items;
}

/* modal generik */
function openModal(html) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modal-backdrop"><div class="modal">${html}</div></div>`;
  root.querySelector('.modal-backdrop').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
  return root.querySelector('.modal');
}
function closeModal() { $('#modalRoot').innerHTML = ''; }
function createPlaylistModal(onCreated) {
  const m = openModal(`
    <h2>Buat playlist</h2><p>Beri nama playlist barumu.</p>
    <input class="auth-input" id="plName" type="text" maxlength="100" placeholder="Nama playlist" value="Playlist saya">
    <input class="auth-input" id="plDesc" type="text" maxlength="200" placeholder="Deskripsi (opsional)">
    <div class="modal-btns"><button class="btn-pill ghost" id="mCancel">Batal</button><button class="btn-pill primary" id="mOk">Buat</button></div>`);
  m.querySelector('#plName').focus(); m.querySelector('#plName').select();
  m.querySelector('#mCancel').onclick = closeModal;
  const submit = async () => {
    const name = m.querySelector('#plName').value.trim();
    if (!name) { toast('Nama playlist wajib diisi.'); return; }
    try {
      const d = await api('POST', '/api/library/playlists', { name, description: m.querySelector('#plDesc').value.trim() });
      state.user.playlists = d.user.playlists; renderLibrary(); closeModal();
      const pl = d.user.playlists[d.user.playlists.length - 1];
      toast(`Playlist "${name}" dibuat`, true);
      if (onCreated) onCreated(pl); else if (pl) showPlaylist(pl.id);
    } catch (e) { toast(e.message); }
  };
  m.querySelector('#mOk').onclick = submit;
  m.querySelector('#plName').addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
}
function confirmModal(title, msg, okLabel, onOk) {
  const m = openModal(`<h2>${esc(title)}</h2><p>${esc(msg)}</p>
    <div class="modal-btns"><button class="btn-pill ghost" id="mCancel">Batal</button><button class="btn-pill danger" id="mOk">${esc(okLabel)}</button></div>`);
  m.querySelector('#mCancel').onclick = closeModal;
  m.querySelector('#mOk').onclick = async () => { closeModal(); await onOk(); };
}
function showProfile() {
  const u = state.user; if (!u) return;
  const initial = ((u.name || u.email || 'M').trim()[0] || 'M').toUpperCase();
  const since = u.created_at ? new Date(u.created_at * 1000).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const m = openModal(`
    <div class="profile-head">
      <div class="profile-av">${esc(initial)}</div>
      <div><h2 style="margin-bottom:2px">${esc(u.name || 'Pengguna')}</h2>
      <p>${esc(u.email)}</p><p style="font-size:13px">Anggota sejak ${esc(since)}</p></div>
    </div>
    <div class="profile-stats">
      <div class="stat"><div class="n">${(u.liked || []).length}</div><div class="l">Disukai</div></div>
      <div class="stat"><div class="n">${(u.playlists || []).length}</div><div class="l">Playlist</div></div>
      <div class="stat"><div class="n">${(u.followed_artists || []).length}</div><div class="l">Artis diikuti</div></div>
      <div class="stat"><div class="n">${(u.saved_albums || []).length}</div><div class="l">Album tersimpan</div></div>
    </div>
    <div class="modal-btns">
      <button class="btn-pill ghost" id="profSettings">Pengaturan</button>
      <button class="btn-pill danger" id="profLogout">Keluar</button>
      <button class="btn-pill primary" id="mOk">Tutup</button>
    </div>`);
  m.querySelector('#mOk').onclick = closeModal;
  m.querySelector('#profLogout').onclick = async () => { closeModal(); await signOut(); };
  m.querySelector('#profSettings').onclick = () => { closeModal(); showSettings(); };
}
function showSettings() {
  const reduced = localStorage.getItem('musically:reducedMotion') === '1';
  const previewFb = localStorage.getItem('musically:previewFallback') !== '0';
  const isNative = !!window.__musicallyNative;
  const savedServer = localStorage.getItem('musically:serverUrl') || '';
  const m = openModal(`
    <h2>Pengaturan</h2><p>Atur pengalaman mendengarkanmu di Musically Web Player.</p>
    <div class="set-row">
      <div><div class="set-label">Kurangi animasi</div><div class="set-desc">Meminimalkan animasi dan transisi antarmuka.</div></div>
      <label class="switch"><input type="checkbox" id="setMotion" ${reduced ? 'checked' : ''}><span class="track"></span></label>
    </div>
    <div class="set-row">
      <div><div class="set-label">Cadangan pratinjau resmi</div><div class="set-desc">Jika audio penuh gagal dimuat, putar pratinjau resmi 30 detik sebagai cadangan.</div></div>
      <label class="switch"><input type="checkbox" id="setPreview" ${previewFb ? 'checked' : ''}><span class="track"></span></label>
    </div>
    <div class="set-row" style="display:block">
      <div class="set-label">Volume default</div>
      <input type="range" class="slider" id="setVol" min="0" max="100" style="width:100%;margin-top:12px">
    </div>
    <div class="set-row">
      <div><div class="set-label">Pintasan keyboard</div><div class="set-desc">Kontrol pemutaran tanpa menyentuh mouse.</div></div>
      <button class="btn-pill ghost" id="setShortcuts">Lihat</button>
    </div>
    ${isNative ? `<div class="set-row" style="display:block">
      <div class="set-label">Server bersama (Listen Together antar perangkat)</div>
      <div class="set-desc">Arahkan aplikasi ini ke satu server Musically yang sama (mis. PC rumah atau tunnel) agar kode room berfungsi di semua perangkat. Tanpa ini, tiap aplikasi memakai servernya sendiri.</div>
      <input class="auth-input" id="setServerUrl" type="url" placeholder="https://xxxx.trycloudflare.com atau http://192.168.1.5:8080" value="${esc(savedServer)}" style="margin-top:10px">
      <div class="modal-btns" style="justify-content:flex-start;margin-top:12px">
        <button class="btn-pill primary" id="setServerConnect">Hubungkan</button>
        <button class="btn-pill ghost" id="setServerDisconnect">Putuskan</button>
      </div>
    </div>` : ''}
    <div class="modal-btns"><button class="btn-pill primary" id="mOk">Selesai</button></div>`);
  document.body.classList.toggle('reduced-motion', reduced);
  const sv = m.querySelector('#setVol'); sv.value = vol.value; paintSlider(sv);
  sv.addEventListener('input', () => { vol.value = sv.value; audio.muted = sv.value === 0; applyVolume(); paintSlider(sv); });
  m.querySelector('#setMotion').addEventListener('change', e => {
    localStorage.setItem('musically:reducedMotion', e.target.checked ? '1' : '0');
    document.body.classList.toggle('reduced-motion', e.target.checked);
  });
  m.querySelector('#setPreview').addEventListener('change', e => localStorage.setItem('musically:previewFallback', e.target.checked ? '1' : '0'));
  m.querySelector('#setShortcuts').onclick = () => { closeModal(); showShortcuts(); };
  const srvInp = m.querySelector('#setServerUrl');
  m.querySelector('#setServerConnect')?.addEventListener('click', () => {
    const v = (srvInp?.value || '').trim().replace(/\/+$/, '');
    if (!v) { toast('Isi URL server dulu.'); return; }
    try { new URL(v); } catch { toast('URL server tidak valid.'); return; }
    localStorage.setItem('musically:serverUrl', v);
    localStorage.setItem('musically:localOrigin', location.origin);
    toast('Menghubungkan ke server bersama…');
    setTimeout(() => { location.href = v + '/?shared=' + encodeURIComponent(location.origin); }, 350);
  });
  m.querySelector('#setServerDisconnect')?.addEventListener('click', () => {
    localStorage.removeItem('musically:serverUrl');
    const lo = sessionStorage.getItem('musically:localOrigin') || localStorage.getItem('musically:localOrigin');
    if (lo && lo !== location.origin) location.href = lo.replace(/\/+$/, '') + '/?local=1';
    else { toast('Server bersama diputuskan — memakai server bawaan aplikasi'); closeModal(); }
  });
  m.querySelector('#mOk').onclick = closeModal;
}
function showShortcuts() {
  const rows = [
    ['Spasi / K', 'Putar / jeda'], ['N', 'Lagu berikutnya'], ['P', 'Lagu sebelumnya'],
    ['S', 'Acak (shuffle)'], ['R', 'Ulangi: mati → semua → satu'], ['← / →', 'Mundur / maju 10 detik'],
    ['Alt + ↑ / ↓', 'Volume naik / turun'], ['M', 'Bisukan suara'], ['L', 'Buka / tutup lirik'],
    ['Q', 'Buka antrean'], ['F', 'Layar penuh lagu'], ['/', 'Fokus ke pencarian'], ['?', 'Tampilkan pintasan ini'], ['Esc', 'Tutup layar penuh / lirik / menu'],
  ];
  const m = openModal(`<h2>Pintasan keyboard</h2><p>Gunakan pintasan berikut di mana saja (selain saat mengetik).</p>
    <table class="sc-table">${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>
    <div class="modal-btns"><button class="btn-pill primary" id="mOk">Tutup</button></div>`);
  m.querySelector('#mOk').onclick = closeModal;
}
function showAbout() {
  const info = state.appInfo || { name: 'Musically', version: '1.1.7-CxW6', build: 'CxW6', maker: 'CxW Production', description: '' };
  const m = openModal(`
    <div class="about-logo">${LOGO_SVG()}</div>
    <div class="about-ver"><div class="v">${esc(info.name)}</div>
    <div class="b">Versi ${esc(info.version)} &middot; Build ${esc(info.build)} &middot; Buatan ${esc(info.maker)}</div></div>
    <p style="margin-top:14px">${esc(info.description || 'Web music player dengan tampilan modern, langsung dari browser.')}</p>
    <p style="margin-top:12px">Pintasan: <span class="kbd">Spasi</span> putar/jeda &middot; <span class="kbd">←</span><span class="kbd">→</span> lompat 10 detik &middot; <span class="kbd">M</span> bisu &middot; <span class="kbd">N</span>/<span class="kbd">P</span> berikutnya/sebelumnya</p>
    <p style="margin-top:10px;font-size:12px;color:#8a8a8a">Mesin musik: spotify.js — Creator: IzzXd</p>
    <div class="modal-btns"><button class="btn-pill primary" id="mOk">Tutup</button></div>`);
  m.querySelector('#mOk').onclick = closeModal;
}

/* ================= SIDEBAR / KOLEKSI ================= */
const likedTile = (size=48) => `<div class="side-cover-tile" style="width:${size}px;height:${size}px;background:linear-gradient(135deg,#f2f2f2,#7d7d7d);border-radius:10px">
  <svg viewBox="0 0 24 24" width="22" height="22" fill="#000"><path d="M12 20.7C6.4 17 3 13.9 3 10.4 3 7.6 5.2 5.4 8 5.4c1.6 0 3.1.8 4 2 .9-1.2 2.4-2 4-2 2.8 0 5 2.2 5 5 0 3.5-3.4 6.6-9 10.3z"/></svg></div>`;

function libMatches(text) {
  const q = (state.libSearch || '').toLowerCase();
  return !q || String(text || '').toLowerCase().includes(q);
}
function sortedPlaylists(list) {
  const arr = (list || []).slice();
  if (state.libSort === 'az') arr.sort((a, b) => a.name.localeCompare(b.name));
  else if (state.libSort === 'tracks') arr.sort((a, b) => (b.tracks?.length || 0) - (a.tracks?.length || 0));
  else if (state.libSort === 'oldest') arr.reverse();
  return arr;
}
function derivedAlbums() {
  const map = new Map();
  const add = a => { if (a?.id && !map.has(a.id)) map.set(a.id, a); };
  (state.user?.saved_albums || []).forEach(a => add({ id: a.id, title: a.title, artist: a.artist, cover: a.cover, saved: true }));
  [...(state.user?.liked || []), ...(state.user?.playlists || []).flatMap(pl => pl.tracks || [])]
    .forEach(t => { if (t.albumId) add({ id: t.albumId, title: t.album || 'Album', artist: t.artist || '', cover: t.cover || null }); });
  return [...map.values()];
}
/* tautan playlist lokal yang dibagikan: /#playlist/<id> */
function renderLibrary() {
  const list = $('#sideList'); if (!state.user || !list) return;
  const scrollPos = list.scrollTop;
  const f = state.sideFilter;
  const cur = Player.current();
  let html = '';
  if ((f === 'all' || f === 'liked') && libMatches('Lagu yang disukai')) {
    html += `<div class="side-item ${state.view.name==='liked'?'active':''}" data-lib="liked">
      ${likedTile()}
      <div class="side-item-text"><div class="side-item-title">Lagu yang disukai</div>
      <div class="side-item-sub"><span class="dot-pin"></span>Playlist &middot; ${state.user.liked.length} lagu</div></div></div>`;
  }
  if (f === 'all' || f === 'playlist') {
    sortedPlaylists(state.user.playlists).filter(pl => libMatches(pl.name)).forEach(pl => {
      const cov = pl.tracks?.find(t => t.cover)?.cover;
      html += `<div class="side-item ${state.view.name==='playlist'&&state.view.id===pl.id?'active':''}" data-lib="playlist" data-id="${esc(pl.id)}">
        ${cov ? `<img class="side-cover" src="${esc(cov)}" alt="">` : `<div class="side-cover-tile" style="background:#2A2A2A;color:#B3B3B3">${I.music}</div>`}
        <div class="side-item-text"><div class="side-item-title">${esc(pl.name)}</div>
        <div class="side-item-sub">Playlist &middot; ${pl.tracks.length} lagu</div></div></div>`;
    });
  }
  if (f === 'all' || f === 'artist') {
    const artists = (state.user.followed_artists || []).filter(a => libMatches(a.name));
    if (artists.length) html += `<div class="side-sec">${f === 'artist' ? 'Artis yang diikuti' : 'Artis'}</div>`;
    artists.forEach(a => {
      html += `<div class="side-item" data-lib="artist" data-id="${esc(a.id)}">
        ${a.image ? `<img class="side-cover round" src="${esc(a.image)}" alt="">` : `<div class="side-cover-tile round" style="background:#2A2A2A;color:#B3B3B3">${I.music}</div>`}
        <div class="side-item-text"><div class="side-item-title">${esc(a.name)}</div>
        <div class="side-item-sub">Artis</div></div></div>`;
    });
  }
  if (f === 'all' || f === 'album') {
    const albums = derivedAlbums().filter(a => libMatches(`${a.title} ${a.artist}`));
    if (albums.length && f === 'album') html += `<div class="side-sec">Album</div>`;
    albums.forEach(a => {
      html += `<div class="side-item" data-lib="album" data-id="${esc(a.id)}">
        ${a.cover ? `<img class="side-cover" src="${esc(a.cover)}" alt="">` : `<div class="side-cover-tile" style="background:#2A2A2A;color:#B3B3B3">${I.music}</div>`}
        <div class="side-item-text"><div class="side-item-title">${esc(a.title)}</div>
        <div class="side-item-sub">Album &middot; ${esc(a.artist || '')}</div></div></div>`;
    });
  }
  if (f === 'all' && !state.libSearch && state.user.recents?.length) {
    html += `<div class="side-sec">Baru saja diputar</div>`;
    state.user.recents.slice(0, 8).forEach(t => {
      const n = normTrack(t);
      html += `<div class="side-item" data-lib="recent" data-id="${esc(n.id)}" data-artist="${esc(n.artist)}">
        ${n.cover ? `<img class="side-cover" src="${esc(n.cover)}" alt="">` : `<div class="side-cover-tile" style="background:#2A2A2A;color:#B3B3B3">${I.music}</div>`}
        <div class="side-item-text"><div class="side-item-title ${cur&&cur.id===n.id?'now-playing':''}">${esc(n.title)}</div>
        <div class="side-item-sub">${cur&&cur.id===n.id?eqHTML(!audio.paused):esc(n.artist)}</div></div></div>`;
    });
  }
  if (!html.trim()) html = `<p class="side-empty">${state.libSearch ? 'Tidak ada hasil untuk pencarian koleksi ini.' : 'Belum ada apa pun di sini.<br>Sukai lagu, ikuti artis, atau buat playlist untuk mulai.'}</p>`;
  list.innerHTML = html;
  list.classList.toggle('grid', state.libGrid);
  list.scrollTop = scrollPos;
  list.querySelectorAll('[data-lib]').forEach(el => el.addEventListener('click', () => {
    document.body.classList.remove('lib-open');
    const k = el.dataset.lib;
    if (k === 'liked') showLiked();
    else if (k === 'playlist') showPlaylist(el.dataset.id);
    else if (k === 'artist') showDetail('artist', el.dataset.id);
    else if (k === 'album') showDetail('album', el.dataset.id);
    else if (k === 'recent') { const tr = trackMap.get(el.dataset.id); if (tr) Player.playQueue([tr], 0, 'recent'); }
  }));
}
let libSearchTimer = null;
$('#libSearchBtn').addEventListener('click', () => {
  const inp = $('#libSearchInput');
  inp.hidden = !inp.hidden;
  if (!inp.hidden) inp.focus();
  else { inp.value = ''; state.libSearch = ''; renderLibrary(); }
});
$('#libSearchInput').addEventListener('input', e => {
  clearTimeout(libSearchTimer);
  libSearchTimer = setTimeout(() => { state.libSearch = e.target.value.trim(); renderLibrary(); }, 160);
});
const LIB_SORTS = [
  { key: 'recent', label: 'Terbaru' },
  { key: 'oldest', label: 'Paling lama' },
  { key: 'az', label: 'Abjad A–Z' },
  { key: 'tracks', label: 'Jumlah lagu' },
];
$('#libSortBtn').addEventListener('click', e => {
  openPopup(e.currentTarget, [
    { head: 'Urutkan menurut' },
    ...LIB_SORTS.map(o => ({ label: (state.libSort === o.key ? '● ' : '') + o.label, onclick: () => {
      state.libSort = o.key;
      $('#libSortLabel').textContent = o.label;
      renderLibrary();
    }})),
  ]);
});
$('#libGridBtn').addEventListener('click', () => {
  state.libGrid = !state.libGrid;
  renderLibrary();
  toast(state.libGrid ? 'Tampilan grid' : 'Tampilan daftar');
});
/* update status sidebar tanpa rebuild DOM (anti-flicker saat play/pause/ganti lagu) */
function renderLibraryActive() {
  const cur = Player.current();
  $$('#sideList [data-lib="recent"]').forEach(el => {
    const on = !!(cur && el.dataset.id === cur.id);
    const title = el.querySelector('.side-item-title');
    const sub = el.querySelector('.side-item-sub');
    if (title) title.classList.toggle('now-playing', on);
    if (sub) sub.innerHTML = on ? eqHTML(!audio.paused) : esc(el.dataset.artist || '');
  });
}
$('#sideChips').addEventListener('click', e => {
  const chip = e.target.closest('.chip'); if (!chip) return;
  state.sideFilter = chip.dataset.filter;
  $$('#sideChips .chip').forEach(c => c.classList.toggle('active', c === chip));
  renderLibrary();
});
/* Koleksi: ponsel = drawer (lib-open); desktop/tablet = ciutkan sidebar jadi ikon (side-mini).
   Rail kiri dengan sistem geser-tahan tetap menjadi navigasi utama di semua ukuran >860px. */
$('#collapseBtn').addEventListener('click', () => {
  if (window.matchMedia('(max-width: 860px)').matches) document.body.classList.toggle('lib-open');
  else $('#middle').classList.toggle('side-mini');
});
$('#libOpenBtn')?.addEventListener('click', () => document.body.classList.toggle('lib-open'));
$('#createPlaylistBtn').addEventListener('click', () => createPlaylistModal());

/* ================= pola tampilan utama ================= */
const main = $('#mainScroll');
function setMain(html) {
  main.innerHTML = html; $('#main').scrollTop = 0;
  main.classList.remove('view-anim'); void main.offsetWidth; main.classList.add('view-anim');
}
function skeletonSections() {
  return `<div class="view-pad"><div class="skel" style="height:38px;width:280px;border-radius:8px;margin-bottom:22px"></div>
  <div class="quick-grid" style="padding:0">${'<div class="skel" style="height:64px;border-radius:6px"></div>'.repeat(8)}</div></div>
  <div class="section">${'<div class="skel" style="height:26px;width:220px;border-radius:6px;margin-bottom:16px"></div><div class="card-row">' + '<div class="skel-card"><div class="skel" style="width:156px;height:156px;border-radius:6px;margin-bottom:12px"></div><div class="skel" style="height:14px;width:110px;margin-bottom:8px"></div><div class="skel" style="height:12px;width:140px"></div></div>'.repeat(6) + '</div></div>'}</div>`;
}
function errorView(title, msg) {
  return `<div class="view-pad" style="text-align:center;padding-top:70px">
    <div style="display:grid;place-items:center;margin-bottom:16px;color:#B3B3B3"><svg width="52" height="52" viewBox="0 0 24 24" fill="currentColor"><use href="/icons.svg#i-music"/></svg></div>
    <h2 style="font-size:24px;font-weight:800;margin-bottom:10px">${esc(title)}</h2>
    <p style="color:#B3B3B3;max-width:460px;margin:0 auto 22px;line-height:1.6">${esc(msg)}</p>
    <button class="btn-pill primary" id="retryBtn">Coba lagi</button></div>`;
}
function bindRetry(fn) { const b = $('#retryBtn'); if (b) b.onclick = fn; }

function cardHTML(item, opts={}) {
  const uid = ++cardSeq; cardItems.set(uid, item);
  const isRound = item.type === 'artist';
  const sub = opts.sub || item.subtitle || (item.type === 'artist' ? 'Artis' : item.artist || item.owner || item.publisher || '');
  const label = item.type ? (item.type === 'track' ? 'Lagu' : item.type === 'artist' ? 'Artis' : item.type === 'album' ? 'Album' : item.type === 'playlist' ? 'Playlist' : item.type === 'show' ? 'Podcast' : '') : '';
  return `<div class="card" data-card-uid="${uid}" style="animation-delay:${Math.min((item._idx || 0) * 45, 360)}ms">
    <div class="card-cover-wrap">
      ${item.cover ? `<img class="card-cover ${isRound?'round':''}" src="${esc(item.cover)}" alt="" loading="lazy">` : `<div class="card-cover ${isRound?'round':''}" style="display:grid;place-items:center;color:#B3B3B3">${I.music}</div>`}
      <button class="card-play" data-card-play title="Putar">${I.play}</button>
    </div>
    <div class="card-title">${esc(item.title)}</div>
    <div class="card-sub">${label && sub ? `${label} • ${esc(sub)}` : esc(label || sub)}</div>
  </div>`;
}
function sectionHTML(title, items) {
  if (!items?.length) return '';
  return `<section class="section">
    <div class="section-head"><h2 class="section-title">${esc(title)}</h2><button class="section-more" data-show-all="${items[0]._pool}">Lihat semua</button></div>
    <div class="card-row">${items.map(it => cardHTML(it)).join('')}</div>
    <button class="row-arrow left" data-row-scroll="-1" title="Geser kiri"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="row-arrow right" data-row-scroll="1" title="Geser kanan"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>
  </section>`;
}

/* baris lagu (dipakai detail + liked + playlist lokal) */
function trackRowHTML(t, i, opts={}) {
  const tr = normTrack(t); if (!tr) return '';
  const cur = Player.current();
  const isCur = cur && cur.id === tr.id;
  const noAlbum = opts.noAlbum;
  return `<div class="track-row ${isCur?'playing':''}" data-track-id="${esc(tr.id)}" data-row-idx="${i}" style="animation-delay:${Math.min(i * 28, 420)}ms">
    <div class="track-num"><span class="num">${i+1}</span><span class="hover-play">${isCur ? eqHTML(!audio.paused) : I.play}</span></div>
    <div class="tr-main">
      ${tr.cover ? `<img class="tr-cover" src="${esc(tr.cover)}" alt="">` : `<div class="tr-cover" style="display:grid;place-items:center;color:#B3B3B3;background:#2A2A2A">${I.music}</div>`}
      <div class="tr-titles">
        <div class="tr-title">${esc(tr.title)}</div>
        <div class="tr-artist" data-artist-name="${esc(tr.artist.split(',')[0].trim())}">${esc(tr.artist)}</div>
      </div>
    </div>
    <div class="tr-album" ${tr.albumId ? `data-album-id="${esc(tr.albumId)}"` : ''}>${noAlbum ? '' : esc(tr.album || '')}</div>
    <div class="tr-date">${esc(opts.dateFor ? opts.dateFor(tr) : '')}</div>
    <div class="tr-actions ${isLiked(tr.id)?'liked-wrap':''}">
      <button class="icon-btn like-btn ${isLiked(tr.id)?'liked':''}" data-like-id="${esc(tr.id)}" title="Sukai">${heartHTML(isLiked(tr.id))}</button>
      ${opts.remove ? `<button class="icon-btn" data-remove-track="${esc(tr.id)}" title="Hapus dari playlist">${I.x}</button>`
                      : `<button class="icon-btn" data-menu-track="${esc(tr.id)}" title="Opsi lagu">${I.dots}</button>`}
    </div>
    <div class="tr-dur">${fmtMs(tr.duration_ms)}</div>
  </div>`;
}
/* toolbar cari + urutkan tabel lagu (ala "Cari di playlist" Spotify) */
function tableToolsHTML() {
  return `<div class="list-toolbar">
    <label class="tt-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="#B3B3B3"><use href="/icons.svg#i-search"/></svg>
      <input id="ttSearch" type="text" placeholder="Cari di daftar ini"></label>
    <select class="tt-select" id="ttSort" title="Urutkan">
      <option value="default">Urutan asli</option>
      <option value="title">Judul A–Z</option>
      <option value="album">Album A–Z</option>
      <option value="duration-asc">Durasi: terpendek</option>
      <option value="duration-desc">Durasi: terpanjang</option>
      <option value="added">Baru ditambahkan</option>
    </select>
  </div>`;
}
function applyTableView(tracks, q, sort) {
  let list = (tracks || []).slice();
  if (q) { const n = q.toLowerCase(); list = list.filter(t => `${t.title || ''} ${t.artist || ''} ${t.album || ''}`.toLowerCase().includes(n)); }
  const byText = (a, b, k) => String(a[k] || '').localeCompare(String(b[k] || ''));
  if (sort === 'title') list.sort((a, b) => byText(a, b, 'title'));
  else if (sort === 'album') list.sort((a, b) => byText(a, b, 'album'));
  else if (sort === 'duration-asc') list.sort((a, b) => (a.duration_ms || 0) - (b.duration_ms || 0));
  else if (sort === 'duration-desc') list.sort((a, b) => (b.duration_ms || 0) - (a.duration_ms || 0));
  else if (sort === 'added') list.sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
  return list;
}
function setupTableTools(tracks, ctxId, opts = {}, onRender = null) {
  const render = () => {
    const wrap = $('#ttWrap'); if (!wrap) return;
    const q = ($('#ttSearch')?.value || '').trim();
    const sort = $('#ttSort')?.value || 'default';
    const disp = applyTableView(tracks, q, sort);
    wrap.innerHTML = disp.length
      ? trackTableHTML(disp, opts)
      : `<p style="color:#B3B3B3;padding:22px 24px">${q ? `Tidak ada hasil untuk "${esc(q)}" di daftar ini.` : 'Belum ada lagu.'}</p>`;
    bindTrackRows(disp, ctxId, opts);
    if (onRender) onRender(disp);
    Player.updateChrome();
  };
  $('#ttSearch')?.addEventListener('input', () => render());
  $('#ttSort')?.addEventListener('change', () => render());
  render();
  return render;
}
async function playShuffled(tracks, ctxId) {
  const list = (tracks || []).map(normTrack).filter(Boolean);
  if (!list.length) { toast('Tidak ada lagu untuk diputar.'); return; }
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  Player.shuffle = true;
  const sb = $('#shuffleBtn'); if (sb) sb.classList.add('active');
  await Player.playQueue(copy, 0, ctxId);
}
function copyLink(url, msg) {
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast(msg || 'Tautan disalin', true)).catch(() => toast(url));
  else toast(url);
}
function shareMenuItems(type, id) {
  return [
    { label: 'Salin tautan', icon: I.plus, onclick: () => copyLink(`https://open.spotify.com/${type}/${id}`, 'Tautan disalin') },
  ];
}
function trackTableHTML(tracks, opts={}) {
  return `<div class="track-table">
    <div class="track-head">
      <div style="text-align:center">#</div><div>Judul</div>
      <div class="th-album">Album</div><div class="th-date">${opts.dateLabel || ''}</div>
      <div></div><div style="text-align:right">◷</div>
    </div>
    ${tracks.map((t,i)=>trackRowHTML(t,i,opts)).join('') || '<p style="color:#B3B3B3;padding:18px 16px">Belum ada lagu.</p>'}
  </div>`;
}
function bindTrackRows(tracks, contextId, opts={}) {
  const list = (tracks||[]).map(normTrack).filter(Boolean);
  $$('#mainScroll .track-row').forEach(row => {
    const idx = +row.dataset.rowIdx;
    row.addEventListener('click', e => {
      if (e.target.closest('[data-like-id],[data-menu-track],[data-remove-track],[data-album-id],[data-artist-name]')) return;
      const tr = list[idx]; if (!tr) return;
      if (Player.current()?.id === tr.id) { Player.toggle(); return; }
      Player.playQueue(list, idx, contextId);
    });
    const menuBtn = row.querySelector('[data-menu-track]');
    if (menuBtn) menuBtn.addEventListener('click', e => { e.stopPropagation(); openPopup(menuBtn, trackMenuItems(list[idx], list, idx, contextId)); });
    row.addEventListener('contextmenu', e => { e.preventDefault(); openPopupAt(e.clientX, e.clientY, trackMenuItems(list[idx], list, idx, contextId)); });
    const alb = row.querySelector('[data-album-id]');
    if (alb) alb.addEventListener('click', e => { e.stopPropagation(); showDetail('album', alb.dataset.albumId); });
    const art = row.querySelector('[data-artist-name]');
    if (art && opts.artistClick !== false) art.addEventListener('click', async e => {
      e.stopPropagation();
      const name = art.dataset.artistName; if (!name) return;
      try { const s = await api('GET', `/api/search?q=${encodeURIComponent(name)}`); const a = (s.artists||[])[0]; if (a) showDetail('artist', a.id); } catch {}
    });
  });
  syncLikeButtons();
}

/* klik kartu (delegasi global) */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-card-uid]');
  if (!el) return;
  const item = cardItems.get(+el.dataset.cardUid);
  if (!item) return;
  const isPlayBtn = e.target.closest('[data-card-play]');
  if (item.type === 'track') {
    const pool = (pools.get(item._pool) || []).filter(x => x.type === 'track' || !x.type).map(normTrack).filter(Boolean);
    const list = pool.length ? pool : [normTrack(item)];
    const idx = Math.max(0, list.findIndex(x => x.id === item.id));
    Player.playQueue(list, idx, 'card:' + (item._pool || item.id));
    return;
  }
  if (isPlayBtn && (item.type === 'playlist' || item.type === 'album')) { playCollection(item.type, item.id); return; }
  openItem(item);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-show-all]');
  if (!b) return;
  const items = pools.get(b.dataset.showAll) || [];
  const title = b.closest('.section')?.querySelector('.section-title')?.textContent || '';
  showSectionGrid(title, items);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-row-scroll]');
  if (!b) return;
  const row = b.closest('.section')?.querySelector('.card-row');
  if (row) row.scrollBy({ left: (+b.dataset.rowScroll) * row.clientWidth * 0.85, behavior: 'smooth' });
});
document.addEventListener('contextmenu', e => {
  if (e.target.closest('.track-row,.song-row,#popupMenu')) return;
  const el = e.target.closest('[data-card-uid]');
  if (!el) return;
  const item = cardItems.get(+el.dataset.cardUid);
  if (!item) return;
  e.preventDefault();
  let items;
  if (item.type === 'track') {
    const pool = (pools.get(item._pool) || []).filter(x => x.type === 'track' || !x.type).map(normTrack).filter(Boolean);
    const tr = normTrack(item);
    items = trackMenuItems(tr, pool.length ? pool : [tr], Math.max(0, pool.findIndex(x => x.id === tr.id)), 'card:' + (item._pool || item.id));
  } else {
    items = [
      { label: 'Putar', icon: I.play, onclick: () => { if (item.type === 'playlist' || item.type === 'album') playCollection(item.type, item.id); else openItem(item); } },
      { label: 'Buka', icon: I.music, onclick: () => openItem(item) },
    ];
  }
  openPopupAt(e.clientX, e.clientY, items);
});
async function playCollection(type, id) {
  toast('Memuat lagu…');
  try {
    const d = await api('GET', `/api/detail?type=${type}&id=${id}`);
    const tracks = d.tracks || d.episodes || [];
    if (tracks.length) Player.playQueue(tracks, 0, `${type}:${id}`);
    else toast('Belum ada lagu yang bisa diputar dari koleksi ini.');
  } catch (e) { toast(e.message); }
}
async function openItem(item) {
  if (!item?.id) return;
  if (['album','playlist','artist','show','episode','track'].includes(item.type)) showDetail(item.type, item.id);
  else if (item.type === 'page') { toast('Kategori ini hanya tersedia di Jelajahi.'); showBrowse(); }
  else toast('Tidak dapat membuka item ini.');
}

/* ================= BERANDA ================= */
function greetingText() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 19) return 'Selamat sore';
  return 'Selamat malam';
}
async function showHome() {
  setView({ name: 'home' });
  setMain(skeletonSections());
  let sections = [];
  try {
    const d = await api('GET', '/api/home');
    sections = d.sections || [];
  } catch {
    try {
      const [f, n] = await Promise.all([
        api('GET', '/api/featured').catch(() => ({ playlists: [] })),
        api('GET', '/api/new-releases').catch(() => ({ albums: [] })),
      ]);
      if (n.albums?.length) sections.push({ title: 'Rilisan baru', items: n.albums.map(a => ({...a, type:'album', title:a.title})) });
      if (f.playlists?.length) sections.push({ title: 'Playlist unggulan', items: f.playlists.map(p => ({...p, type:'playlist', title:p.title})) });
    } catch {}
  }
  if (state.view.name !== 'home') return; /* pengguna sudah berpindah halaman saat data dimuat */
  if (!sections.length) {
    setMain(errorView('Tidak dapat memuat beranda', 'Koneksi ke server musik terputus atau sedang sibuk. Periksa koneksi internet lalu coba lagi.'));
    bindRetry(() => showHome());
    return;
  }
  const recents = (state.user?.recents || []).map(t => normTrack(t)).filter(Boolean);
  const sectionItems = sections.flatMap(s => s.items).filter(i => i.cover && i.title);
  const quickItems = [...recents, ...sectionItems].filter((it, i, arr) => arr.findIndex(x => x.id === it.id) === i).slice(0, 8);
  const quickHTML = quickItems.length ? `<div class="quick-grid">${quickItems.map((t, i) => `
    <div class="quick-tile" data-quick="${i}" style="animation-delay:${i * 45}ms">
      ${t.cover ? `<img src="${esc(t.cover)}" alt="">` : `<div style="width:64px;height:64px;display:grid;place-items:center;background:#2A2A2A;color:#B3B3B3;flex-shrink:0">${I.music}</div>`}
      <span class="qt-title">${esc(t.title)}</span>
      <button class="quick-play" title="Putar">${I.play}</button>
    </div>`).join('')}</div>` : '';
  setMain(`<div id="homeTop"><h1 class="greeting">${greetingText()}</h1>
    <div class="home-chips" id="homeChips">
      <button class="chip active" data-hchip="all">Semua</button>
      <button class="chip" data-hchip="music">Musik</button>
      <button class="chip" data-hchip="podcast">Podcast</button>
    </div>${quickHTML}</div>
    <div id="homeSections">${recents.length ? sectionHTML('Baru saja diputar', registerPool(recents.map(t => ({ ...t, type: 'track' })))) : ''}${sections.map(s => sectionHTML(s.title, registerPool(s.items))).join('')}</div>
    <div style="padding:24px"><p style="color:#B3B3B3;font-size:13px">Musically 1.1.7-CxW6 &middot; CxW Production</p></div>`);
  lastHomeSections = sections;
  $$('#homeChips .chip').forEach(ch => ch.addEventListener('click', () => {
    $$('#homeChips .chip').forEach(c => c.classList.toggle('active', c === ch));
    const f = ch.dataset.hchip;
    const isPod = s => { const its = s.items || []; const pod = its.filter(i => i.type === 'show' || i.type === 'episode').length; return pod > 0 && pod >= its.length / 2; };
    const filtered = lastHomeSections.filter(s => f === 'all' ? true : f === 'podcast' ? isPod(s) : !isPod(s));
    const box = $('#homeSections');
    if (box) box.innerHTML = filtered.length
      ? filtered.map(s => sectionHTML(s.title, registerPool(s.items))).join('')
      : '<p style="color:#B3B3B3;padding:8px 24px">Tidak ada konten podcast di beranda saat ini.</p>';
  }));
  if (quickItems[0]?.cover) coverColor(quickItems[0].cover, quickItems[0].title).then(c => {
    const el = $('#homeTop'); if (!el) return;
    const rgba = c.replace('rgb(', 'rgba(').replace(')', ',0.45)');
    el.style.background = `linear-gradient(180deg, ${rgba} 0%, #12121c 100%)`;
  });
  const quickTracks = quickItems.filter(t => !t.type || t.type === 'track').map(normTrack).filter(Boolean);
  $$('#mainScroll [data-quick]').forEach(el => el.addEventListener('click', e => {
    const item = quickItems[+el.dataset.quick]; if (!item) return;
    const isBtn = !!e.target.closest('.quick-play');
    if (!item.type || item.type === 'track') {
      const tr = normTrack(item); if (!tr) return;
      if (Player.current()?.id === tr.id) Player.toggle();
      else Player.playQueue(quickTracks.length ? quickTracks : [tr], Math.max(0, quickTracks.findIndex(x => x.id === tr.id)), 'home:quick');
      return;
    }
    if (isBtn && (item.type === 'playlist' || item.type === 'album')) { playCollection(item.type, item.id); return; }
    openItem(item);
  }));
  Player.updateChrome();
}

/* ================= PENCARIAN ================= */
let searchTimer = null, searchSeq = 0;
$('#searchForm').addEventListener('submit', e => { e.preventDefault(); const q = $('#searchInput').value.trim(); if (q) showSearch(q); });
$('#searchInput').addEventListener('input', e => {
  const q = e.target.value.trim();
  $('#searchClear').hidden = !q;
  clearTimeout(searchTimer);
  if (!q) { showHome(); return; }
  searchTimer = setTimeout(() => showSearch(q), 450);
});
$('#searchClear').addEventListener('click', () => { $('#searchInput').value = ''; $('#searchClear').hidden = true; showHome(); $('#searchInput').focus(); });
$('#homeBtn').addEventListener('click', () => { $('#searchInput').value = ''; $('#searchClear').hidden = true; showHome(); });
$('#logoBtn').addEventListener('click', () => { $('#searchInput').value = ''; $('#searchClear').hidden = true; showHome(); });
$('#browseBtn').addEventListener('click', () => showBrowse());

let lastSearchData = null, lastSearchQ = '', lastSearchFilter = 'all';
async function showSearch(q, filter = 'all') {
  const seq = ++searchSeq;
  setView({ name: 'search', q });
  lastSearchFilter = filter;
  /* render ulang dari cache lokal saat chip diganti agar instan */
  if (lastSearchData && lastSearchQ === q && filter !== '__fetch') {
    renderSearchResults(lastSearchData, q, filter);
    return;
  }
  setMain(`<div class="spinner"></div>`);
  let d;
  try { d = await api('GET', `/api/search?q=${encodeURIComponent(q)}`); }
  catch (e) {
    if (seq !== searchSeq) return;
    setMain(errorView('Pencarian gagal', e.message)); bindRetry(() => showSearch(q, '__fetch')); return;
  }
  if (seq !== searchSeq) return;
  lastSearchData = d; lastSearchQ = q;
  renderSearchResults(d, q, filter === '__fetch' ? 'all' : filter);
}
function renderSearchResults(d, q, filter) {
  lastSearchFilter = filter;
  const tracks = (d.tracks || []).map(normTrack).filter(Boolean);
  const artists = (d.artists || []).map(a => ({ ...a, type: 'artist', title: a.name, cover: a.image }));
  const albums = (d.albums || []).map(a => ({ ...a, type: 'album' }));
  const playlists = (d.playlists || []).map(p2 => ({ ...p2, type: 'playlist' }));
  const podcasts = (d.podcasts || []).map(p2 => ({ ...p2, type: 'show', cover: p2.cover }));
  const episodes = (d.episodes || []).map(e => ({ ...e, type: 'episode', cover: null }));
  if (!tracks.length && !artists.length && !albums.length && !playlists.length && !podcasts.length && !episodes.length) {
    setMain(`<div class="view-pad" style="padding-top:60px;text-align:center">
      <h2 style="font-size:26px;font-weight:800;margin-bottom:12px">Tidak ada hasil untuk "${esc(q)}"</h2>
      <p style="color:#B3B3B3">Periksa ejaan, atau coba kata kunci lain seperti nama artis atau judul lagu.</p></div>`);
    return;
  }
  const chips = [
    ['all', 'Semua'], ['songs', 'Lagu'], ['artists', 'Artis'], ['albums', 'Album'],
    ['playlists', 'Playlist'], ['podcasts', 'Podcast'], ['episodes', 'Episode'],
  ].filter(([k]) => {
    if (k === 'all' || k === 'songs') return tracks.length > 0;
    return (k === 'artists' ? artists : k === 'albums' ? albums : k === 'playlists' ? playlists : k === 'podcasts' ? podcasts : episodes).length > 0;
  });
  const chipsHTML = `<div class="search-filter-chips">${chips.map(([k, label]) =>
    `<button class="chip ${filter === k ? 'active' : ''}" data-schip="${k}">${label}</button>`).join('')}</div>`;
  let bodyHTML = '';
  if (filter === 'songs') {
    bodyHTML = `<div class="section" style="margin-top:0"><div class="section-head"><h2 class="section-title">Lagu</h2></div></div>
      ${trackTableHTML(tracks)}`;
  } else if (filter === 'artists') {
    bodyHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,180px);gap:16px;padding:0 24px">${registerPool(artists).map(it => cardHTML(it)).join('')}</div>`;
  } else if (filter === 'albums') {
    bodyHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,180px);gap:16px;padding:0 24px">${registerPool(albums).map(it => cardHTML(it)).join('')}</div>`;
  } else if (filter === 'playlists') {
    bodyHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,180px);gap:16px;padding:0 24px">${registerPool(playlists).map(it => cardHTML(it)).join('')}</div>`;
  } else if (filter === 'podcasts') {
    bodyHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,180px);gap:16px;padding:0 24px">${registerPool(podcasts).map(it => cardHTML(it)).join('')}</div>`;
  } else if (filter === 'episodes') {
    bodyHTML = `<div class="section" style="margin-top:0"><div class="section-head"><h2 class="section-title">Episode</h2></div></div>
      ${episodes.map(e => `<div class="song-row" data-episode-id="${esc(e.id)}">
        <div style="width:40px;height:40px;border-radius:4px;background:#2A2A2A;display:grid;place-items:center;color:#B3B3B3">${I.music}</div>
        <div class="sr-titles"><div class="tr-title">${esc(e.title)}</div><div class="tr-artist">Episode</div></div>
        <span class="tr-dur">${fmtMs(e.duration_ms)}</span></div>`).join('')}`;
  } else {
    const qNorm = q.toLowerCase();
    const topArtist = (d.artists || []).find(a => (a.name || '').toLowerCase() === qNorm);
    let topHTML = '';
    if (topArtist) {
      topHTML = `<div class="top-result" data-top-artist="${esc(topArtist.id)}">
        <span class="badge">Artis</span>
        ${topArtist.image ? `<img class="round" src="${esc(topArtist.image)}" alt="">` : `<div style="width:92px;height:92px;border-radius:50%;background:#2A2A2A;display:grid;place-items:center;margin:16px 0 18px;color:#B3B3B3">${I.music}</div>`}
        <div class="tr-title-big">${esc(topArtist.name)}</div>
        <div style="color:#B3B3B3;font-size:14px">Artis${topArtist.verified ? ' · ✓ Terverifikasi' : ''}</div></div>`;
    } else if (tracks[0]) {
      const t = tracks[0];
      topHTML = `<div class="top-result" data-top-track="0">
        <span class="badge">Lagu</span>
        ${t.cover ? `<img src="${esc(t.cover)}" alt="">` : ''}
        <div class="tr-title-big">${esc(t.title)}</div>
        <div style="color:#B3B3B3;font-size:14px">${esc(t.artist)}</div>
        <button class="card-play" style="opacity:1;transform:none;position:absolute;right:18px;bottom:18px">${I.play}</button></div>`;
    }
    const songsHTML = tracks.slice(0, 5).map((t, i) => `
      <div class="song-row ${Player.current()?.id === t.id ? 'playing' : ''}" data-song="${i}" data-track-id="${esc(t.id)}">
        ${t.cover ? `<img src="${esc(t.cover)}" alt="">` : `<div style="width:40px;height:40px;border-radius:4px;background:#2A2A2A;display:grid;place-items:center;color:#B3B3B3">${I.music}</div>`}
        <div class="sr-titles"><div class="tr-title">${esc(t.title)}</div><div class="tr-artist">${esc(t.artist)}</div></div>
        <button class="icon-btn like-btn ${isLiked(t.id) ? 'liked' : ''}" data-like-id="${esc(t.id)}">${heartHTML(isLiked(t.id))}</button>
        <span class="tr-dur">${fmtMs(t.duration_ms)}</span>
      </div>`).join('');
    bodyHTML = `
      <div class="search-top-grid">
        <div>${topHTML}</div>
        <div><h3 style="font-size:20px;font-weight:800;margin-bottom:12px">Lagu</h3>${songsHTML}</div>
      </div>
      ${artists.length ? sectionHTML('Artis', registerPool(artists)) : ''}
      ${albums.length ? sectionHTML('Album', registerPool(albums)) : ''}
      ${playlists.length ? sectionHTML('Playlist', registerPool(playlists)) : ''}
      ${podcasts.length ? sectionHTML('Podcast', registerPool(podcasts)) : ''}`;
  }
  setMain(`<div class="section" style="padding-top:24px;margin-top:0"><div class="section-head"><h2 class="section-title">Hasil untuk "${esc(q)}"</h2></div></div>${chipsHTML}${bodyHTML}`);
  $$('#mainScroll [data-schip]').forEach(ch => ch.addEventListener('click', () => renderSearchResults(d, q, ch.dataset.schip)));
  const topTrackEl = $('#mainScroll [data-top-track]');
  if (topTrackEl) topTrackEl.addEventListener('click', () => Player.playQueue(tracks, 0, 'search:' + q));
  const topArtEl = $('#mainScroll [data-top-artist]');
  if (topArtEl) topArtEl.addEventListener('click', () => showDetail('artist', topArtEl.dataset.topArtist));
  $$('#mainScroll [data-song]').forEach(el => {
    el.addEventListener('click', e => {
      if (e.target.closest('[data-like-id]')) return;
      const i = +el.dataset.song;
      if (Player.current()?.id === tracks[i].id) Player.toggle(); else Player.playQueue(tracks, i, 'search:' + q);
    });
    el.addEventListener('contextmenu', e => { e.preventDefault(); const i = +el.dataset.song; openPopupAt(e.clientX, e.clientY, trackMenuItems(tracks[i], tracks, i, 'search:' + q)); });
  });
  $$('#mainScroll [data-episode-id]').forEach(el => el.addEventListener('click', () => showDetail('episode', el.dataset.episodeId)));
  if (filter === 'songs') bindTrackRows(tracks, 'search:' + q);
  syncLikeButtons(); Player.updateChrome();
}

/* ================= JELAJAHI ================= */
const TILE_COLORS = ['#3d3d3f','#2c2c2e','#4a4a4c','#333335','#555557','#262628','#404042','#1f1f21','#48484a','#2e2e30','#3a3a3c','#232325'];
async function showBrowse() {
  setView({ name: 'browse' });
  setMain(`<div class="view-pad"><h1 style="font-size:26px;font-weight:800;margin-bottom:20px">Jelajahi semua</h1></div><div class="spinner"></div>`);
  let cats = [];
  try {
    const d = await api('GET', '/api/browse');
    cats = (d.sections?.[0]?.items || []).map(c => ({ id: c.id, name: c.title, cover: c.cover }));
    if (!cats.length) throw 0;
  } catch {
    try { const d = await api('GET', '/api/categories'); cats = (d.categories || []).map(c => ({ id: c.id, name: c.name, cover: c.icon })); } catch {}
  }
  if (state.view.name !== 'browse') return;
  if (!cats.length) { setMain(errorView('Jelajahi tidak tersedia', 'Gagal memuat kategori. Silakan coba lagi.')); bindRetry(() => showBrowse()); return; }
  setMain(`<div class="view-pad" style="padding-bottom:8px"><h1 style="font-size:26px;font-weight:800">Jelajahi semua</h1></div>
    <div class="browse-grid">${cats.map((c, i) => `
      <div class="browse-tile" data-cat="${i}" style="background:${TILE_COLORS[i % TILE_COLORS.length]}">
        <h3>${esc(c.name)}</h3>${c.cover ? `<img src="${esc(c.cover)}" alt="">` : ''}</div>`).join('')}</div>`);
  $$('#mainScroll [data-cat]').forEach(el => el.addEventListener('click', () => showCategory(cats[+el.dataset.cat])));
}
async function showCategory(cat) {
  setView({ name: 'category', q: cat.name });
  setMain(`<div class="view-pad"><h1 style="font-size:26px;font-weight:800;margin-bottom:6px">${esc(cat.name)}</h1></div><div class="spinner"></div>`);
  let pls = [];
  try { const d = await api('GET', `/api/category?q=${encodeURIComponent(cat.name)}`); pls = d.playlists || []; } catch {}
  if (!pls.length) { try { const d2 = await api('GET', `/api/search?q=${encodeURIComponent(cat.name)}`); pls = d2.playlists || []; } catch {} }
  if (!pls.length) { setMain(`<div class="view-pad" style="padding-top:50px;text-align:center"><h2 style="font-size:22px;font-weight:800">Tidak ada playlist untuk kategori ini</h2></div>`); return; }
  const items = registerPool(pls.map(p2 => ({ ...p2, type: 'playlist' })));
  setMain(`<div class="view-pad" style="padding-bottom:4px"><h1 style="font-size:26px;font-weight:800">${esc(cat.name)}</h1>
    <p style="color:#B3B3B3;margin-top:8px;font-size:14px">${pls.length} playlist</p></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,180px);gap:16px;padding:16px 24px">${items.map(it => cardHTML(it)).join('')}</div>`);
}

/* mini-header sticky ala Spotify: muncul saat hero ter-scroll ke atas */
function miniHeadHTML(label, title, cover) {
  return `<div class="detail-mini-wrap"><div class="detail-mini" id="detailMini">
    ${cover ? `<img src="${esc(cover)}" alt="">` : `<div style="width:42px;height:42px;border-radius:4px;background:#2A2A2A;display:grid;place-items:center;color:#B3B3B3;flex-shrink:0">${I.music}</div>`}
    <div style="min-width:0"><div class="mini-title">${esc(title)}</div><div class="mini-sub">${esc(label)}</div></div>
    <button class="big-play mini-play" id="miniPlay" title="Putar">${I.playLg}</button>
  </div></div>`;
}
function bindMiniHead(onPlay) {
  const mini = $('#detailMini');
  const btn = $('#miniPlay');
  if (btn) btn.addEventListener('click', onPlay);
  if (!mini) return;
  const hero = document.querySelector('.detail-hero, .artist-banner');
  const act = document.querySelector('.hero-actions');
  mini.dataset.threshold = (hero ? hero.offsetHeight : 300) + (act ? act.offsetHeight : 80) - 90;
}

/* ================= DETAIL ================= */
async function showDetail(type, id) {
  setView({ name: 'detail', type, id });
  setMain(`<div class="spinner"></div>`);
  let d;
  try { d = await api('GET', `/api/detail?type=${type}&id=${id}`); }
  catch (e) { if (state.view.name === 'detail' && state.view.id === id) { setMain(errorView('Tidak dapat membuka halaman ini', e.message)); bindRetry(() => showDetail(type, id)); } return; }
  if (state.view.name !== 'detail' || state.view.id !== id) return;
  if (type === 'track') { Player.playQueue([d], 0, 'track:' + id); showHome(); return; }
  const title = d.title || d.name || '—';
  const color = await coverColor(d.cover || d.image, title);
  if (type === 'artist') return renderArtist(d, color);
  if (type === 'show') return renderShow(d, color);
  if (type === 'episode') {
    const ep = normTrack({ ...d, type: 'episode', cover: d.cover, directUrl: d.preview });
    setMain(`<div class="detail-hero" style="background:linear-gradient(180deg,${color} 0%,#121212 100%)">
      ${d.cover ? `<img class="detail-hero-cover" src="${esc(d.cover)}" alt="">` : ''}
      <div class="detail-hero-meta"><div class="hero-type">Episode</div><h1 class="hero-title">${esc(d.title)}</h1>
      <div class="hero-desc">${esc(d.description || '')}</div>
      <div class="hero-meta">${esc(d.show || '')} · ${fmtMs(d.duration_ms)}</div></div></div>
      <div class="hero-actions"><button class="big-play" id="epPlay">${I.playLg}</button></div>`);
    $('#epPlay').addEventListener('click', () => Player.playQueue([ep], 0, 'episode:' + id));
    return;
  }
  const tracks = (d.tracks || []).map(normTrack).filter(Boolean);
  const ctxId = `${type}:${id}`;
  const metaBits = [];
  if (d.owner) metaBits.push(`<b>${esc(d.owner)}</b>`);
  if (d.publisher) metaBits.push(`<b>${esc(d.publisher)}</b>`);
  if (d.artist) metaBits.push(`<b>${esc(d.artist)}</b>`);
  if (d.year) metaBits.push(esc(String(d.year)));
  if (d.releaseDate) metaBits.push(esc(String(d.releaseDate).slice(0,4)));
  if (d.followers) metaBits.push(`${fmtCount(d.followers)} pengikut`);
  metaBits.push(`${tracks.length} lagu`);
  const dw = durWords(tracks); if (dw) metaBits.push('sekitar ' + dw);
  const isCtxPlaying = Player.contextId === ctxId && Player.current()?.id === tracks[0]?.id && !audio.paused;
  const albumSaved = type === 'album' && isAlbumSaved(id);
  setMain(miniHeadHTML(type === 'album' ? 'Album' : 'Playlist', title, d.cover) + `
    <div style="background:linear-gradient(180deg,${color} 0%,#121212 60%)">
      <div class="detail-hero">
        ${d.cover ? `<img class="detail-hero-cover" src="${esc(d.cover)}" alt="">` : `<div class="detail-hero-cover" style="background:#2A2A2A;display:grid;place-items:center;color:#B3B3B3">${I.music}</div>`}
        <div class="detail-hero-meta">
          <div class="hero-type">${type === 'album' ? 'Album' : 'Playlist'}</div>
          <h1 class="hero-title">${esc(title)}</h1>
          ${d.description ? `<div class="hero-desc">${esc(d.description)}</div>` : ''}
          <div class="hero-meta">${metaBits.join(' · ')}</div>
        </div>
      </div>
      <div class="hero-actions">
        <button class="big-play" id="heroPlay">${isCtxPlaying ? I.pause : I.playLg}</button>
        <button class="icon-btn shuffle-hero-btn ${Player.contextId === ctxId && Player.shuffle ? 'active' : ''}" id="heroShuffle" title="Putar acak"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><use href="/icons.svg#i-shuffle"/></svg></button>
        ${type === 'album' ? `<button class="icon-btn save-hero-btn ${albumSaved ? 'saved' : ''}" id="heroSave" title="${albumSaved ? 'Hapus dari Koleksi' : 'Simpan ke Koleksi'}">${albumSaved ? I.check : I.plusCircle}</button>` : ''}
        <button class="icon-btn" id="heroDots" data-popup-anchor title="Opsi ${type === 'album' ? 'album' : 'playlist'}">${I.dots}</button>
      </div>
    </div>
    ${tableToolsHTML()}
    <div id="ttWrap"></div>
    ${type === 'album' ? `<div style="padding:30px 24px 10px;color:#a7a7a7;font-size:12px;line-height:1.8">${d.releaseDate ? esc(String(d.releaseDate).slice(0, 10)) + '<br>' : ''}${d.label ? esc(d.label) : ''}</div>` : ''}`);
  const onHeroPlay = () => {
    if (Player.contextId === ctxId && Player.current()) Player.toggle();
    else if (tracks.length) Player.playQueue(tracks, 0, ctxId);
  };
  const heroPlay = $('#heroPlay');
  if (heroPlay) heroPlay.addEventListener('click', onHeroPlay);
  const hs = $('#heroShuffle');
  if (hs) hs.addEventListener('click', () => playShuffled(tracks, ctxId));
  const saveBtn = $('#heroSave');
  if (saveBtn) saveBtn.addEventListener('click', async () => {
    const saved = await toggleSaveAlbum({ id, title, artist: d.artist || '', cover: d.cover || null });
    saveBtn.innerHTML = saved ? I.check : I.plusCircle;
    saveBtn.classList.toggle('saved', saved);
    saveBtn.title = saved ? 'Hapus dari Koleksi' : 'Simpan ke Koleksi';
    toast(saved ? 'Ditambahkan ke Koleksi' : 'Dihapus dari Koleksi', true);
  });
  const dots = $('#heroDots');
  if (dots) dots.addEventListener('click', e => {
    const items = [
      { label: 'Putar', icon: I.play, onclick: onHeroPlay },
      { label: 'Putar acak', icon: I.play, onclick: () => playShuffled(tracks, ctxId) },
    ];
    if (type === 'playlist') items.push({ label: 'Simpan ke Koleksi', icon: I.plusCircle, onclick: () => saveRemotePlaylist(d, tracks) });
    if (type === 'album') items.push({ label: isAlbumSaved(id) ? 'Hapus dari Koleksi' : 'Simpan ke Koleksi', icon: I.plusCircle, onclick: async () => { const saved = await toggleSaveAlbum({ id, title, artist: d.artist || '', cover: d.cover || null }); toast(saved ? 'Ditambahkan ke Koleksi' : 'Dihapus dari Koleksi', true); } });
    if (d.artist) items.push({ label: 'Buka artis', icon: I.music, onclick: async () => { try { const sr = await api('GET', `/api/search?q=${encodeURIComponent(d.artist.split(',')[0].trim())}`); const a = (sr.artists || [])[0]; if (a) showDetail('artist', a.id); } catch {} } });
    items.push(...shareMenuItems(type, id));
    openPopup(e.currentTarget, items);
  });
  bindMiniHead(onHeroPlay);
  setupTableTools(tracks, ctxId, { dateFor: t => t.addedAt ? new Date(t.addedAt).toLocaleDateString('id-ID') : '' });
  Player.updateChrome();
}
async function saveRemotePlaylist(d, tracks) {
  try {
    const created = await api('POST', '/api/library/playlists', { name: d.title || d.name || 'Playlist', description: d.description || '' });
    state.user.playlists = created.user.playlists;
    const pl = created.user.playlists[created.user.playlists.length - 1];
    for (const t of tracks) {
      const r = await api('POST', `/api/library/playlists/${pl.id}/tracks`, { track: t });
      state.user.playlists = r.user.playlists;
    }
    renderLibrary();
    toast(`"${pl.name}" disimpan ke Koleksi`, true);
  } catch (e) { toast(e.message); }
}
function renderShow(d, color) {
  const eps = (d.episodes || []).map(e => normTrack({...e, type:'episode', cover: d.cover, artist: e.show || d.publisher || '', directUrl: e.preview})).filter(Boolean);
  setMain(miniHeadHTML('Podcast', d.title || d.name || '', d.cover) + `
    <div style="background:linear-gradient(180deg,${color} 0%,#12121c 60%)">
      <div class="detail-hero">
        ${d.cover ? `<img class="detail-hero-cover" src="${esc(d.cover)}" alt="">` : `<div class="detail-hero-cover" style="background:#2A2A2A;display:grid;place-items:center;color:#B3B3B3">${I.music}</div>`}
        <div class="detail-hero-meta"><div class="hero-type">Podcast</div><h1 class="hero-title">${esc(d.title || d.name)}</h1>
        ${d.description ? `<div class="hero-desc">${esc(d.description)}</div>` : ''}
        <div class="hero-meta">${esc(d.publisher || '')} · ${eps.length} episode</div></div>
      </div>
      <div class="hero-actions"><button class="big-play" id="showPlay">${I.playLg}</button></div>
    </div>
    ${trackTableHTML(eps, { dateFor: t => t.releaseDate ? new Date(t.releaseDate).toLocaleDateString('id-ID') : '' })}`);
  const onShowPlay = () => { if (eps.length) Player.playQueue(eps, 0, 'show:' + d.id); };
  $('#showPlay').addEventListener('click', onShowPlay);
  bindMiniHead(onShowPlay);
  bindTrackRows(eps, 'show:' + d.id, { noAlbum: true });
}

function renderArtist(d, color) {
  const top = (d.topTracks || []).map(normTrack).filter(Boolean);
  const albums = registerPool((d.albums || []).map(a => ({...a, type:'album', title:a.title, cover:a.cover})));
  const artistId = d.id;
  const following = isFollowing(artistId);
  const artistObj = { id: artistId, name: d.name || '', image: d.image || null };
  setMain(miniHeadHTML('Artis', d.name || '', d.image) + `
    <div class="artist-banner" style="${d.image ? `background-image:url('${esc(d.image)}')` : `background:${color}`}">
      <div class="artist-banner-overlay"></div>
      <div class="artist-banner-content">
        <div class="hero-type" style="display:flex;align-items:center;gap:6px;text-transform:none">${I.check} Artis terverifikasi</div>
        <h1 class="hero-title">${esc(d.name)}</h1>
        <div class="hero-meta">${d.monthlyListeners ? `<b>${fmtCount(d.monthlyListeners)}</b> pendengar bulanan` : ''}${d.followers ? ` · <b>${fmtCount(d.followers)}</b> pengikut` : ''}</div>
      </div>
    </div>
    <div class="hero-actions" style="padding-top:20px">
      <button class="big-play" id="artistPlay">${I.playLg}</button>
      <button class="follow-btn ${following?'following':''}" id="followBtn" data-follow-id="${esc(artistId)}">${following ? 'Mengikuti' : 'Ikuti'}</button>
      <button class="icon-btn" id="artistDots" data-popup-anchor title="Opsi artis">${I.dots}</button>
    </div>
    ${top.length ? `<div class="section" style="margin-top:8px"><div class="section-head"><h2 class="section-title">Populer</h2></div></div>
      ${trackTableHTML(top, { noAlbum: true, dateLabel: 'Pemutaran', dateFor: t => t.playcount ? fmtCount(t.playcount) : '' })}` : ''}
    ${albums.length ? `<section class="section" style="margin-top:24px"><div class="section-head"><h2 class="section-title">Diskografi</h2><button class="section-more" id="discoAll">Lihat semua</button></div>
      <div class="card-row">${albums.map(a => cardHTML(a)).join('')}</div></section>` : ''}
    <div id="relatedWrap"></div>
    ${d.biography ? `<section class="section" style="margin-top:8px"><div class="section-head"><h2 class="section-title">Tentang</h2></div>
      <div class="rp-about-card" style="max-width:760px">
        <div class="rp-about-head" ${d.image ? `style="background-image:url('${esc(d.image)}')"` : ''}><span>${esc(d.name)}</span></div>
        <div class="rp-about-body">
          <div class="rp-about-meta" style="margin-top:0">${d.monthlyListeners ? `<b style="color:#fff">${fmtCount(d.monthlyListeners)}</b> pendengar bulanan` : ''}</div>
          <p class="rp-about-text" style="display:block;-webkit-line-clamp:unset;overflow:visible">${esc(d.biography)}</p>
        </div>
      </div></section>` : ''}`);
  const onArtistPlay = () => {
    if (Player.contextId === 'artist:' + artistId && Player.current()) Player.toggle();
    else if (top.length) Player.playQueue(top, 0, 'artist:' + artistId);
  };
  $('#artistPlay').addEventListener('click', onArtistPlay);
  bindMiniHead(onArtistPlay);
  $('#followBtn').addEventListener('click', async () => {
    const now = await toggleFollowArtist(artistObj);
    refreshFollowButtons();
    toast(now ? `Kamu mengikuti ${d.name}` : `Berhenti mengikuti ${d.name}`, now);
  });
  $('#artistDots').addEventListener('click', e => {
    openPopup(e.currentTarget, [
      { label: isFollowing(artistId) ? 'Berhenti mengikuti' : 'Ikuti', icon: I.heart, onclick: async () => { const now = await toggleFollowArtist(artistObj); refreshFollowButtons(); toast(now ? `Kamu mengikuti ${d.name}` : `Berhenti mengikuti ${d.name}`, now); } },
      { label: 'Putar acak lagu populer', icon: I.play, onclick: () => playShuffled(top, 'artist:' + artistId) },
      { label: 'Buka radio artis', icon: I.play, onclick: async () => {
        toast('Memuat radio artis…');
        try {
          const r = await api('GET', `/api/artist-radio?id=${artistId}`);
          const rtracks = (r.tracks || []).map(normTrack).filter(Boolean);
          if (rtracks.length) Player.playQueue(rtracks, 0, 'radio:' + artistId);
          else toast('Radio artis tidak tersedia saat ini.');
        } catch (err) { toast(err.message); }
      } },
      ...shareMenuItems('artist', artistId),
    ]);
  });
  $('#discoAll')?.addEventListener('click', async () => {
    toast('Memuat semua album…');
    try {
      const r = await api('GET', `/api/artist-albums?id=${artistId}`);
      const all = (r.albums || []).map(a => ({ ...a, type: 'album', title: a.title, cover: a.cover }));
      if (all.length) showSectionGrid(`Album oleh ${d.name}`, registerPool(all));
      else toast('Tidak ada album lain yang ditemukan.');
    } catch (err) { toast(err.message); }
  });
  bindTrackRows(top, 'artist:' + artistId, { noAlbum: true, artistClick: false });
  Player.updateChrome();
  /* artis terkait (dimuat setelah halaman tampil) */
  (async () => {
    try {
      const r = await api('GET', `/api/artist-related?id=${artistId}`);
      const rel = (r.artists || []).filter(a => a && a.id).map(a => ({ ...a, type: 'artist', title: a.name, cover: a.image }));
      const wrap = $('#relatedWrap');
      if (!wrap || !rel.length || state.view.name !== 'detail' || state.view.id !== artistId) return;
      wrap.innerHTML = sectionHTML('Artis terkait', registerPool(rel));
    } catch {}
  })();
}

/* ================= LAGU DISUKAI & PLAYLIST LOKAL ================= */
function showLiked(keepScroll=false) {
  setView({ name: 'liked' });
  const tracks = (state.user?.liked || []).map(normTrack).filter(Boolean);
  setMain(`
    <div style="background:linear-gradient(180deg,#2e2e30 0%,#121212 60%)">
      <div class="detail-hero">
        ${likedTile(232)}
        <div class="detail-hero-meta"><div class="hero-type">Playlist</div><h1 class="hero-title">Lagu yang disukai</h1>
        <div class="hero-meta"><b>${esc(state.user.name)}</b> · ${tracks.length} lagu${durWords(tracks) ? ', sekitar ' + durWords(tracks) : ''}</div></div>
      </div>
      <div class="hero-actions">
        <button class="big-play" id="likedPlay">${I.playLg}</button>
        <button class="icon-btn shuffle-hero-btn" id="likedShuffle" title="Putar acak"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><use href="/icons.svg#i-shuffle"/></svg></button>
      </div>
    </div>
    ${tracks.length ? `${tableToolsHTML()}<div id="ttWrap"></div>` : `<div class="view-pad"><p style="color:#B3B3B3;font-size:16px;line-height:1.6">Lagu yang kamu sukai akan muncul di sini.<br>Ketuk ikon hati pada lagu mana pun untuk menyimpannya.</p></div>`}`);
  $('#likedPlay').addEventListener('click', () => {
    if (Player.contextId === 'liked' && Player.current()) Player.toggle();
    else if (tracks.length) Player.playQueue(tracks, 0, 'liked');
  });
  $('#likedShuffle')?.addEventListener('click', () => playShuffled(tracks, 'liked'));
  if (tracks.length) setupTableTools(tracks, 'liked');
  renderLibrary();
}

function showPlaylist(pid) {
  const pl = state.user?.playlists?.find(p => p.id === pid);
  if (!pl) { toast('Playlist tidak ditemukan.'); return; }
  setView({ name: 'playlist', id: pid });
  const tracks = (pl.tracks || []).map(normTrack).filter(Boolean);
  const cover = tracks.find(t => t.cover)?.cover;
  setMain(`
    <div style="background:linear-gradient(180deg,#232325 0%,#121212 60%)">
      <div class="detail-hero">
        ${cover ? `<img class="detail-hero-cover" src="${esc(cover)}" alt="">` : `<div class="detail-hero-cover" style="background:linear-gradient(135deg,#3a3a3c,#1c1c1e);display:grid;place-items:center;color:#fff">${I.music}</div>`}
        <div class="detail-hero-meta"><div class="hero-type">Playlist</div><h1 class="hero-title">${esc(pl.name)}</h1>
        ${pl.description ? `<div class="hero-desc">${esc(pl.description)}</div>` : ''}
        <div class="hero-meta"><b>${esc(state.user.name)}</b> · ${tracks.length} lagu${durWords(tracks) ? ', sekitar ' + durWords(tracks) : ''}</div></div>
      </div>
      <div class="hero-actions">
        <button class="big-play" id="plPlay">${I.playLg}</button>
        <button class="icon-btn shuffle-hero-btn" id="plShuffle" title="Putar acak"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><use href="/icons.svg#i-shuffle"/></svg></button>
        <button class="icon-btn" id="plDots" data-popup-anchor title="Opsi playlist">${I.dots}</button>
      </div>
    </div>
    ${tracks.length ? `${tableToolsHTML()}<div id="ttWrap"></div>` : `<div class="view-pad"><p style="color:#B3B3B3;font-size:16px;line-height:1.6">Playlist ini masih kosong.<br>Tambahkan lagu lewat kotak pencarian di bawah ini.</p></div>`}
    <div class="add-songs">
      <h3>Tambahkan lagu</h3>
      <label class="tt-search" style="max-width:420px"><svg width="16" height="16" viewBox="0 0 24 24" fill="#B3B3B3"><use href="/icons.svg#i-search"/></svg>
        <input id="plAddSearch" type="text" placeholder="Cari lagu untuk ditambahkan"></label>
      <div id="plAddResults" style="margin-top:12px"></div>
    </div>`);
  const ctxId = 'playlist:' + pl.id;
  const bindRemove = () => {
    $$('#ttWrap [data-remove-track], #mainScroll [data-remove-track]').forEach(btn => {
      if (btn._bound) return; btn._bound = true;
      btn.addEventListener('click', async e => {
        e.stopPropagation();
        const tid = btn.dataset.removeTrack;
        try {
          const d = await api('DELETE', `/api/library/playlists/${pl.id}/tracks/${tid}`);
          state.user.playlists = d.user.playlists; renderLibrary(); showPlaylist(pl.id);
          toast('Lagu dihapus dari playlist.', true);
        } catch (err) { toast(err.message); }
      });
    });
  };
  $('#plPlay').addEventListener('click', () => {
    if (Player.contextId === ctxId && Player.current()) Player.toggle();
    else if (tracks.length) Player.playQueue(tracks, 0, ctxId);
  });
  $('#plShuffle')?.addEventListener('click', () => playShuffled(tracks, ctxId));
  $('#plDots').addEventListener('click', e => {
    openPopup(e.currentTarget, [
      { label: 'Putar', icon: I.play, onclick: () => $('#plPlay').click() },
      { label: 'Putar acak', icon: I.play, onclick: () => playShuffled(tracks, ctxId) },
      { label: 'Edit detail', icon: I.music, onclick: () => editPlaylistModal(pl) },
      { label: 'Duplikat playlist', icon: I.plus, onclick: () => duplicatePlaylist(pl) },
      { label: 'Salin tautan playlist', icon: I.plus, onclick: () => copyLink(`${location.origin}/#playlist/${pl.id}`, 'Tautan playlist disalin') },
      { label: 'Hapus playlist', danger: true, icon: I.x, onclick: () => confirmModal('Hapus playlist?', `"${pl.name}" dan lagu-lagunya akan dihapus permanen dari koleksi kamu.`, 'Hapus', async () => {
        try { const d = await api('DELETE', `/api/library/playlists/${pl.id}`); state.user.playlists = d.user.playlists; renderLibrary(); showHome(); toast('Playlist dihapus.', true); }
        catch (err) { toast(err.message); }
      })},
    ]);
  });
  if (tracks.length) setupTableTools(tracks, ctxId, { remove: true }, bindRemove);
  else bindRemove();
  /* cari & tambahkan lagu (ala "Tambahkan lagu" Spotify) */
  let addTimer = null, addSeq = 0;
  const addInput = $('#plAddSearch');
  addInput?.addEventListener('input', () => {
    clearTimeout(addTimer);
    const q = addInput.value.trim();
    const box = $('#plAddResults');
    if (!q) { box.innerHTML = ''; return; }
    const seq = ++addSeq;
    addTimer = setTimeout(async () => {
      try {
        const d = await api('GET', `/api/search?q=${encodeURIComponent(q)}`);
        if (seq !== addSeq) return;
        const found = (d.tracks || []).map(normTrack).filter(Boolean).slice(0, 8);
        const inPl = new Set((state.user.playlists.find(x => x.id === pl.id)?.tracks || []).map(t => t.id));
        box.innerHTML = found.length ? found.map((t, i) => `
          <div class="add-song-row">
            ${t.cover ? `<img src="${esc(t.cover)}" alt="">` : `<div style="width:40px;height:40px;border-radius:4px;background:#2A2A2A;display:grid;place-items:center;color:#B3B3B3">${I.music}</div>`}
            <div style="flex:1;min-width:0"><div class="tr-title">${esc(t.title)}</div><div class="tr-artist">${esc(t.artist)}</div></div>
            <span class="tr-dur">${fmtMs(t.duration_ms)}</span>
            <button class="icon-btn ${inPl.has(t.id) ? 'in-pl' : ''}" data-add-track="${i}" title="${inPl.has(t.id) ? 'Sudah ada di playlist' : 'Tambahkan'}">${inPl.has(t.id) ? I.check : I.plusCircle}</button>
          </div>`).join('') : '<p style="color:#B3B3B3;padding:10px 4px">Tidak ada lagu ditemukan.</p>';
        box.querySelectorAll('[data-add-track]').forEach(b => b.addEventListener('click', async () => {
          const t = found[+b.dataset.addTrack]; if (!t || inPl.has(t.id)) return;
          try {
            const r = await api('POST', `/api/library/playlists/${pl.id}/tracks`, { track: t });
            state.user.playlists = r.user.playlists; renderLibrary();
            toast(`Ditambahkan ke ${pl.name}`, true);
            showPlaylist(pl.id);
          } catch (err) { toast(err.message); }
        }));
      } catch (e) { if (seq === addSeq) box.innerHTML = `<p style="color:#B3B3B3;padding:10px 4px">${esc(e.message)}</p>`; }
    }, 450);
  });
  renderLibrary();
}
function editPlaylistModal(pl) {
  const m = openModal(`
    <h2>Edit detail</h2><p>Ubah nama dan deskripsi playlist.</p>
    <input class="auth-input" id="plNameEdit" type="text" maxlength="100" placeholder="Nama playlist" value="${esc(pl.name)}">
    <input class="auth-input" id="plDescEdit" type="text" maxlength="300" placeholder="Deskripsi (opsional)" value="${esc(pl.description || '')}">
    <div class="modal-btns"><button class="btn-pill ghost" id="mCancel">Batal</button><button class="btn-pill primary" id="mOk">Simpan</button></div>`);
  m.querySelector('#mCancel').onclick = closeModal;
  m.querySelector('#mOk').onclick = async () => {
    const name = m.querySelector('#plNameEdit').value.trim();
    if (!name) { toast('Nama playlist wajib diisi.'); return; }
    try {
      const d = await api('POST', `/api/library/playlists/${pl.id}/rename`, { name, description: m.querySelector('#plDescEdit').value.trim() });
      state.user.playlists = d.user.playlists; renderLibrary(); closeModal(); showPlaylist(pl.id);
      toast('Detail playlist diperbarui', true);
    } catch (e) { toast(e.message); }
  };
}
async function duplicatePlaylist(pl) {
  try {
    const created = await api('POST', '/api/library/playlists', { name: pl.name + ' (salinan)', description: pl.description || '' });
    state.user.playlists = created.user.playlists;
    const copy = created.user.playlists[created.user.playlists.length - 1];
    for (const t of pl.tracks || []) {
      const r = await api('POST', `/api/library/playlists/${copy.id}/tracks`, { track: t });
      state.user.playlists = r.user.playlists;
    }
    renderLibrary(); showPlaylist(copy.id);
    toast(`Playlist "${copy.name}" dibuat`, true);
  } catch (e) { toast(e.message); }
}

/* ================= LISTEN TOGETHER (room, hanya host kontrol penuh) ================= */
function roomLocked() {
  /* tamu boleh menekan play lokal bila autoplay diblokir browser (roomPlayBlocked),
     agar ia tidak terjebak diam dengan semua kontrol terkunci; sinkronisasi host tetap jalan */
  if (state.room && !state.room.isHost && !state.roomApplying && !state.roomPlayBlocked) {
    toast('Mode tamu: hanya host yang bisa mengatur pemutaran');
    return true;
  }
  return false;
}
function trackPayload(tr) {
  if (!tr) return null;
  const n = normTrack(tr);
  return n ? { id: n.id, title: n.title, artist: n.artist, album: n.album, cover: n.cover, duration_ms: n.duration_ms } : null;
}
async function roomSend(action, extra = {}) {
  if (!state.room?.isHost || state.roomApplying) return;
  try {
    const d = await api('POST', `/api/room/${state.room.code}/control`, { action, ...extra });
    if (d.room) { state.roomSnap = d.room; state.room.hostId = d.room.host_id; renderRoomMembers(d.room); }
  } catch {}
}
/* chip kecil di player: kode room + siapa host-nya (host = pengendali penuh) */
function updateRoomChip() {
  const chip = $('#roomChip');
  if (!chip) return;
  if (!state.room) { chip.hidden = true; chip.innerHTML = ''; return; }
  const snap = state.roomSnap;
  const host = state.room.isHost;
  chip.hidden = false;
  chip.title = host ? 'Kamu host room ini — kamu yang mengatur lagu untuk semua' : 'Listen Together — hanya host yang bisa mengatur pemutaran';
  chip.innerHTML = `${snap?.playing ? eqHTML(true) : ''}<span>ROOM ${esc(state.room.code)} · ${host ? 'HOST' : esc(snap?.host_name || 'HOST')}</span>`;
}
function updateRoomLock() {
  const locked = !!(state.room && !state.room.isHost);
  document.body.classList.toggle('room-locked', locked);
  const playLocked = locked && !state.roomPlayBlocked;
  ['#nextBtn', '#prevBtn', '#shuffleBtn', '#repeatBtn', '#seekSlider', '#fsNext', '#fsPrev', '#fsShuffle', '#fsRepeat', '#fsSeek'].forEach(s => {
    const el = $(s); if (el) el.disabled = locked;
  });
  ['#playBtn', '#fsPlayBtn'].forEach(s => {
    const el = $(s); if (el) el.disabled = playLocked;
  });
  const rb = $('#roomBtn'); if (rb) rb.classList.toggle('active', !!state.room);
  updateRoomChip();
}
function applyRoomSnapshot(snap) {
  if (!snap || !state.room) return;
  state.roomSnap = snap;
  state.room.hostId = snap.host_id;
  state.room.isHost = snap.host_id === state.user?.id;
  renderRoomMembers(snap);
  if (state.room.isHost) { updateRoomLock(); return; } /* host = sumber kebenaran, jangan sentuh pemutarannya */
  state.roomApplying = true;
  try {
    const track = snap.track ? normTrack(snap.track) : null;
    const cur = Player.current();
    if (track && (!cur || cur.id !== track.id)) {
      Player.queue = [track]; Player.index = 0; Player.contextId = 'room:' + snap.code;
      Player.history = []; Player.fallbackUsed = false; Player._streamRetry = false;
      audio.dataset.trackId = track.id;
      audio.src = track.directUrl || Player.streamCache.get(track.id) || `/api/stream/${track.id}`;
      Player.updateChrome();
      if (state.rightPanelOpen) Player.renderRightPanel(true);
    }
    const expSec = (snap.position_ms || 0) / 1000;
    if (isFinite(expSec) && expSec >= 0 && isFinite(audio.duration || 0) && Math.abs((audio.currentTime || 0) - expSec) > 1.5) {
      try { audio.currentTime = expSec; } catch {}
    }
    if (snap.playing && audio.paused) {
      audio.play().then(() => {
        if (state.roomPlayBlocked) { state.roomPlayBlocked = false; updateRoomLock(); }
      }).catch(() => {
        /* autoplay diblokir: izinkan tamu menekan play sendiri (sekali saja beri tahu) */
        if (!state.roomPlayBlocked) {
          state.roomPlayBlocked = true;
          updateRoomLock();
          toast('Musik room diblokir browser — ketuk tombol putar untuk ikut mendengarkan');
        }
      });
    }
    if (!snap.playing && !audio.paused) audio.pause();
  } finally { state.roomApplying = false; }
  updateRoomLock();
}
function startRoomPoll() {
  stopRoomPoll();
  state.roomTimer = setInterval(async () => {
    if (!state.room) return;
    try {
      const d = await api('POST', `/api/room/${state.room.code}/heartbeat`);
      if (d.room) applyRoomSnapshot(d.room);
    } catch {
      leaveRoom(true);
      toast('Room berakhir atau kamu terputus dari room.');
    }
  }, 2000);
}
function stopRoomPoll() { if (state.roomTimer) { clearInterval(state.roomTimer); state.roomTimer = null; } }
async function leaveRoom(silent = false) {
  const code = state.room?.code;
  stopRoomPoll();
  state.room = null; state.roomSnap = null;
  updateRoomLock();
  if (code) { try { await api('POST', `/api/room/${code}/leave`); } catch {} }
  if (!silent) toast('Keluar dari room.');
}
function renderRoomMembers(snap) {
  updateRoomChip();
  const box = $('#roomMembers');
  if (!box || !snap) return;
  const items = (snap.members || []).slice().sort((a, b) => (a.user_id === snap.host_id ? -1 : b.user_id === snap.host_id ? 1 : 0));
  box.innerHTML = items.length ? items.map(m => `
    <div class="room-member-row">
      <span class="room-member-av">${esc((m.name || 'M').trim()[0] || 'M')}</span>
      <span class="room-member-name">${esc(m.name)}${m.user_id === state.user?.id ? ' (kamu)' : ''}</span>
      ${m.user_id === snap.host_id ? '<span class="room-host-chip">HOST</span>' : ''}
    </div>`).join('') : '<p class="rp-empty">Belum ada pendengar.</p>';
  const cnt = $('#roomCount');
  if (cnt) cnt.textContent = (snap.members || []).length + ' pendengar';
}
function enterRoom(snap, asHost) {
  state.room = { code: snap.code, isHost: asHost || snap.host_id === state.user?.id };
  applyRoomSnapshot(snap);
  startRoomPoll();
  updateRoomLock();
}
function openRoomModal() {
  if (!state.user) { toast('Masuk dulu untuk Listen Together.'); return; }
  if (state.room) {
    const code = state.room.code;
    const m = openModal(`
      <h2>Listen Together</h2>
      <p>Room <b class="room-code-big">${esc(code)}</b> — bagikan kode ini agar teman ikut mendengarkan.</p>
      <p style="margin-top:8px" id="roomCount">…</p>
      <div id="roomMembers" style="margin-top:12px"></div>
      <div class="modal-btns">
        <button class="btn-pill danger" id="roomLeaveBtn">Keluar room</button>
        <button class="btn-pill ghost" id="roomCopyBtn">Salin kode</button>
        <button class="btn-pill primary" id="roomCloseBtn">Tutup</button>
      </div>`);
    renderRoomMembers(state.roomSnap);
    m.querySelector('#roomCloseBtn').onclick = closeModal;
    m.querySelector('#roomCopyBtn').onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => toast('Kode room disalin', true)).catch(() => toast(code)); else toast(code); };
    m.querySelector('#roomLeaveBtn').onclick = async () => { closeModal(); await leaveRoom(); };
    return;
  }
  const m = openModal(`
    <h2>Listen Together</h2>
    <p>Dengarkan musik bersama dalam satu room. <b>Host</b> yang mengatur lagu, play/jeda, dan seek untuk semua pendengar.</p>
    <button class="btn-pill primary" id="roomCreateBtn" style="width:100%;margin-top:18px">Buat room — jadi host</button>
    <div style="display:flex;gap:10px;margin-top:14px">
      <input class="auth-input" id="roomCodeInput" placeholder="KODE" maxlength="6" style="flex:1;text-transform:uppercase;text-align:center;letter-spacing:.35em;font-weight:800">
      <button class="btn-pill ghost" id="roomJoinBtn">Masuk room</button>
    </div>
    <p style="margin-top:14px;font-size:12px;color:var(--muted)">Masukkan kode 6 karakter dari host room.</p>`);
  const inp = m.querySelector('#roomCodeInput');
  const doJoin = async () => {
    const code = (inp.value || '').trim().toUpperCase();
    if (code.length !== 6) { toast('Kode harus 6 karakter.'); return; }
    try {
      const d = await api('POST', '/api/room/join', { code });
      closeModal();
      enterRoom(d.room, false);
      toast(`Bergabung ke room ${d.room.code} — host: ${d.room.host_name}`, true);
    } catch (e) { toast(e.message); }
  };
  m.querySelector('#roomJoinBtn').onclick = doJoin;
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') doJoin(); });
  m.querySelector('#roomCreateBtn').onclick = async () => {
    try {
      const d = await api('POST', '/api/room/create', { track: trackPayload(Player.current()), position_ms: Math.round((audio.currentTime || 0) * 1000) });
      closeModal();
      enterRoom(d.room, true);
      toast(`Room dibuat — kode ${d.room.code}. Bagikan ke temanmu!`, true);
      openRoomModal();
    } catch (e) { toast(e.message); }
  };
}
$('#roomBtn')?.addEventListener('click', openRoomModal);

/* ================= TITLEBAR NATIVE + NAVIGASI PONSEL ================= */
function syncMobileNav() {
  const map = { home: 'home', search: 'search', browse: 'browse', category: 'browse', liked: 'library', playlist: 'library' };
  const key = state.fsOpen ? 'now' : (map[state.view?.name] || 'home');
  $$('[data-mnav]').forEach(b => b.classList.toggle('active', b.dataset.mnav === key));
}
function isMobileNav() { return window.matchMedia('(max-width: 860px)').matches; }
$$('[data-mnav]').forEach(b => b.addEventListener('click', () => {
  if (b._ignoreUntil && Date.now() < b._ignoreUntil) { b._ignoreUntil = 0; return; }
  const k = b.dataset.mnav;
  document.body.classList.remove('lib-open');
  if (k === 'home') { $('#searchInput').value = ''; $('#searchClear').hidden = true; $('#topbar').classList.remove('search-open'); showHome(); }
  else if (k === 'search') {
    if (isMobileNav()) { $('#topbar').classList.toggle('search-open'); if ($('#topbar').classList.contains('search-open')) setTimeout(() => $('#searchInput').focus(), 60); }
    else $('#searchInput').focus();
  }
  else if (k === 'browse') showBrowse();
  else if (k === 'library') document.body.classList.toggle('lib-open');
  else if (k === 'now') { if (Player.current()) openFsView(); else toast('Putar lagu terlebih dahulu.'); }
  syncMobileNav();
}));
$('#libBackdrop')?.addEventListener('click', () => document.body.classList.remove('lib-open'));
/* Sistem geser-tahan (dipertahankan): tahan lalu geser untuk berpindah tombol
   (selain klik biasa). Rail kiri = geser atas/bawah; nav bawah ponsel = geser kiri/kanan.
   Lepas di tombol terdekat = pindah ke halaman tombol itu. */
function bindHoldDrag(nav, axis) {
  if (!nav) return;
  let drag = null;
  const btns = () => [...nav.querySelectorAll('[data-mnav]')];
  nav.addEventListener('pointerdown', e => {
    const btn = e.target.closest('[data-mnav]');
    if (!btn) return;
    drag = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, from: btn, target: btn, moved: false };
    try { nav.setPointerCapture(e.pointerId); } catch {}
    e.preventDefault();
  });
  nav.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    const moved = axis === 'x' ? Math.abs(e.clientX - drag.x0) : Math.abs(e.clientY - drag.y0);
    if (moved < 6) return;
    drag.moved = true;
    let best = null, bd = Infinity;
    btns().forEach(b => {
      const r = b.getBoundingClientRect();
      const d = axis === 'x'
        ? Math.abs(e.clientX - (r.left + r.width / 2))
        : Math.abs(e.clientY - (r.top + r.height / 2));
      if (d < bd) { bd = d; best = b; }
    });
    if (best) {
      drag.target = best;
      btns().forEach(b => b.classList.toggle('drag-target', b === best));
    }
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.pid) return;
    const dest = drag.target || drag.from;
    drag = null;
    btns().forEach(b => b.classList.remove('drag-target'));
    if (dest) { dest.click(); dest._ignoreUntil = Date.now() + 350; }
  };
  nav.addEventListener('pointerup', release);
  nav.addEventListener('pointercancel', release);
  /* roda mouse di atas rail: gulir = pindah tombol berikutnya/sebelumnya */
  let wheelAt = 0;
  nav.addEventListener('wheel', e => {
    e.preventDefault();
    const now = performance.now();
    if (now - wheelAt < 280) return;
    wheelAt = now;
    const list = btns();
    const cur = list.findIndex(b => b.classList.contains('active'));
    const next = e.deltaY > 0 ? Math.min(list.length - 1, cur + 1) : Math.max(0, cur - 1);
    if (list[next] && next !== cur) list[next].click();
  }, { passive: false });
}
bindHoldDrag($('#sideRail'), 'y');
bindHoldDrag($('#mobileNav'), 'x');
function syncSearchToggle() {
  const btn = $('#searchToggleBtn'); if (!btn) return;
  const mobile = isMobileNav();
  btn.hidden = !mobile;
  if (!mobile) $('#topbar')?.classList.remove('search-open');
}
window.matchMedia('(max-width: 860px)').addEventListener?.('change', syncSearchToggle);
$('#searchToggleBtn')?.addEventListener('click', () => {
  $('#topbar').classList.toggle('search-open');
  if ($('#topbar').classList.contains('search-open')) setTimeout(() => $('#searchInput').focus(), 60);
});
/* window custom ala aplikasi desktop: hanya muncul di dalam shell native (Tauri).
   Di Android, modul JS `window` kadang tak tersedia — dipakai shim invoke plugin:window
   (minimize = pindah tugas ke latar, close = keluar aplikasi, maximize = layar penuh). */
function nativeWindowHandle() {
  const T = window.__TAURI__;
  if (!T) return null;
  try { if (T.window?.getCurrentWindow) return T.window.getCurrentWindow(); } catch {}
  const invoke = T.core?.invoke || window.__TAURI_INVOKE__;
  if (!invoke) return null;
  const label = 'main';
  return {
    minimize: () => invoke('plugin:window|minimize', { label }),
    close: () => invoke('plugin:window|close', { label }),
    toggleMaximize: () => invoke('plugin:window|toggle_maximize', { label }),
    isMaximized: async () => { try { return !!(await invoke('plugin:window|is_maximized', { label })); } catch { return false; } },
    setFullscreen: (f) => invoke('plugin:window|set_fullscreen', { label, full: !!f }),
    onResized: null,
  };
}
function initNativeTitlebar() {
  const win = nativeWindowHandle();
  if (!win) return;
  window.__musicallyNative = true;
  document.body.classList.add('native');
  document.documentElement.classList.add('native-root');
  const btns = $('#winBtns'); if (btns) btns.hidden = false;
  const isTouchSmall = () => window.matchMedia('(max-width: 860px)').matches;
  let fsOn = false;
  const syncMax = async () => { try { const m = await win.isMaximized(); $('#winMaxIcon').hidden = m; $('#winRestoreIcon').hidden = !m; document.documentElement.classList.toggle('win-max', m); } catch {} };
  $('#winMin')?.addEventListener('click', e => { e.stopPropagation(); Promise.resolve(win.minimize()).catch(() => {}); });
  const toggleMax = () => {
    if (isTouchSmall()) {
      /* Android/ponsel: tombol ruang = layar penuh (sembunyikan status bar) */
      fsOn = !fsOn;
      Promise.resolve(win.setFullscreen?.(fsOn)).catch(() => {});
      const mi = $('#winMaxIcon'), ri = $('#winRestoreIcon');
      if (mi && ri) { mi.hidden = fsOn; ri.hidden = !fsOn; }
      return;
    }
    Promise.resolve(win.toggleMaximize()).then(syncMax).catch(() => {});
  };
  $('#winMax')?.addEventListener('click', e => { e.stopPropagation(); toggleMax(); });
  $('#winClose')?.addEventListener('click', e => { e.stopPropagation(); Promise.resolve(win.close()).catch(() => {}); });
  $('.tb-drag')?.addEventListener('dblclick', toggleMax);
  if (win.onResized) { try { win.onResized(() => syncMax()); } catch {} }
  syncMax();
}

/* ================= LIQUID GLASS: refraksi tepi + specular pointer =================
   Peta displacement digambar per elemen dari SDF rounded-rect persis ukurannya:
   tengah datar (128 = tanpa geser), tepi menekuk ke dalam seperti lensa kaca cair.
   Refraksi hanya untuk lapisan navigasi (topbar/player/rail/nav bawah) seperti arahan Apple;
   panel lain memakai frost + specular. Non-Chromium: lapisan ini tidak digambar, frost tetap jalan. */
let lgSeq = 0;
function lgSdf(px, py, hw, hh, r) {
  const qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
function buildRefractionMap(w, h, radiusCss) {
  const mw = Math.max(24, Math.min(360, Math.round(w))), mh = Math.max(24, Math.min(360, Math.round(h)));
  const r = Math.max(2, Math.min(radiusCss || Math.min(mw, mh) / 2, mw / 2, mh / 2));
  const bevel = Math.max(5, Math.min(mw, mh) * 0.42);
  const cnv = document.createElement('canvas'); cnv.width = mw; cnv.height = mh;
  const ctx = cnv.getContext('2d'); const img = ctx.createImageData(mw, mh); const d = img.data;
  const hw = mw / 2, hh = mh / 2, eps = 1.5;
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const px = x - hw + 0.5, py = y - hh + 0.5;
    const distIn = -lgSdf(px, py, hw, hh, r);
    let rr = 128, gg = 128;
    if (distIn < bevel) {
      const f = Math.pow(Math.max(0, 1 - Math.max(distIn, 0) / bevel), 1.6);
      let gx = lgSdf(px + eps, py, hw, hh, r) - lgSdf(px - eps, py, hw, hh, r);
      let gy = lgSdf(px, py + eps, hw, hh, r) - lgSdf(px, py - eps, hw, hh, r);
      const len = Math.hypot(gx, gy) || 1; gx /= len; gy /= len;
      rr = 128 - gx * f * 127;
      gg = 128 - gy * f * 127;
    }
    const o = (y * mw + x) * 4;
    d[o] = rr; d[o + 1] = gg; d[o + 2] = 128; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return { url: cnv.toDataURL('image/png'), scale: Math.max(6, bevel * 1.1) };
}
function applyRefraction(el) {
  const w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  const key = `${w}x${h}`;
  if (el._lgKey === key && el._lgId) return;
  el._lgKey = key;
  const radiusCss = parseFloat(getComputedStyle(el).borderTopLeftRadius) || Math.min(w, h) / 2;
  const { url, scale } = buildRefractionMap(w, h, radiusCss);
  const host = $('#lgFilters');
  if (!host) return;
  const NS = 'http://www.w3.org/2000/svg';
  const id = 'lg' + (++lgSeq);
  const filt = document.createElementNS(NS, 'filter');
  filt.setAttribute('id', id);
  filt.setAttribute('color-interpolation-filters', 'sRGB');
  filt.setAttribute('x', '-5%'); filt.setAttribute('y', '-5%');
  filt.setAttribute('width', '110%'); filt.setAttribute('height', '110%');
  const fe = document.createElementNS(NS, 'feImage');
  fe.setAttribute('href', url);
  fe.setAttribute('width', '100%'); fe.setAttribute('height', '100%');
  fe.setAttribute('preserveAspectRatio', 'none');
  fe.setAttribute('result', 'map');
  const fd = document.createElementNS(NS, 'feDisplacementMap');
  fd.setAttribute('in', 'SourceGraphic'); fd.setAttribute('in2', 'map');
  fd.setAttribute('scale', scale.toFixed(1));
  fd.setAttribute('xChannelSelector', 'R'); fd.setAttribute('yChannelSelector', 'G');
  filt.appendChild(fe); filt.appendChild(fd);
  host.appendChild(filt);
  while (host.children.length > 24) host.firstChild.remove();
  el._lgId = id;
  el.style.setProperty('--lg-filter', `url(#${id})`);
  el.classList.add('lg-refract');
}
function initLiquidGlass() {
  ['#topbar', '#player', '#mobileNav', '#sidebar', '#rightPanel', '.auth-card'].forEach(s => $(s)?.classList.add('liquid'));
  const heroes = ['#topbar', '#player', '#sideRail', '#mobileNav'].map(s => $(s)).filter(Boolean);
  const applyAll = () => heroes.forEach(applyRefraction);
  applyAll();
  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(applyAll, 220); });
  /* specular: cahaya sheen mengikuti pointer di atas kaca (desktop) */
  if (window.matchMedia('(pointer: fine)').matches) {
    document.addEventListener('pointermove', e => {
      const el = e.target.closest?.('.liquid, .card, .quick-tile, .top-result');
      if (!el || el._lgRaf) return;
      const cx = e.clientX, cy = e.clientY;
      el._lgRaf = requestAnimationFrame(() => {
        el._lgRaf = 0;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        el.style.setProperty('--mx', ((cx - r.left) / r.width * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((cy - r.top) / r.height * 100).toFixed(1) + '%');
      });
    }, { passive: true });
  }
}

/* ================= init ================= */
(async function init() {
  /* server bersama (native): dialihkan sekali ke origin server pilihan Pengaturan */
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('shared')) {
      const lo = q.get('shared');
      if (lo) { sessionStorage.setItem('musically:localOrigin', lo); localStorage.setItem('musically:localOrigin', lo); }
      history.replaceState(null, '', location.pathname);
    }
    if (q.has('local')) {
      localStorage.removeItem('musically:serverUrl');
      history.replaceState(null, '', location.pathname);
    }
    const shared = localStorage.getItem('musically:serverUrl');
    if (shared && !q.has('local')) {
      const target = new URL(shared).origin;
      if (target !== location.origin && !sessionStorage.getItem('musically:sharedRedirected')) {
        sessionStorage.setItem('musically:sharedRedirected', '1');
        location.href = shared.replace(/\/+$/, '') + '/?shared=' + encodeURIComponent(location.origin);
        return;
      }
    }
  } catch {}
  renderAuthMode();
  $('#logoBtn').innerHTML = LOGO_SVG();
  $('#middle').classList.add('no-rp');
  /* mini-header detail meluncur turun setelah hero ter-scroll */
  const mainEl = $('#main');
  mainEl.addEventListener('scroll', () => {
    $('#topbar')?.classList.toggle('scrolled', mainEl.scrollTop > 8);
    const mini = $('#detailMini'); if (!mini) return;
    mini.classList.toggle('show', mainEl.scrollTop > (+mini.dataset.threshold || 300));
  }, { passive: true });
  /* refit font lirik saat ukuran jendela berubah */
  let fitTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(() => { fitLyrics($('#lvLines')); fitLyrics($('#fsLyrics')); }, 180);
  });
  /* user scroll manual di lirik: tahan auto-scroll 3,5 detik (ala Spotify) */
  const manualStop = () => {
    const until = performance.now() + 3500;
    ['#lvLines', '#rpLyrics', '#fsLyrics'].forEach(s => {
      const b = $(s);
      if (!b) return;
      b._holdUntil = until;
      b._manualIdx = Player._activeIdx ?? -1;
      if (b._scrollAnim) { cancelAnimationFrame(b._scrollAnim); b._scrollAnim = null; }
    });
  };
  mainEl.addEventListener('wheel', manualStop, { passive: true });
  mainEl.addEventListener('touchstart', manualStop, { passive: true });
  const rpEl = $('#rightPanel');
  rpEl?.addEventListener('wheel', manualStop, { passive: true });
  rpEl?.addEventListener('touchstart', manualStop, { passive: true });
  const fsPane = $('#fsLyricPane');
  fsPane?.addEventListener('wheel', manualStop, { passive: true });
  fsPane?.addEventListener('touchstart', manualStop, { passive: true });
  initNativeTitlebar();
  initLiquidGlass();
  syncSearchToggle();
  syncMobileNav();
  /* PWA: service worker (web & shell http lokal). API tidak pernah di-cache (lihat sw.js). */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  try {
    const info = await api('GET', '/api/info');
    state.appInfo = info;
    $('#versionChip').textContent = 'v' + info.version;
  } catch {}
  const savedVol = localStorage.getItem('musically:vol');
  if (savedVol !== null) vol.value = savedVol;
  if (localStorage.getItem('musically:reducedMotion') === '1') document.body.classList.add('reduced-motion');
  /* tautan playlist lokal yang dibagikan: /#playlist/<id> */
  const hashMatch = location.hash.match(/^#playlist\/([A-Za-z0-9]+)$/);
  if (hashMatch) state._pendingPlaylist = hashMatch[1];
  applyVolume(); paintSeek();
  Player.updateChrome();
  try {
    const me = await api('GET', '/api/auth/me');
    await enterApp(me.user);
    if (state._pendingPlaylist) { const pid = state._pendingPlaylist; state._pendingPlaylist = null; if ((me.user.playlists || []).some(p => p.id === pid)) showPlaylist(pid); }
  } catch { showAuth(); }
})();
