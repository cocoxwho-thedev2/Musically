/**
 * Spotify Music Scraper
 * Creator: IzzXd
 * Base: https://open.spotify.com
 * Saluran: https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325
 * Note: pliss guys jangan di klaim 100% buatan lu, lu boleh kok modifikasi trs share lagi tapi tolong jangan ilangin header creator sama ch-nya
 */

const fs = require('fs');
const crypto = require('crypto');

const _p = ["fJMupwGtP5IrlSHzB608x3nEdfsErTvFeMd081GnP5Ap", "w3XyVqs9w32RI6cD+GrEeJYnpgT4PsEolCOiAao8xw=="];
const _k = [0x4d, 0xa1, 0x17, 0xc3, 0x62, 0x9e, 0x0b, 0xf4];

function _ld() {
    const raw = Buffer.from(_p.join(''), 'base64');
    const out = Buffer.alloc(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ _k[i % _k.length];
    return out.toString('utf8');
}

function _hd() {
    try {
        const src = fs.readFileSync(__filename, 'utf8');
        const m = src.match(/^\s*\/\*\*[\s\S]*?\*\//);
        if (!m) return '';
        const keys = ['Creator:', 'Saluran:', 'Note:'];
        const lines = m[0].split('\n').map(l => l.replace(/^\s*\*?\s*/, '').replace(/\s+/g, ''));
        const pick = keys.map(k => lines.find(l => l.startsWith(k)));
        if (pick.some(x => !x)) return '';
        return crypto.createHash('sha256').update(pick.join('')).digest('hex');
    } catch (_) {
        return '';
    }
}

function _ck() {
    const h = _hd();
    if (!h || h !== _ld()) throw new Error('ctx invalid');
}

const SALURAN = 'https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const DEFAULT_SP_DC = 'AQAewJkQRCMCFW8MvgBpzEEamLpQewo2MZjoGSs7FEQwyVJwmED5RTu9owjqTuhIdDOQrCCwsG0WsZtYRUKnUtIJYDfopaFwtUquQnDSkvBQv_dP1sOsrqcElggyTxAa3uE3KyJCwl7dcjUoFDniRFS9C5O1F1gmMuauPmvQvM3F_c2Mc7QQfdWcQ3sKIYkKWBerJu5SmDz6hpnJDw';
let SEARCH_HASH = 'dd4baf2c2759133c5422531bda654eadd8363589991778e0496abb8b9d9a40bc';

const SPOTIDOWN_BASE = 'https://spotidown.app';
const SPOTIDOWN_REFERER = `${SPOTIDOWN_BASE}/en7`;
const IKYY_PROXY_URL = 'https://api.ikyyxd.my.id/v2l/proxy-free/ikyy-xsample';
const PROXYSCRAPE_URL = 'https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&proxy_format=protocolipport&format=text&protocol=socks5&timeout=5000';

const PF_HASH = {
    getTrack: 'e7b1bf4e95cb3d733d48b442f93006e9712fd504e8b88d7a82e6e3bac9306a6b',
    getAlbum: '0b6ce3511e1b02e4a40fa95440f992acbe85080eb308af9194322d708fc1914f',
    queryArtistOverview: 'eafb1620d783ece118e72fbfede2b0064483e029d3c1aafafa1c2de0e25a89e7',
    fetchPlaylist: '9d10e82a075b6d371a5a8161fc8b1b802ca55971d52bb79d127a0251a432c57e',
    queryShowMetadataV2: '7bf63b90dd8f0390e0973bf9ad40ee340732153ee45d942d251183aaa35d4714',
    getEpisodeOrChapter: 'ba44ed60ac53e1dee63e6a9afd961ed14ecfd222fe5a1c0d8864172be1508266',
    queryPodcastEpisodes: '3539d746cf882f3909660de40b4ef472b3f5893a0761d617c282541de5d412c5',
    home: 'b15801631eddd11480e2ffff75f2e7e68678c3f2fa4e9893829ee6b7dff1ff0b',
    browseAll: 'dbd8b55e09a58afc52eab438bc228ba28fd72ac2f2148c6c26354980e4579001',
    queryArtistDiscographyAll: '5e07d323febb57b4a56a42abbf781490e58764aa45feb6e3dc0591564fc56599',
    queryArtistRelated: '3d031d6cb22a2aa7c8d203d49b49df731f58b1e2799cc38d9876d58771aa66f3'
};

const TOTP_CIPHERS = {
    59: [123, 105, 79, 70, 110, 59, 52, 125, 60, 49, 80, 70, 89, 75, 80, 86, 63, 53, 123, 37, 117, 49, 52, 93, 77, 62, 47, 86, 48, 104, 68, 72],
    60: [79, 109, 69, 123, 90, 65, 46, 74, 94, 34, 58, 48, 70, 71, 92, 85, 122, 63, 91, 64, 87, 87],
    61: [44, 55, 47, 42, 70, 40, 34, 114, 76, 74, 50, 111, 120, 97, 75, 76, 94, 102, 43, 69, 49, 120, 118, 80, 64, 78]
};

function wrap(start, data) {
    return {
        Creator: 'IzzXd',
        Saluran: SALURAN,
        time: `${Date.now() - start}ms`,
        status: true,
        ...data
    };
}

function parseId(input) {
    const s = String(input || '').trim();
    const m = s.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|artist|playlist|episode|show)\/([A-Za-z0-9]+)/)
        || s.match(/spotify:(track|album|artist|playlist|episode|show):([A-Za-z0-9]+)/);
    if (m) return { type: m[1], id: m[2] };
    if (/^[A-Za-z0-9]{22}$/.test(s)) return { type: 'track', id: s };
    return null;
}

function uriId(uri) {
    const m = String(uri || '').match(/spotify:(?:track|album|artist|playlist|episode|show|user):([A-Za-z0-9]+)/);
    return m ? m[1] : null;
}

function bestImg(sources) {
    const list = (sources || []).filter(s => s && s.url);
    if (!list.length) return null;
    return list.slice().sort((a, b) => (b.width || 0) - (a.width || 0))[0].url;
}

async function embed(type, id) {
    const r = await fetch(`https://open.spotify.com/embed/${type}/${id}`, {
        headers: { 'User-Agent': UA }
    });
    if (!r.ok) throw new Error(`HTTP ${r.status} dari spotify embed`);
    const html = await r.text();
    const m = html.match(/__NEXT_DATA__[^>]*>([\s\S]*?)<\/script>/);
    if (!m) throw new Error('data embed tidak ditemukan');
    const d = JSON.parse(m[1]);
    return {
        entity: d.props.pageProps.state.data.entity,
        token: (html.match(/"accessToken":"([^"]+)"/) || [])[1] || ''
    };
}

function normalizeCookie(raw) {
    const v = String(raw || '').trim();
    if (!v) return '';
    try {
        const arr = JSON.parse(v);
        if (Array.isArray(arr)) {
            const c = arr.find(x => x && x.name === 'sp_dc');
            if (c && c.value) return `sp_dc=${c.value}`;
        }
    } catch (_) {}
    const m = v.match(/sp_dc=([^;\s]+)/);
    if (m) return `sp_dc=${m[1]}`;
    return `sp_dc=${v}`;
}

function totpCode(ver, serverTime) {
    const key = Buffer.from(TOTP_CIPHERS[ver].map((e, t) => e ^ ((t % 33) + 9)).join(''), 'utf8');
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(Math.floor(serverTime / 30)));
    const h = crypto.createHmac('sha1', key).update(counter).digest();
    const o = h[h.length - 1] & 15;
    const code = ((h[o] & 127) << 24) | ((h[o + 1] & 255) << 16) | ((h[o + 2] & 255) << 8) | (h[o + 3] & 255);
    return String(code % 1000000).padStart(6, '0');
}

async function cookieToken(rawCookie) {
    const cookie = normalizeCookie(rawCookie || process.env.SPOTIFY_COOKIE || DEFAULT_SP_DC);
    if (!cookie) return '';

    let serverTime = Math.floor(Date.now() / 1000);
    try {
        const hr = await fetch('https://open.spotify.com/', {
            method: 'HEAD',
            headers: { 'User-Agent': UA }
        });
        const d = hr.headers.get('date');
        if (d) serverTime = Math.floor(Date.parse(d) / 1000);
    } catch (_) {}

    const versions = Object.keys(TOTP_CIPHERS).map(Number).sort((a, b) => b - a);
    for (const ver of versions) {
        for (const reason of ['transport', 'init']) {
            const otp = totpCode(ver, serverTime);
            const qs = new URLSearchParams({
                reason,
                productType: 'web-player',
                totp: otp,
                totpServer: otp,
                totpVer: String(ver)
            });
            try {
                const r = await fetch(`https://open.spotify.com/api/token?${qs}`, {
                    headers: {
                        'User-Agent': UA,
                        Cookie: cookie,
                        Accept: 'application/json',
                        Referer: 'https://open.spotify.com/',
                        'App-Platform': 'WebPlayer'
                    }
                });
                const txt = await r.text();
                const m = txt.match(/"accessToken"\s*:\s*"([^"]+)"/);
                if (r.ok && m && !/"isAnonymous"\s*:\s*true/.test(txt)) return m[1];
            } catch (_) {}
        }
    }
    throw new Error('gagal ambil access token spotify dari cookie, cookie mungkin kedaluwarsa');
}

async function resolveToken(opts = {}) {
    if (opts.token) return opts.token;
    if (process.env.SPOTIFY_TOKEN) return process.env.SPOTIFY_TOKEN;
    try {
        return await cookieToken(opts.cookie);
    } catch (err) {
        if (opts.cookie || process.env.SPOTIFY_COOKIE) throw err;
        return '';
    }
}

async function guestToken() {
    const { token } = await embed('track', '4cOdK2wGLETKBW3PvgPWqT');
    if (!token) throw new Error('token guest spotify tidak ditemukan di embed');
    return token;
}

async function refreshSearchHash() {
    const page = await fetch('https://open.spotify.com/search/spotify', { headers: { 'User-Agent': UA } });
    if (!page.ok) throw new Error(`HTTP ${page.status} dari spotify web player`);
    const html = await page.text();
    const bundle = (html.match(/https:\/\/open\.spotifycdn\.com\/cdn\/build\/web-player\/web-player\.[^"]+\.js/) || [])[0];
    if (!bundle) throw new Error('bundle web player spotify tidak ditemukan');

    const mainJs = await (await fetch(bundle, { headers: { 'User-Agent': UA } })).text();
    const seg = mainJs.slice(mainJs.indexOf('u.u='));
    const nameMatch = seg.match(/(\d+):"xpui-routes-search"/);
    if (!nameMatch) throw new Error('chunk search spotify tidak ditemukan');

    const hashMatch = seg.match(new RegExp(`${nameMatch[1]}:"([a-f0-9]{8})"`, 'g'));
    const fileHash = hashMatch && hashMatch.map(x => x.match(/"([a-f0-9]{8})"/)[1]).find(h => h !== 'xpui-rou');
    if (!fileHash) throw new Error('hash chunk search spotify tidak ditemukan');

    const chunk = await (await fetch(`https://open.spotifycdn.com/cdn/build/web-player/xpui-routes-search.${fileHash}.js`, {
        headers: { 'User-Agent': UA }
    })).text();
    const op = chunk.match(/"searchDesktop","query","([a-f0-9]{64})"/);
    if (!op) throw new Error('hash query searchDesktop tidak ditemukan');

    SEARCH_HASH = op[1];
    return SEARCH_HASH;
}

async function pathfinderSearch(query, token) {
    const variables = {
        searchTerm: query,
        offset: 0,
        limit: 10,
        numberOfTopResults: 5,
        includeAudiobooks: true,
        includeArtistHasConcertsField: false,
        includePreReleases: true,
        includeLocalConcertsField: false,
        includeAuthors: false
    };
    const extensions = { persistedQuery: { version: 1, sha256Hash: SEARCH_HASH } };
    const url = 'https://api-partner.spotify.com/pathfinder/v1/query?' + new URLSearchParams({
        operationName: 'searchDesktop',
        variables: JSON.stringify(variables),
        extensions: JSON.stringify(extensions)
    });
    const r = await fetch(url, {
        headers: {
            'User-Agent': UA,
            Authorization: `Bearer ${token}`,
            'app-platform': 'WebPlayer'
        }
    });
    const txt = await r.text();
    let d = null;
    try { d = JSON.parse(txt); } catch (_) {}
    return { status: r.status, data: d, raw: txt };
}

async function search(query, opts) {
    _ck();
    const start = Date.now();
    if (!query) throw new Error('query kosong');

    const token = (await resolveToken(opts)) || await guestToken();
    let res = await pathfinderSearch(query, token);
    if (res.status >= 400 || (res.data && res.data.errors)) {
        try {
            await refreshSearchHash();
            res = await pathfinderSearch(query, token);
        } catch (_) {}
    }

    if (res.status === 429) throw new Error('search spotify kena limit (HTTP 429), coba lagi nanti');
    if (res.status !== 200 || !res.data || !res.data.data || !res.data.data.searchV2) {
        throw new Error(`search spotify gagal (HTTP ${res.status})`);
    }

    const s = res.data.data.searchV2;
    const tracks = ((s.tracksV2 && s.tracksV2.items) || []).map(x => x && x.item && x.item.data).filter(Boolean).map(t => ({
        id: t.id || uriId(t.uri),
        title: t.name,
        artist: ((t.artists && t.artists.items) || []).map(a => a.profile && a.profile.name).filter(Boolean).join(', '),
        album: t.albumOfTrack && t.albumOfTrack.name,
        albumId: uriId(t.albumOfTrack && t.albumOfTrack.uri),
        duration_ms: t.duration && t.duration.totalMilliseconds,
        explicit: !!(t.contentRating && t.contentRating.label && t.contentRating.label !== 'NONE'),
        cover: bestImg(t.albumOfTrack && t.albumOfTrack.coverArt && t.albumOfTrack.coverArt.sources),
        url: `https://open.spotify.com/track/${t.id || uriId(t.uri)}`
    }));

    const artists = ((s.artists && s.artists.items) || []).map(x => x && x.data).filter(Boolean).map(a => ({
        id: uriId(a.uri),
        name: a.profile && a.profile.name,
        verified: !!(a.onPlatformReputationTrait && a.onPlatformReputationTrait.verification && a.onPlatformReputationTrait.verification.isVerified),
        image: bestImg(a.visuals && a.visuals.avatarImage && a.visuals.avatarImage.sources),
        url: `https://open.spotify.com/artist/${uriId(a.uri)}`
    }));

    const albums = ((s.albumsV2 && s.albumsV2.items) || []).map(x => x && x.data).filter(Boolean).map(a => ({
        id: uriId(a.uri),
        title: a.name,
        artist: ((a.artists && a.artists.items) || []).map(x => x.profile && x.profile.name).filter(Boolean).join(', '),
        year: a.date && a.date.year,
        type: a.type,
        cover: bestImg(a.coverArt && a.coverArt.sources),
        url: `https://open.spotify.com/album/${uriId(a.uri)}`
    }));

    const playlists = ((s.playlists && s.playlists.items) || []).map(x => x && x.data).filter(Boolean).map(p => ({
        id: uriId(p.uri),
        title: p.name,
        owner: p.ownerV2 && p.ownerV2.data && p.ownerV2.data.name,
        description: p.description || null,
        cover: bestImg(p.images && p.images.items && p.images.items[0] && p.images.items[0].sources),
        url: `https://open.spotify.com/playlist/${uriId(p.uri)}`
    }));

    const podcasts = ((s.podcasts && s.podcasts.items) || []).map(x => x && x.data).filter(Boolean).map(p => ({
        id: uriId(p.uri),
        title: p.name,
        publisher: (p.publisher && p.publisher.name) || null,
        cover: bestImg(p.coverArt && p.coverArt.sources),
        url: `https://open.spotify.com/show/${uriId(p.uri)}`
    }));

    const episodes = ((s.episodes && s.episodes.items) || []).map(x => x && x.data).filter(Boolean).map(e => ({
        id: uriId(e.uri),
        title: e.name,
        duration_ms: e.duration && e.duration.totalMilliseconds,
        url: `https://open.spotify.com/episode/${uriId(e.uri)}`
    }));

    return wrap(start, { query, tracks, artists, albums, playlists, podcasts, episodes });
}

async function detailEmbed(input) {
    _ck();
    const start = Date.now();
    const p = parseId(input);
    if (!p) throw new Error('url/id spotify tidak valid');
    const { entity: e } = await embed(p.type, p.id);
    return wrap(start, {
        type: p.type,
        id: p.id,
        title: e.title || e.name,
        artists: (e.artists || []).map(a => a.name),
        duration_ms: e.duration || null,
        releaseDate: e.releaseDate && e.releaseDate.isoString,
        explicit: !!e.isExplicit,
        preview: (e.audioPreview && e.audioPreview.url) || null,
        cover: e.visualIdentity && e.visualIdentity.image && e.visualIdentity.image[0] && e.visualIdentity.image[0].url,
        url: `https://open.spotify.com/${p.type}/${p.id}`,
        trackList: (e.trackList || []).map(t => ({ title: t.title, artist: t.subtitle, duration_ms: t.duration, uri: t.uri }))
    });
}

async function lyrics(input, opts) {
    _ck();
    const start = Date.now();
    const p = parseId(input);
    if (!p || p.type !== 'track') throw new Error('lyrics butuh url/id track spotify');

    if (typeof opts === 'string') opts = { token: opts };
    const token = await resolveToken(opts);
    const { entity: e, token: guest } = await embed('track', p.id);

    const r = await fetch(`https://spclient.wg.spotify.com/color-lyrics/v2/track/${p.id}?format=json&vocalRemoval=false&market=from_token`, {
        headers: {
            'User-Agent': UA,
            Authorization: `Bearer ${token || guest}`,
            'app-platform': 'WebPlayer',
            Accept: 'application/json'
        }
    });
    if (!r.ok) {
        if (!token) {
            throw new Error(`lyrics spotify terkunci untuk guest (HTTP ${r.status}), butuh cookie/token akun spotify lewat env SPOTIFY_COOKIE/SPOTIFY_TOKEN atau argumen --cookie=<sp_dc>/--token=<token>`);
        }
        throw new Error(`lyrics spotify gagal (HTTP ${r.status}), token SPOTIFY_TOKEN mungkin kedaluwarsa atau akunnya tidak bisa akses lyrics`);
    }

    const d = await r.json();
    const fmtTs = ms => {
        ms = Number(ms) || 0;
        const m = Math.floor(ms / 60000);
        const sec = Math.floor((ms % 60000) / 1000);
        const mmm = ms % 1000;
        return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(mmm).padStart(3, '0')}`;
    };

    const lines = ((d.lyrics && d.lyrics.lines) || []).map(l => ({
        startTimeMs: Number(l.startTimeMs),
        endTimeMs: Number(l.endTimeMs || 0) || null,
        timestamp: fmtTs(l.startTimeMs),
        words: l.words,
        syllables: l.syllables || null
    }));

    return wrap(start, {
        id: p.id,
        title: e.title,
        artists: (e.artists || []).map(a => a.name),
        syncType: (d.lyrics && d.lyrics.syncType) || null,
        lines,
        plainLyrics: lines.map(l => l.words).join('\n'),
        lrc: lines.map(l => `[${l.timestamp.slice(0, 8)}]${l.words}`).join('\n'),
        language: (d.lyrics && d.lyrics.language) || null,
        provider: (d.lyrics && d.lyrics.providerDisplayName) || null
    });
}

async function preview(input) {
    _ck();
    const start = Date.now();
    const p = parseId(input);
    if (!p || p.type !== 'track') throw new Error('butuh url/id track spotify');
    const { entity: e } = await embed('track', p.id);
    if (!e.audioPreview || !e.audioPreview.url) throw new Error('preview spotify tidak tersedia untuk track ini');

    return wrap(start, {
        id: p.id,
        title: e.title,
        artist: (e.artists || []).map(a => a.name).join(', '),
        preview: e.audioPreview.url,
        note: 'preview resmi 30 detik dari spotify, full pakai download'
    });
}

function spotidownSanitize(msg) {
    return String(msg || '').replace(/([a-z][a-z0-9+.-]*:\/\/)[^/@\s]+@/gi, '$1***@');
}

function createSpotiJar() {
    const cookies = new Map();
    return {
        save(setCookies) {
            for (const raw of (setCookies || [])) {
                const kv = String(raw).split(';')[0];
                const idx = kv.indexOf('=');
                if (idx > 0) cookies.set(kv.slice(0, idx).trim(), kv.slice(idx + 1).trim());
            }
        },
        header() {
            return Array.from(cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
        }
    };
}

function createSpotiSession(proxyUrl) {
    let agent = null;
    if (proxyUrl) {
        try {
            agent = proxyUrl.startsWith('socks')
                ? new (require('socks-proxy-agent').SocksProxyAgent)(proxyUrl)
                : new (require('https-proxy-agent').HttpsProxyAgent)(proxyUrl);
        } catch (_) {
            throw new Error('modul proxy tidak tersedia, install dulu: npm i axios https-proxy-agent socks-proxy-agent');
        }
    }
    return { jar: createSpotiJar(), agent, proxyUrl: proxyUrl || null };
}

function spotidownHeaders(session) {
    const headers = {
        'User-Agent': UA,
        Referer: SPOTIDOWN_REFERER,
        Origin: SPOTIDOWN_BASE,
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9'
    };
    const cookieStr = session && session.jar ? session.jar.header() : '';
    if (cookieStr) headers.Cookie = cookieStr;
    return headers;
}

function isSpotiRateLimited(status, json) {
    if (status === 403 || status === 429) return true;
    if (!json) return false;
    if (json.turnstile || json.retry_after) return true;
    const msg = String(json.message || '').toLowerCase();
    return msg.includes('verification failed') || msg.includes('too many') || msg.includes('rate limit');
}

function spotiShuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

async function fetchIkyyProxies() {
    try {
        const r = await fetch(IKYY_PROXY_URL, { signal: AbortSignal.timeout(6000) });
        if (!r.ok) return [];
        const txt = await r.text();
        let raw;
        try { raw = JSON.parse(txt); } catch (_) { raw = txt.split(/\r?\n/); }
        if (!Array.isArray(raw)) raw = String(raw || '').split(/\r?\n/);

        const out = [];
        for (const item of raw) {
            const parts = String(item).trim().split(':');
            if (parts.length === 4) out.push(`http://${parts[2]}:${parts[3]}@${parts[0]}:${parts[1]}`);
            else if (parts.length === 2) out.push(`http://${parts[0]}:${parts[1]}`);
        }
        return spotiShuffle(out).slice(0, 12);
    } catch (_) {
        return [];
    }
}

async function fetchProxyscrapeProxies() {
    try {
        const r = await fetch(PROXYSCRAPE_URL, { signal: AbortSignal.timeout(6000) });
        if (!r.ok) return [];
        const lines = (await r.text()).split(/\r?\n/).map(s => s.trim()).filter(s => s.startsWith('socks5://'));
        return spotiShuffle(lines).slice(0, 12);
    } catch (_) {
        return [];
    }
}

async function spotidownPostJson(url, formData, session) {
    let axios = null;
    try { axios = require('axios'); } catch (_) {}

    if (axios) {
        const config = { headers: spotidownHeaders(session), timeout: 12000, validateStatus: () => true };
        if (session && session.agent) {
            config.httpsAgent = session.agent;
            config.httpAgent = session.agent;
        }
        const res = await axios.post(url, formData, config);
        if (session && session.jar) session.jar.save(res.headers && res.headers['set-cookie']);
        return { status: res.status, data: res.data };
    }

    if (session && session.agent) {
        throw new Error('modul axios tidak tersedia untuk jalur proxy, install dulu: npm i axios https-proxy-agent socks-proxy-agent');
    }

    let r;
    try {
        r = await fetch(url, {
            method: 'POST',
            headers: spotidownHeaders(session),
            body: formData,
            signal: AbortSignal.timeout(15000)
        });
    } catch (e) {
        throw new Error(`gagal konek ke spotidown (${spotidownSanitize(e.message)}), coba lagi nanti`);
    }

    if (session && session.jar) session.jar.save(r.headers.getSetCookie ? r.headers.getSetCookie() : []);
    const txt = await r.text();
    let data = null;
    try { data = JSON.parse(txt); } catch (_) { data = txt; }
    return { status: r.status, data };
}

async function spotidownApiRequest(endpoint, params, session, includeMessages) {
    _ck();
    const tokenForm = new FormData();
    for (const [k, v] of Object.entries(params)) tokenForm.append(k, v);
    tokenForm.set('lang', 'en');
    if (includeMessages) tokenForm.set('include_messages', '1');

    const tokenRes = await spotidownPostJson(`${SPOTIDOWN_BASE}${endpoint}/token`, tokenForm, session);
    const tokenJson = tokenRes.data && typeof tokenRes.data === 'object' ? tokenRes.data : null;

    if (isSpotiRateLimited(tokenRes.status, tokenJson)) {
        const err = new Error(spotidownSanitize((tokenJson && tokenJson.message) || `terkena rate limit / turnstile spotidown (HTTP ${tokenRes.status})`));
        err.isRateLimit = true;
        throw err;
    }
    if (!tokenJson || typeof tokenJson.error !== 'boolean') {
        const err = new Error(`respon token ${endpoint} spotidown tidak valid (HTTP ${tokenRes.status})`);
        err.isRetryable = tokenRes.status >= 400;
        throw err;
    }
    if (tokenJson.error) throw new Error(spotidownSanitize(tokenJson.message || `gagal mendapatkan token ${endpoint} spotidown`));
    if (!tokenJson.token) throw new Error(`token kosong dari ${endpoint}/token spotidown`);

    const actionForm = new FormData();
    for (const [k, v] of Object.entries(params)) actionForm.append(k, v);
    actionForm.set('lang', 'en');
    actionForm.set('request_token', tokenJson.token);

    const actionRes = await spotidownPostJson(`${SPOTIDOWN_BASE}${endpoint}`, actionForm, session);
    const actionJson = actionRes.data && typeof actionRes.data === 'object' ? actionRes.data : null;

    if (isSpotiRateLimited(actionRes.status, actionJson)) {
        const err = new Error(spotidownSanitize((actionJson && actionJson.message) || `terkena rate limit / turnstile spotidown (HTTP ${actionRes.status})`));
        err.isRateLimit = true;
        throw err;
    }
    if (!actionJson || typeof actionJson.error !== 'boolean') {
        const err = new Error(`respon ${endpoint} spotidown tidak valid (HTTP ${actionRes.status})`);
        err.isRetryable = actionRes.status >= 400;
        throw err;
    }
    if (actionJson.error) throw new Error(spotidownSanitize(actionJson.message || `permintaan ${endpoint} spotidown gagal`));
    return actionJson;
}

async function trySpotiProxyTier(proxies, query, fallbackErr) {
    const sessions = [];
    for (const proxyUrl of proxies) {
        try { sessions.push(createSpotiSession(proxyUrl)); } catch (_) {}
    }
    if (!sessions.length) return { error: fallbackErr };

    const destroyOthers = winner => {
        for (const s of sessions) {
            if (s !== winner && s.agent && s.agent.destroy) {
                try { s.agent.destroy(); } catch (_) {}
            }
        }
    };

    const attempts = sessions.map(session => (async () => {
        let timer;
        const deadline = new Promise((_, rej) => {
            timer = setTimeout(() => {
                const e = new Error('proxy spotidown timeout');
                e.isRetryable = true;
                rej(e);
            }, 30000);
            if (timer.unref) timer.unref();
        });
        try {
            const res = await Promise.race([spotidownApiRequest('/action', { url: query }, session, true), deadline]);
            return { res, session };
        } finally {
            clearTimeout(timer);
        }
    })());

    try {
        const winner = await Promise.any(attempts);
        destroyOthers(winner.session);
        return winner;
    } catch (e) {
        destroyOthers(null);
        const errs = (e && e.errors) || [];
        return { error: errs.length ? errs[errs.length - 1] : fallbackErr };
    }
}

async function runSpotiActionWithProxyFallback(query) {
    const session = createSpotiSession(null);
    try {
        const res = await spotidownApiRequest('/action', { url: query }, session, true);
        return { res, session };
    } catch (err) {
        const shouldRetry = err.isRateLimit || /ECONN|ETIMEDOUT|timeout|socket/i.test(err.message);
        if (!shouldRetry) throw err;

        let lastErr = err;
        const ikyyProxies = await fetchIkyyProxies();
        if (ikyyProxies.length) {
            const r1 = await trySpotiProxyTier(ikyyProxies, query, lastErr);
            if (r1.res) return r1;
            lastErr = r1.error || lastErr;
        }
        const psProxies = await fetchProxyscrapeProxies();
        if (psProxies.length) {
            const r2 = await trySpotiProxyTier(psProxies, query, lastErr);
            if (r2.res) return r2;
            lastErr = r2.error || lastErr;
        }
        throw new Error(`spotidown menolak dari IP ini dan rotasi proxy juga belum lolos (${spotidownSanitize(lastErr.message)}), coba lagi nanti`);
    }
}

function extractSpotiForms(html) {
    const forms = [];
    const blocks = [...String(html || '').matchAll(/<form name="submitspurl"[\s\S]*?<\/form>/g)].map(m => m[0]);
    for (const block of blocks) {
        const inputs = {};
        for (const m of block.matchAll(/<input[^>]*>/g)) {
            const tag = m[0];
            const name = (tag.match(/name="([^"]*)"/) || [])[1];
            const value = (tag.match(/value="([^"]*)"/) || [])[1] || '';
            if (name) inputs[name] = value;
        }
        if (inputs.data && inputs.token) {
            let meta = {};
            try { meta = JSON.parse(Buffer.from(inputs.data, 'base64').toString('utf8')); } catch (_) {}
            forms.push({ inputs, meta });
        }
    }
    return forms;
}

async function spotidownTrack(res, session) {
    const forms = extractSpotiForms(res.data);
    if (!forms.length) throw new Error('track tidak ditemukan di spotidown');

    const f = forms[0];
    const j2 = await spotidownApiRequest('/action/track', f.inputs, session);
    if (j2.data && typeof j2.data === 'object' && j2.data.url) {
        return { meta: f.meta, mp3: j2.data.url, cover: f.meta.cover || null };
    }

    const links = [...String(j2.data || '').matchAll(/<a[^>]+href="(https?:[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    let mp3 = null;
    let cover = null;
    for (const [, href, text] of links) {
        const t = text.replace(/<[^>]+>/g, '').toLowerCase();
        if (!mp3 && (t.includes('mp3') || href.includes('rapid.spotidown.app'))) mp3 = href;
        else if (!cover && t.includes('cover')) cover = href;
    }
    return { meta: f.meta, mp3, cover };
}

async function spotidown(url) {
    const { res, session } = await runSpotiActionWithProxyFallback(url);
    try {
        return await spotidownTrack(res, session);
    } finally {
        if (session && session.agent && session.agent.destroy) {
            try { session.agent.destroy(); } catch (_) {}
        }
    }
}

async function download(input) {
    _ck();
    const start = Date.now();
    const p = parseId(input);
    const url = p ? `https://open.spotify.com/${p.type}/${p.id}` : input;
    const r = await spotidown(url);
    if (!r.mp3) throw new Error('link mp3 tidak ditemukan');

    return wrap(start, {
        title: r.meta.name || null,
        artist: r.meta.artist || null,
        album: r.meta.album || null,
        duration: r.meta.duration || null,
        cover: r.meta.cover || r.cover,
        download_mp3: r.mp3,
        download_cover: r.cover
    });
}

async function appinfo() {
    _ck();
    const start = Date.now();
    return wrap(start, {
        app: 'Spotify: Music and Podcasts',
        package: 'com.spotify.music',
        version: '9.2.10.3040',
        versionCode: '149705504',
        minSdk: 24,
        targetSdk: 37,
        site: 'https://open.spotify.com'
    });
}

async function pf(op, variables, opts) {
    _ck();
    const token = (await resolveToken(opts)) || await guestToken();
    const url = 'https://api-partner.spotify.com/pathfinder/v1/query?' + new URLSearchParams({
        operationName: op,
        variables: JSON.stringify(variables),
        extensions: JSON.stringify({ persistedQuery: { version: 1, sha256Hash: PF_HASH[op] } })
    });
    const r = await fetch(url, {
        headers: {
            'User-Agent': UA,
            Authorization: `Bearer ${token}`,
            'app-platform': 'WebPlayer'
        }
    });
    const txt = await r.text();
    let d = null;
    try { d = JSON.parse(txt); } catch (_) {}
    if (!r.ok || !d || d.errors) {
        throw new Error(`pathfinder ${op} gagal (HTTP ${r.status}) ${JSON.stringify((d && d.errors) || '').slice(0, 300)}`);
    }
    return d.data;
}

function pfTrack(t) {
    if (!t) return null;
    const a = [
        ...((t.firstArtist && t.firstArtist.items) || []),
        ...((t.otherArtists && t.otherArtists.items) || []),
        ...((t.artists && t.artists.items) || [])
    ];
    return {
        id: t.id || uriId(t.uri),
        title: t.name,
        artist: a.map(x => (x.profile && x.profile.name) || x.name || (x.data && x.data.profile && x.data.profile.name)).filter(Boolean).join(', '),
        album: t.albumOfTrack && t.albumOfTrack.name,
        albumId: uriId(t.albumOfTrack && t.albumOfTrack.uri),
        duration_ms: t.duration && t.duration.totalMilliseconds,
        explicit: !!(t.contentRating && t.contentRating.label && t.contentRating.label !== 'NONE'),
        playcount: t.playcount ? Number(t.playcount) : null,
        cover: bestImg(t.albumOfTrack && t.albumOfTrack.coverArt && t.albumOfTrack.coverArt.sources),
        url: `https://open.spotify.com/track/${t.id || uriId(t.uri)}`
    };
}

function pfAlbum(a) {
    if (!a) return null;
    return {
        id: a.id || uriId(a.uri),
        title: a.name,
        type: a.type,
        artist: ((a.artists && a.artists.items) || []).map(x => x.profile && x.profile.name).filter(Boolean).join(', '),
        releaseDate: a.date && a.date.isoString,
        year: a.date && a.date.year,
        label: a.label,
        cover: bestImg(a.coverArt && a.coverArt.sources),
        url: `https://open.spotify.com/album/${a.id || uriId(a.uri)}`
    };
}

function pfArtist(a) {
    if (!a) return null;
    return {
        id: a.id || uriId(a.uri),
        name: a.profile && a.profile.name,
        verified: !!(a.onPlatformReputationTrait && a.onPlatformReputationTrait.verification && a.onPlatformReputationTrait.verification.isVerified),
        monthlyListeners: a.stats && a.stats.monthlyListeners,
        followers: a.stats && a.stats.followers,
        worldRank: a.stats && a.stats.worldRank,
        image: bestImg(a.visuals && a.visuals.avatarImage && a.visuals.avatarImage.sources),
        url: `https://open.spotify.com/artist/${a.id || uriId(a.uri)}`
    };
}

async function api(path, opts) {
    _ck();
    const token = (await resolveToken(opts)) || await guestToken();
    const r = await fetch(`https://api.spotify.com/v1${path}`, {
        headers: {
            'User-Agent': UA,
            Authorization: `Bearer ${token}`,
            Accept: 'application/json'
        }
    });
    const txt = await r.text();
    let d = null;
    try { d = JSON.parse(txt); } catch (_) {}
    if (!r.ok) throw new Error(`spotify api gagal (HTTP ${r.status}) ${(d && d.error && d.error.message) || ''}`);
    return d;
}

function fmtTrack(t) {
    if (!t) return null;
    return {
        id: t.id,
        title: t.name,
        artist: (t.artists || []).map(a => a.name).join(', '),
        artists: (t.artists || []).map(a => ({ id: a.id, name: a.name, url: a.external_urls && a.external_urls.spotify })),
        album: t.album && t.album.name,
        albumId: t.album && t.album.id,
        duration_ms: t.duration_ms,
        explicit: !!t.explicit,
        popularity: t.popularity,
        preview: t.preview_url || null,
        cover: bestImg(t.album && t.album.images),
        releaseDate: t.album && t.album.release_date,
        url: t.external_urls && t.external_urls.spotify
    };
}

function fmtAlbum(a) {
    return {
        id: a.id,
        title: a.name,
        type: a.album_type,
        artist: (a.artists || []).map(x => x.name).join(', '),
        releaseDate: a.release_date,
        totalTracks: a.total_tracks,
        cover: bestImg(a.images),
        url: a.external_urls && a.external_urls.spotify
    };
}

function fmtPlaylist(p) {
    return {
        id: p.id,
        title: p.name,
        description: p.description || null,
        owner: p.owner && p.owner.display_name,
        totalTracks: p.tracks && p.tracks.total,
        cover: bestImg(p.images),
        url: p.external_urls && p.external_urls.spotify
    };
}

async function detail(input, opts) {
    _ck();
    const start = Date.now();
    const p = parseId(input);
    if (!p) throw new Error('url/id spotify tidak valid');
    const uri = `spotify:${p.type}:${p.id}`;

    if (p.type === 'track') {
        const d = await pf('getTrack', { uri }, opts);
        const t = d.trackUnion;
        return wrap(start, {
            type: p.type,
            ...pfTrack(t),
            releaseDate: t.albumOfTrack && t.albumOfTrack.date && t.albumOfTrack.date.isoString
        });
    }
    if (p.type === 'album') {
        const d = await pf('getAlbum', { uri, locale: '', offset: 0, limit: 50 }, opts);
        const a = d.albumUnion;
        const tracks = (((a.tracksV2 || a.tracks) && (a.tracksV2 || a.tracks).items) || []).map(x => pfTrack(x.track || x)).filter(Boolean);
        return wrap(start, {
            type: p.type,
            ...pfAlbum(a),
            totalTracks: a.tracksV2 && a.tracksV2.totalCount,
            tracks
        });
    }
    if (p.type === 'artist') {
        const d = await pf('queryArtistOverview', { uri, locale: '', includePrerelease: true }, opts);
        const a = d.artistUnion;
        const top = (((a.discography && a.discography.topTracks && a.discography.topTracks.items) || []).map(x => pfTrack(x.track || x))).filter(Boolean);
        const albums = (((a.discography && a.discography.albums && a.discography.albums.items) || []).flatMap(x => (x.releases && x.releases.items) || []).map(pfAlbum)).filter(Boolean);
        return wrap(start, {
            type: p.type,
            ...pfArtist(a),
            biography: (a.profile && a.profile.biography && a.profile.biography.text) || null,
            topTracks: top,
            albums
        });
    }
    if (p.type === 'playlist') {
        const d = await pf('fetchPlaylist', { uri, offset: 0, limit: 100, enableWatchFeedEntrypoint: false }, opts);
        const pl = d.playlistV2;
        const tracks = (((pl.content && pl.content.items) || []).map(x => x.itemV2 && x.itemV2.data ? { addedAt: x.addedAt && x.addedAt.isoString, ...pfTrack(x.itemV2.data) } : null)).filter(Boolean);
        return wrap(start, {
            type: p.type,
            id: p.id,
            title: pl.name,
            description: pl.description || null,
            owner: pl.ownerV2 && pl.ownerV2.data && pl.ownerV2.data.name,
            followers: pl.followers,
            totalTracks: pl.content && pl.content.totalCount,
            cover: bestImg(pl.images && pl.images.items && pl.images.items[0] && pl.images.items[0].sources),
            url: `https://open.spotify.com/playlist/${p.id}`,
            tracks
        });
    }
    if (p.type === 'show') {
        const d = await pf('queryShowMetadataV2', { uri }, opts);
        const sh = d.podcastUnionV2;
        let eps = [];
        try {
            const e = await pf('queryPodcastEpisodes', { uri, offset: 0, limit: 50 }, opts);
            eps = (((e.podcastUnionV2 && e.podcastUnionV2.episodesV2 && e.podcastUnionV2.episodesV2.items) || []).map(x => {
                const ep = x.entity && x.entity.data;
                if (!ep) return null;
                const eid = ep.id || uriId(x.entity._uri);
                return {
                    id: eid,
                    title: ep.name,
                    duration_ms: ep.duration && ep.duration.totalMilliseconds,
                    releaseDate: ep.releaseDate && ep.releaseDate.isoString,
                    preview: ep.audio && ep.audio.items && ep.audio.items[0] && ep.audio.items[0].url,
                    url: `https://open.spotify.com/episode/${eid}`
                };
            })).filter(Boolean);
        } catch (_) {}
        return wrap(start, {
            type: p.type,
            id: p.id,
            title: sh.name,
            publisher: sh.publisher && sh.publisher.name,
            description: sh.description,
            cover: bestImg(sh.coverArt && sh.coverArt.sources),
            url: `https://open.spotify.com/show/${p.id}`,
            episodes: eps
        });
    }
    if (p.type === 'episode') {
        const d = await pf('getEpisodeOrChapter', { uri }, opts);
        const e = d.episodeUnionV2;
        return wrap(start, {
            type: p.type,
            id: p.id,
            title: e.name,
            description: e.description,
            duration_ms: e.duration && e.duration.totalMilliseconds,
            releaseDate: e.releaseDate && e.releaseDate.isoString,
            show: e.podcastV2 && e.podcastV2.data && e.podcastV2.data.name,
            cover: bestImg(e.coverArt && e.coverArt.sources),
            preview: e.audio && e.audio.items && e.audio.items[0] && e.audio.items[0].url,
            url: `https://open.spotify.com/episode/${p.id}`
        });
    }
    throw new Error('tipe tidak didukung');
}

async function artistTop(input, opts) {
    _ck();
    const start = Date.now();
    const p = parseId(input);
    const id = p ? p.id : input;
    const d = await pf('queryArtistOverview', { uri: `spotify:artist:${id}`, locale: '', includePrerelease: true }, opts);
    const a = d.artistUnion;
    return wrap(start, {
        artist: pfArtist(a),
        tracks: (((a.discography && a.discography.topTracks && a.discography.topTracks.items) || []).map(x => pfTrack(x.track || x))).filter(Boolean)
    });
}

async function artistAlbums(input, opts) {
    _ck();
    const start = Date.now();
    const p = parseId(input);
    const id = p ? p.id : input;
    const d = await pf('queryArtistDiscographyAll', { uri: `spotify:artist:${id}`, offset: 0, limit: 50 }, opts);
    const items = (((d.artistUnion && d.artistUnion.discography && d.artistUnion.discography.all && d.artistUnion.discography.all.items) || []).flatMap(x => (x.releases && x.releases.items) || []).map(pfAlbum)).filter(Boolean);
    return wrap(start, { artistId: id, albums: items });
}

async function artistRelated(input, opts) {
    _ck();
    const start = Date.now();
    const p = parseId(input);
    const id = p ? p.id : input;
    const d = await pf('queryArtistRelated', { uri: `spotify:artist:${id}` }, opts);
    return wrap(start, {
        artistId: id,
        artists: (((d.artistUnion && d.artistUnion.relatedContent && d.artistUnion.relatedContent.relatedArtists && d.artistUnion.relatedContent.relatedArtists.items) || []).map(pfArtist)).filter(Boolean)
    });
}

async function albumTracks(input, opts) {
    const pp = parseId(input);
    const r = await detail(pp ? `spotify:album:${pp.id}` : input, opts);
    r.id = r.id || (pp && pp.id);
    return { Creator: r.Creator, Saluran: r.Saluran, time: r.time, status: true, albumId: r.id, title: r.title, totalTracks: r.totalTracks, tracks: r.tracks };
}

async function playlistTracks(input, opts) {
    const pp = parseId(input);
    const r = await detail(pp ? `spotify:playlist:${pp.id}` : input, opts);
    r.id = r.id || (pp && pp.id);
    return { Creator: r.Creator, Saluran: r.Saluran, time: r.time, status: true, playlistId: r.id, title: r.title, totalTracks: r.totalTracks, tracks: r.tracks };
}

function pfItem(x) {
    const c = (x && x.content) || {};
    const d = c.data || c;
    const card = d && d.data && d.data.cardRepresentation;
    const uri = (x && x.uri) || d.uri || c.uri || null;
    const type = uri && uri.startsWith('spotify:') ? uri.split(':')[1] : null;
    const title = (card && card.title && card.title.transformedLabel) || d.name || (d.profile && d.profile.name) || (d.title && d.title.transformedLabel) || null;
    if (!uri || !title || type === 'link' || type === 'watch-feed' || type === 'xlink') return null;

    const attr = {};
    for (const a of (d.attributes || [])) attr[a.key] = a.value;
    const cover = bestImg(card && card.artwork && card.artwork.sources)
        || bestImg(d.coverArt && d.coverArt.sources)
        || bestImg(d.images && d.images.items && d.images.items[0] && d.images.items[0].sources)
        || bestImg(d.visuals && d.visuals.avatarImage && d.visuals.avatarImage.sources)
        || attr.image_url
        || null;

    const id = uriId(uri) || uri.split(':').pop();
    const item = {
        type,
        id,
        uri,
        title,
        cover,
        url: ['track', 'album', 'artist', 'playlist', 'episode', 'show'].includes(type) ? `https://open.spotify.com/${type}/${id}` : null
    };
    const artist = ((d.artists && d.artists.items) || []).map(a => a.profile && a.profile.name).filter(Boolean).join(', ');
    if (artist) item.artist = artist;
    if (d.description) item.description = d.description;
    if (d.albumType) item.albumType = d.albumType;
    if (d.ownerV2 && d.ownerV2.data && d.ownerV2.data.name) item.owner = d.ownerV2.data.name;
    if (d.publisher && d.publisher.name) item.publisher = d.publisher.name;
    if (d.content && d.content.totalCount != null) item.totalTracks = d.content.totalCount;
    if (d.duration && d.duration.totalMilliseconds) item.duration_ms = d.duration.totalMilliseconds;
    return item;
}

function collectSections(data) {
    const out = [];
    function walk(o, depth) {
        if (!o || depth > 8 || typeof o !== 'object') return;
        if (o.sectionItems && o.sectionItems.items) {
            const title = (o.data && o.data.title && o.data.title.transformedLabel) || null;
            const seen = new Set();
            const items = ((o.sectionItems && o.sectionItems.items) || []).map(pfItem).filter(i => i && !seen.has(i.uri) && seen.add(i.uri));
            if (title && items.length) out.push({ title, items });
        }
        for (const v of Object.values(o)) walk(v, depth + 1);
    }
    walk(data, 0);
    return out;
}

async function homeSections(opts) {
    const d = await pf('home', {
        timeZone: 'Asia/Jakarta',
        sp_t: '',
        country: 'ID',
        facet: '',
        sectionItemsLimit: 20,
        includeEpisodeContentRatingsV2: false,
        homeEndUserIntegration: 'INTEGRATION_WEB_PLAYER'
    }, opts);
    return {
        greeting: d.home && d.home.greeting && d.home.greeting.transformedLabel,
        sections: collectSections(d)
    };
}

async function home(opts) {
    _ck();
    const start = Date.now();
    return wrap(start, await homeSections(opts));
}

async function browseCards(opts) {
    const d = await pf('browseAll', {
        sectionPagination: { offset: 0, limit: 20 },
        pagePagination: { offset: 0, limit: 20 },
        browseEndUserIntegration: 'INTEGRATION_WEB_PLAYER'
    }, opts);
    const secs = collectSections(d);
    const seen = new Set();
    const cards = [];
    for (const sec of secs) {
        for (const i of sec.items) {
            if (!seen.has(i.uri) && seen.add(i.uri)) {
                cards.push({ id: i.id, name: i.title, icon: i.cover, uri: i.uri });
            }
        }
    }
    return cards;
}

async function browse(opts) {
    _ck();
    const start = Date.now();
    const cards = await browseCards(opts);
    return wrap(start, {
        sections: [{
            title: 'Browse all',
            items: cards.map(c => ({ type: 'page', id: c.id, uri: c.uri, title: c.name, cover: c.icon, url: null }))
        }]
    });
}

function dedupeItems(items) {
    const seen = new Set();
    return items.filter(i => i && !seen.has(i.uri) && seen.add(i.uri));
}

async function newReleases(opts) {
    _ck();
    const start = Date.now();
    try {
        const d = await api('/browse/new-releases?country=ID&limit=50', opts);
        return wrap(start, { albums: ((d.albums && d.albums.items) || []).map(fmtAlbum) });
    } catch (e) {
        const h = await homeSections(opts);
        const fresh = h.sections.filter(s => /new release/i.test(s.title)).flatMap(s => s.items);
        const albums = dedupeItems((fresh.length ? fresh : h.sections.flatMap(s => s.items)).filter(i => i.type === 'album'));
        return wrap(start, {
            source: 'pathfinder-home',
            note: `api browse spotify gagal (${e.message}), hasil dari section new releases di home spotify`,
            albums
        });
    }
}

async function featured(opts) {
    _ck();
    const start = Date.now();
    try {
        const d = await api('/browse/featured-playlists?country=ID&limit=50', opts);
        return wrap(start, { message: d.message, playlists: ((d.playlists && d.playlists.items) || []).map(fmtPlaylist) });
    } catch (e) {
        const h = await homeSections(opts);
        const picked = h.sections.filter(s => /featured|recommended|popular radio|charts/i.test(s.title)).flatMap(s => s.items);
        const playlists = dedupeItems((picked.length ? picked : h.sections.flatMap(s => s.items)).filter(i => i.type === 'playlist'));
        return wrap(start, {
            source: 'pathfinder-home',
            note: `api browse spotify gagal (${e.message}), hasil dari section featured/recommended di home spotify`,
            message: null,
            playlists
        });
    }
}

async function categories(opts) {
    _ck();
    const start = Date.now();
    try {
        const d = await api('/browse/categories?country=ID&locale=id_ID&limit=50', opts);
        return wrap(start, { categories: ((d.categories && d.categories.items) || []).map(c => ({ id: c.id, name: c.name, icon: bestImg(c.icons) })) });
    } catch (e) {
        const cards = await browseCards(opts);
        return wrap(start, {
            source: 'pathfinder-browse',
            note: `api browse spotify gagal (${e.message}), hasil dari halaman browse spotify`,
            categories: cards
        });
    }
}

async function category(cat, opts) {
    _ck();
    const start = Date.now();
    if (!cat) throw new Error('category id kosong');
    try {
        const d = await api(`/browse/categories/${encodeURIComponent(cat)}/playlists?country=ID&limit=50`, opts);
        return wrap(start, { category: cat, playlists: ((d.playlists && d.playlists.items) || []).filter(Boolean).map(fmtPlaylist) });
    } catch (e) {
        const cards = await browseCards(opts).catch(() => []);
        const slug = String(cat).toLowerCase().replace(/[^a-z0-9]+/g, '');
        const match = cards.find(c => c.id === cat || c.name.toLowerCase() === String(cat).toLowerCase() || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '') === slug);
        const query = match ? match.name : String(cat);
        const sr = await search(query, opts);
        return wrap(start, {
            source: 'pathfinder-browse+search',
            note: `api browse spotify gagal (${e.message}), playlist dari hasil search kategori ${query}`,
            category: cat,
            categoryName: match ? match.name : null,
            playlists: sr.playlists
        });
    }
}

async function genres(opts) {
    _ck();
    const start = Date.now();
    try {
        const d = await api('/recommendations/available-genre-seeds', opts);
        return wrap(start, { genres: d.genres || [] });
    } catch (e) {
        const cards = await browseCards(opts);
        const skip = /^(made for you|music|podcasts|audiobooks|charts|discover|trending|new releases|podcast new releases|video podcast|fresh finds|radar|equal|netflix|disney|spotify singles|2026 in .*)$/i;
        const list = cards.map(c => c.name).filter(n => !skip.test(n));
        return wrap(start, {
            source: 'pathfinder-browse',
            note: `api browse spotify gagal (${e.message}), genre dari halaman browse spotify`,
            genres: list
        });
    }
}

async function recommendations(input, opts) {
    _ck();
    const start = Date.now();
    const p = parseId(input);
    if (p && p.type === 'artist') {
        const rel = await artistRelated(input, opts);
        const tracks = [];
        for (const a of rel.artists.slice(0, 5)) {
            try {
                const t = await artistTop(a.id, opts);
                tracks.push(...t.tracks.slice(0, 5));
            } catch (_) {}
        }
        return wrap(start, { seed: input, artists: rel.artists, tracks });
    }
    if (p && p.type === 'track') {
        const det = await detail(input, opts);
        const sr = await search(det.artist, opts);
        const aid = sr.artists && sr.artists[0] && sr.artists[0].id;
        if (aid) return recommendations(`spotify:artist:${aid}`, opts);
    }
    const sr = await search(String(input || 'pop'), opts);
    return wrap(start, { seed: input, tracks: sr.tracks, artists: sr.artists, playlists: sr.playlists });
}

function printUsage() {
    console.log([
        'Usage:',
        ' node spotify.js search <query>',
        ' node spotify.js detail <url_atau_id>',
        ' node spotify.js artist-top <url_atau_id_artist>',
        ' node spotify.js artist-albums <url_atau_id_artist>',
        ' node spotify.js artist-related <url_atau_id_artist>',
        ' node spotify.js album-tracks <url_atau_id_album>',
        ' node spotify.js playlist-tracks <url_atau_id_playlist>',
        ' node spotify.js new-releases',
        ' node spotify.js featured',
        ' node spotify.js categories',
        ' node spotify.js category <category_id>',
        ' node spotify.js recommendations <url_atau_id_atau_genre>',
        ' node spotify.js genres',
        ' node spotify.js lyrics <url_atau_id_track>',
        ' node spotify.js search <query> --cookie=<sp_dc>',
        ' node spotify.js lyrics <url_atau_id_track> --cookie=<sp_dc>',
        ' node spotify.js lyrics <url_atau_id_track> --token=<token>',
        ' node spotify.js preview <url_atau_id_track>',
        ' node spotify.js download <url_atau_id_track>',
        ' node spotify.js appinfo'
    ].join('\n'));
}

async function main() {
    const [action, ...args] = process.argv.slice(2);
    const start = Date.now();
    try {
        const cookieArg = args.find(a => a.startsWith('--cookie='));
        const tokenArg = args.find(a => a.startsWith('--token='));
        const restArgs = args.filter(a => !a.startsWith('--cookie=') && !a.startsWith('--token='));
        const authOpts = {
            cookie: cookieArg ? cookieArg.slice(9) : '',
            token: tokenArg ? tokenArg.slice(8) : ''
        };

        let out;
        if (action === 'search' && restArgs.length) out = await search(restArgs.join(' '), authOpts);
        else if (action === 'detail' && restArgs.length) out = await detail(restArgs[0], authOpts);
        else if (action === 'artist-top' && restArgs.length) out = await artistTop(restArgs[0], authOpts);
        else if (action === 'artist-albums' && restArgs.length) out = await artistAlbums(restArgs[0], authOpts);
        else if (action === 'artist-related' && restArgs.length) out = await artistRelated(restArgs[0], authOpts);
        else if (action === 'album-tracks' && restArgs.length) out = await albumTracks(restArgs[0], authOpts);
        else if (action === 'playlist-tracks' && restArgs.length) out = await playlistTracks(restArgs[0], authOpts);
        else if (action === 'new-releases') out = await newReleases(authOpts);
        else if (action === 'featured') out = await featured(authOpts);
        else if (action === 'categories') out = await categories(authOpts);
        else if (action === 'category' && restArgs.length) out = await category(restArgs.join(' '), authOpts);
        else if (action === 'recommendations' && restArgs.length) out = await recommendations(restArgs.join(' '), authOpts);
        else if (action === 'genres') out = await genres(authOpts);
        else if (action === 'lyrics' && restArgs.length) out = await lyrics(restArgs.join(' '), authOpts);
        else if (action === 'download' && restArgs.length) out = await download(restArgs[0]);
        else if (action === 'preview' && restArgs.length) out = await preview(restArgs[0]);
        else if (action === 'appinfo') out = await appinfo();
        else {
            printUsage();
            process.exit(1);
        }

        console.log(JSON.stringify(out, null, 2));
        process.exit(0);
    } catch (err) {
        console.log(JSON.stringify({
            Creator: 'IzzXd',
            Saluran: SALURAN,
            time: `${Date.now() - start}ms`,
            status: false,
            error: err.message
        }, null, 2));
        process.exit(1);
    }
}

module.exports = {
    search,
    detail,
    detailEmbed,
    lyrics,
    preview,
    download,
    appinfo,
    artistTop,
    artistAlbums,
    artistRelated,
    albumTracks,
    playlistTracks,
    home,
    browse,
    newReleases,
    featured,
    categories,
    category,
    genres,
    recommendations
};

if (require.main === module) {
    main();
}
