/* StoryCraft Creatives — iPhone / iPad / browser platform layer.
   Gives the page the same claude.use('desktop') calls as the Mac app, backed by:
   - Google Drive (drive.file scope) for the shared "StoryCraft Creatives" folder,
     shown to the page at ~/Library/CloudStorage/GoogleDrive-web/My Drive/StoryCraft Creatives
   - IndexedDB on this device for everything else (the offline copy, previews, settings),
     so the page's own offline mode and change queue work unchanged.
   Also: Google sign-in, linking the Drive folder, the passkey (Face ID) lock, and a viewer for PDFs. */
(() => {
  'use strict';
  const CFG = window.SC_CONFIG || {};
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const CS = '~/Library/CloudStorage', GD = 'GoogleDrive-web', MY = 'My Drive', TOP = 'StoryCraft Creatives';
  const BASE = `${CS}/${GD}/${MY}`, DTOP = `${BASE}/${TOP}`;
  const FOLDER = 'application/vnd.google-apps.folder';
  const LSK = 'sc.web';
  const $ = s => document.querySelector(s);
  const store = (() => { try { return JSON.parse(localStorage.getItem(LSK) || '{}') } catch (e) { return {} } })();
  const save = () => { try { localStorage.setItem(LSK, JSON.stringify(store)) } catch (e) {} };

  /* ---------- bytes ---------- */
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s) };
  const unb64 = s => { const b = atob(String(s).replace(/[^A-Za-z0-9+/=]/g, '')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u };
  const toBytes = (d, e) => e === 'base64' ? unb64(d) : te.encode(String(d));
  const fromBytes = (u, e) => e === 'base64' ? b64(u) : td.decode(u);
  const b64url = u => b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64url = s => unb64(s.replace(/-/g, '+').replace(/_/g, '/'));
  const MIME = { pdf: 'application/pdf', json: 'application/json', csv: 'text/csv', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', heic: 'image/heic', txt: 'text/plain' };
  const mimeOf = p => MIME[(p.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';

  /* ---------- paths ---------- */
  const norm = p => String(p).replace(/\/+/g, '/').replace(/\/$/, '');
  const isDrive = p => p === CS || p.startsWith(CS + '/');
  const parentOf = p => p.slice(0, p.lastIndexOf('/'));
  const nameOf = p => p.slice(p.lastIndexOf('/') + 1);
  const err = m => { const e = new Error(m); return e };

  /* ---------- this device: IndexedDB ---------- */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open('storycraft', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'p' });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('files', mode), s = t.objectStore('files'); let out; Promise.resolve(fn(s, v => out = v)); t.oncomplete = () => ok(out); t.onerror = () => no(t.error) }) };
  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
  const L = {
    get: p => tx('readonly', (s, set) => req(s.get(p)).then(set)),
    keys: () => tx('readonly', (s, set) => req(s.getAllKeys()).then(set)),
    put: rec => tx('readwrite', s => s.put(rec)),
    del: p => tx('readwrite', s => s.delete(p)),
    async exists(p) { if (await L.get(p)) return true; const pre = p + '/'; return (await L.keys()).some(k => k.startsWith(pre)) },
    async readdir(p) {
      const pre = p + '/', seen = new Map();
      for (const k of await L.keys()) if (k.startsWith(pre)) {
        const rest = k.slice(pre.length), n = rest.split('/')[0];
        if (!seen.has(n)) seen.set(n, rest.includes('/'));
        else if (rest.includes('/')) seen.set(n, true);
      }
      const out = [];
      for (const [n, deeper] of seen) { const r = deeper ? null : await L.get(pre + n); const dir = deeper || (r && r.dir); out.push({ name: n, isFile: !dir, isDirectory: !!dir }) }
      return out;
    },
    async read(p) { const r = await L.get(p); if (!r || r.dir) throw err('File not found: ' + p); return r.bytes },
    write: (p, bytes) => L.put({ p, bytes, m: Date.now(), size: bytes.length }),
    async stat(p) { const r = await L.get(p); if (!r) { if (await L.exists(p)) return { mtimeMs: 0, size: 0, isFile: false, isDirectory: true }; throw err('Not found: ' + p) } return { mtimeMs: r.m, size: r.size || 0, isFile: !r.dir, isDirectory: !!r.dir } },
    async mkdir(p) { if (!await L.get(p)) await L.put({ p, dir: true, m: Date.now() }) }
  };

  /* ---------- Google sign-in (redirect, works in home-screen apps) ---------- */
  const here = () => location.origin + location.pathname.replace(/index\.html$/, '');
  (function readRedirect() {
    if (!location.hash.includes('access_token=') && !location.hash.includes('error=')) return;
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('access_token')) { store.token = h.get('access_token'); store.exp = Date.now() + (+h.get('expires_in') || 3600) * 1000 - 120000; save() }
    else if (h.get('error')) sessionStorage.setItem('sc.authError', h.get('error'));
    history.replaceState(null, '', here());
  })();
  const tokenOk = () => store.token && store.exp > Date.now();
  const signIn = silent => {
    if (silent) sessionStorage.setItem('sc.silentTried', '1');
    const q = new URLSearchParams({ client_id: CFG.clientId, redirect_uri: here(), response_type: 'token', scope: SCOPE, include_granted_scopes: 'true' });
    if (silent) q.set('prompt', 'none');
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + q;
  };

  /* ---------- Google Drive ---------- */
  const API = 'https://www.googleapis.com/drive/v3', UP = 'https://www.googleapis.com/upload/drive/v3';
  const ids = store.ids || (store.ids = {});        // path under the top folder -> Drive file id
  const tmp = new Map();                            // *.tmp files the page writes before renaming
  const driveUp = () => navigator.onLine && tokenOk() && !!store.folderId;
  async function api(url, opt = {}, raw) {
    if (!tokenOk()) { banner(); throw err('Google Drive sign-in has expired') }
    const r = await fetch(url, { ...opt, headers: { Authorization: 'Bearer ' + store.token, ...(opt.headers || {}) } });
    if (r.status === 401) { store.exp = 0; save(); banner(); throw err('Google Drive sign-in has expired') }
    if (r.status === 404) { const e = err('Not found in Google Drive'); e.notFound = true; throw e }
    if (!r.ok) throw err('Google Drive error ' + r.status + ': ' + (await r.text()).slice(0, 200));
    return raw ? r : r.status === 204 ? null : r.json();
  }
  const q = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  async function list(folderId, extra = '') {
    const out = []; let page = '';
    do {
      const u = `${API}/files?pageSize=1000&fields=nextPageToken,files(id,name,mimeType,modifiedTime,size)&q=${encodeURIComponent(`${q(folderId)} in parents and trashed=false${extra}`)}${page ? '&pageToken=' + page : ''}`;
      const j = await api(u); out.push(...j.files); page = j.nextPageToken;
    } while (page);
    return out;
  }
  const rel = p => p === DTOP ? '' : p.slice(DTOP.length + 1);
  async function idOf(p, must) {
    if (p !== DTOP && !p.startsWith(DTOP + '/')) { if (must) throw err('Not in the StoryCraft Creatives folder: ' + p); return null }
    const r = rel(p);
    if (!r) return store.folderId;
    if (ids[r]) return ids[r];
    const pid = await idOf(parentOf(p), must); if (!pid) return null;
    const hit = (await list(pid, ` and name=${q(nameOf(p))}`))[0];
    if (hit) { ids[r] = hit.id; save(); return hit.id }
    if (must) throw err('Not found in Google Drive: ' + r);
    return null;
  }
  const forget = p => { const r = rel(p); for (const k of Object.keys(ids)) if (k === r || k.startsWith(r + '/')) delete ids[k]; save() };
  async function withId(p, fn) {
    try { return await fn(await idOf(p, true)) }
    catch (e) { if (!e.notFound) throw e; forget(p); return fn(await idOf(p, true)) }
  }
  const D = {
    async exists(p) {
      if (tmp.has(p)) return true;
      if (p === CS || p === `${CS}/${GD}` || p === BASE || p === DTOP) return driveUp();
      if (!driveUp() || !p.startsWith(DTOP + '/')) return false;
      try { return !!await idOf(p) } catch (e) { if (e.notFound) { forget(p); return !!await idOf(p).catch(() => null) } throw e }
    },
    async readdir(p) {
      if (p === CS) return [{ name: GD, isFile: false, isDirectory: true }];
      if (p === `${CS}/${GD}`) return [{ name: MY, isFile: false, isDirectory: true }];
      if (p === BASE) return store.folderId ? [{ name: TOP, isFile: false, isDirectory: true }] : [];
      return withId(p, async id => {
        const r = rel(p), fs = await list(id);
        for (const f of fs) ids[(r ? r + '/' : '') + f.name] = f.id; save();
        return fs.map(f => ({ name: f.name, isFile: f.mimeType !== FOLDER, isDirectory: f.mimeType === FOLDER }));
      });
    },
    async read(p) {
      if (tmp.has(p)) return tmp.get(p);
      return withId(p, async id => new Uint8Array(await (await api(`${API}/files/${id}?alt=media`, {}, true)).arrayBuffer()));
    },
    async write(p, bytes) {
      if (/\.tmp$/.test(p)) { tmp.set(p, bytes); return }
      const id = await idOf(p).catch(e => { if (e.notFound) { forget(p); return null } throw e });
      if (id) {
        try { await api(`${UP}/files/${id}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': mimeOf(p) }, body: bytes }); return }
        catch (e) { if (!e.notFound) throw e; forget(p) }
      }
      const pid = await idOf(parentOf(p), true), bd = 'sc' + Math.random().toString(36).slice(2);
      const body = new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: nameOf(p), parents: [pid] })}\r\n--${bd}\r\nContent-Type: ${mimeOf(p)}\r\n\r\n`, bytes, `\r\n--${bd}--`]);
      const j = await api(`${UP}/files?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body });
      ids[rel(p)] = j.id; save();
    },
    async stat(p) {
      if (tmp.has(p)) return { mtimeMs: Date.now(), size: tmp.get(p).length, isFile: true, isDirectory: false };
      return withId(p, async id => { const f = await api(`${API}/files/${id}?fields=modifiedTime,size,mimeType`); return { mtimeMs: Date.parse(f.modifiedTime), size: +f.size || 0, isFile: f.mimeType !== FOLDER, isDirectory: f.mimeType === FOLDER } });
    },
    async mkdir(p) {
      if (!p.startsWith(DTOP)) return;
      if (p === DTOP) { if (!store.folderId) throw err('Google Drive folder not linked'); return }
      if (await idOf(p)) return;
      await D.mkdir(parentOf(p));
      const j = await api(`${API}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nameOf(p), mimeType: FOLDER, parents: [await idOf(parentOf(p), true)] }) });
      ids[rel(p)] = j.id; save();
    },
    async trash(p) {
      if (tmp.delete(p)) return;
      await withId(p, id => api(`${API}/files/${id}?fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }));
      forget(p);
    }
  };

  /* ---------- the fs the page sees ---------- */
  const side = p => isDrive(p) ? D : L;
  const read = p => side(p).read(p);
  const write = (p, b) => side(p).write(p, b);
  const remove = p => isDrive(p) ? D.trash(p) : L.del(p);
  const fs = {
    exists: p => side(norm(p)).exists(norm(p)),
    readdir: p => side(norm(p)).readdir(norm(p)),
    readFile: async (p, e) => fromBytes(await read(norm(p)), e || 'utf8'),
    writeFile: (p, d, e) => write(norm(p), toBytes(d, e || 'utf8')),
    mkdir: p => side(norm(p)).mkdir(norm(p)),
    stat: p => side(norm(p)).stat(norm(p)),
    rm: p => remove(norm(p)),
    async copyFile(a, b) { await write(norm(b), await read(norm(a))) },
    async rename(a, b) {
      a = norm(a); b = norm(b);
      if (isDrive(a) && isDrive(b) && !tmp.has(a) && !await D.exists(b)) {
        // a real move inside Drive: rename and re-parent
        await withId(a, async id => {
          const from = await idOf(parentOf(a), true), to = await idOf(parentOf(b), true);
          await api(`${API}/files/${id}?fields=id${from !== to ? `&addParents=${to}&removeParents=${from}` : ''}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nameOf(b) }) });
          forget(a); ids[rel(b)] = id; save();
        });
        return;
      }
      await write(b, await read(a)); await remove(a);   // overwrite in place (keeps the Drive file) then drop the source
    }
  };

  /* ---------- open a file: viewer with Share / Open ---------- */
  let url0 = null;
  async function openPath(p) {
    p = norm(p);
    const bytes = await read(p), name = nameOf(p), type = mimeOf(p);
    const blob = new Blob([bytes], { type }); if (url0) URL.revokeObjectURL(url0); url0 = URL.createObjectURL(blob);
    const v = ui(`<h2>${esc(name)}</h2>
      ${type.startsWith('image/') ? `<img src="${url0}" style="max-width:100%;max-height:55vh;border-radius:10px">` : `<p class="sch">Share it to WhatsApp, Mail, Files or Print, or open it full screen.</p>`}
      <div class="sca"><button class="scp" id="scshare">Share / Print / Save</button><a class="scb" id="scopen" href="${url0}" target="_blank" rel="noopener">Open</a><button class="scb" id="scclose">Close</button></div>`, true);
    v.querySelector('#scclose').onclick = () => v.remove();
    v.querySelector('#scshare').onclick = async () => {
      const f = new File([blob], name, { type });
      try { if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: name }); else v.querySelector('#scopen').click() } catch (e) {}
    };
  }

  /* ---------- screens: sign in, link folder, passkey lock ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = `.scg{position:fixed;inset:0;z-index:2147483000;background:rgba(10,12,16,.97);color:#e8eaed;font:15px/1.5 -apple-system,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;padding:max(20px,env(safe-area-inset-top)) 20px max(20px,env(safe-area-inset-bottom))}
  .scg>div{max-width:440px;width:100%;background:#17191f;border:1px solid #2a2d35;border-radius:18px;padding:26px}
  .scg h2{margin:0 0 8px;font-size:21px}.scg p{margin:0 0 14px;color:#b6bac3}.scg .sch{font-size:13px;color:#8b909a}
  .scg img.sclogo{width:64px;height:64px;border-radius:14px;margin-bottom:12px}
  .sca{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.scp,.scb{appearance:none;border:0;border-radius:12px;padding:12px 16px;font:600 15px -apple-system,system-ui,sans-serif;cursor:pointer;text-decoration:none;text-align:center}
  .scp{background:#4DB6C4;color:#081417;flex:1 1 100%}.scb{background:#262a33;color:#e8eaed;flex:1}
  .scg input{width:100%;box-sizing:border-box;padding:11px;border-radius:10px;border:1px solid #333845;background:#0f1115;color:#e8eaed;font:15px -apple-system,system-ui,sans-serif;margin-top:4px}
  #scban{position:fixed;left:50%;transform:translateX(-50%);bottom:max(14px,env(safe-area-inset-bottom));z-index:2147482000;background:#4DB6C4;color:#081417;border:0;border-radius:999px;padding:10px 18px;font:600 14px -apple-system,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.4)}`;
  function ui(html, keep) {
    if (!$('#sccss')) { const s = document.createElement('style'); s.id = 'sccss'; s.textContent = css; document.head.appendChild(s) }
    if (!keep) $('#scgate')?.remove();
    const g = document.createElement('div'); g.className = 'scg'; if (!keep) g.id = 'scgate';
    g.innerHTML = `<div><img class="sclogo" src="icons/icon-192.png" alt="">${html}</div>`;
    (document.body || document.documentElement).appendChild(g); return g;
  }
  const done = () => $('#scgate')?.remove();
  const wait = (g, id) => new Promise(r => g.querySelector(id).onclick = r);
  function banner() {
    if ($('#scban') || !document.body) return;
    const b = document.createElement('button'); b.id = 'scban'; b.textContent = 'Sign in to Google Drive to sync';
    b.onclick = () => signIn(false); document.body.appendChild(b);
  }

  // passkey (Face ID / Touch ID / device code) lock — checked on this device only
  const rand = n => crypto.getRandomValues(new Uint8Array(n));
  async function makePasskey() {
    const c = await navigator.credentials.create({ publicKey: {
      rp: { name: 'StoryCraft Creatives', id: location.hostname }, challenge: rand(32),
      user: { id: rand(16), name: 'StoryCraft Creatives', displayName: 'StoryCraft Creatives' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }, timeout: 120000 } });
    store.passkey = b64url(new Uint8Array(c.rawId)); save();
  }
  async function checkPasskey() {
    const c = await navigator.credentials.get({ publicKey: { challenge: rand(32), rpId: location.hostname, userVerification: 'required', timeout: 120000,
      allowCredentials: [{ type: 'public-key', id: unb64url(store.passkey) }] } });
    if (!c || b64url(new Uint8Array(c.rawId)) !== store.passkey) throw err('That passkey is not this app’s');
  }
  let locked = false;
  async function lock() {
    if (!store.passkey || locked) return; locked = true;
    const g = ui(`<h2>StoryCraft Creatives is locked</h2><p>Unlock with Face ID, Touch ID or your device code.</p><p class="sch" id="scmsg"></p>
      <div class="sca"><button class="scp" id="scun">Unlock</button><button class="scb" id="screset">Forgot / lost passkey</button></div>`);
    g.querySelector('#screset').onclick = async () => {
      if (!confirm('Remove the lock and the copy of your data on this device? Your data stays safe in Google Drive; you will sign in to Google again.')) return;
      indexedDB.deleteDatabase('storycraft'); localStorage.clear(); sessionStorage.clear(); location.replace(here());
    };
    for (;;) {
      try { await checkPasskey(); break } catch (e) { g.querySelector('#scmsg').textContent = 'Not unlocked. Tap Unlock to try again.'; await wait(g, '#scun') }
    }
    locked = false; done();
  }
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (store.passkey && hiddenAt && Date.now() - hiddenAt > (store.lockAfter ?? 120000)) lock();
  });

  // Google Picker: the drive.file permission only covers files you pick or the app makes
  const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(err('Could not load ' + src)); document.head.appendChild(s) });
  async function picker(opts) {
    if (!window.google?.picker) { await loadScript('https://apis.google.com/js/api.js'); await new Promise(r => gapi.load('picker', r)) }
    const P = google.picker;
    return new Promise(res => {
      const view = opts.folders
        ? new P.DocsView(P.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMimeTypes(FOLDER)
        : new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(true).setParent(opts.parent);
      const b = new P.PickerBuilder().addView(view).setOAuthToken(store.token).setDeveloperKey(CFG.apiKey).setAppId(CFG.appId)
        .setTitle(opts.title).setCallback(d => { if (d.action === P.Action.PICKED) res(d.docs); else if (d.action === P.Action.CANCEL) res(null) });
      if (opts.multi) b.enableFeature(P.Feature.MULTISELECT_ENABLED);
      b.setSize(Math.min(innerWidth - 20, 1051), Math.min(innerHeight - 40, 650)).build().setVisible(true);
    });
  }
  async function findLinkedFolder() {
    const j = await api(`${API}/files?fields=files(id,name)&q=${encodeURIComponent(`name=${q(TOP)} and mimeType=${q(FOLDER)} and trashed=false`)}`);
    return j.files[0]?.id || null;
  }
  async function link() {
    let g = ui(`<h2>Find your StoryCraft Creatives folder</h2><p>Google asks you to pick the folder once, so this app can use it and nothing else in your Drive.</p>
      <p class="sch">Step 1 of 2: open “My Drive”, tap the <b>StoryCraft Creatives</b> folder, then tap Select.</p><p class="sch" id="scmsg"></p><div class="sca"><button class="scp" id="scgo">Choose the folder</button></div>`);
    for (;;) {
      await wait(g, '#scgo');
      const d = await picker({ folders: true, title: 'Pick the StoryCraft Creatives folder' }).catch(e => (g.querySelector('#scmsg').textContent = e.message, null));
      if (d && d[0]) { if (d[0].name !== TOP && !confirm(`Use “${d[0].name}”? The Mac app uses a folder called “${TOP}”.`)) continue; store.folderId = d[0].id; save(); break }
    }
    g = ui(`<h2>Now pick what’s inside</h2><p>Step 2 of 2: in the folder, select <b>everything</b> (shoots.json, logo.png and every folder: backups, invoices, receipts, expenses, quotations…) and tap Select.</p>
      <p class="sch">Files you skip are left out of the phone app. New bills you make here are added automatically.</p><p class="sch" id="scmsg"></p><div class="sca"><button class="scp" id="scgo">Pick the files and folders</button></div>`);
    for (;;) {
      await wait(g, '#scgo');
      const d = await picker({ parent: store.folderId, multi: true, title: 'Select everything in StoryCraft Creatives' }).catch(e => (g.querySelector('#scmsg').textContent = e.message, null));
      if (!d) continue;
      for (const x of d) ids[x.name] = x.id; save();
      if (!d.some(x => x.name === 'shoots.json') && !confirm('shoots.json (your jobs and bills) was not picked. Carry on without it? The app would start an empty file.')) continue;
      break;
    }
    done();
  }
  async function offerPasskey() {
    if (store.passkey || store.noPasskey || !window.PublicKeyCredential) return;
    const g = ui(`<h2>Lock with Face ID?</h2><p>Make a passkey so the app asks for Face ID (or your device code) when it opens and after it has been in the background.</p><p class="sch" id="scmsg"></p>
      <div class="sca"><button class="scp" id="scyes">Lock with a passkey</button><button class="scb" id="scno">Not now</button></div>`);
    await new Promise(r => {
      g.querySelector('#scno').onclick = () => { store.noPasskey = true; save(); r() };
      g.querySelector('#scyes').onclick = async () => { try { await makePasskey(); r() } catch (e) { g.querySelector('#scmsg').textContent = 'No passkey made: ' + e.message } };
    });
    done();
  }
  async function askDeviceName() {
    if (store.device) return;
    const guess = /iPad/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent)) ? 'iPad' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'Browser';
    const g = ui(`<h2>Name this device</h2><p>Changes made here are marked with this name, like the Mac’s user name on the Mac.</p><label>Device name<input id="scdev" value="${guess}"></label><div class="sca"><button class="scp" id="scok">Continue</button></div>`);
    await wait(g, '#scok'); store.device = g.querySelector('#scdev').value.trim() || guess; save(); done();
  }

  async function start() {
    if (!document.body) await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    if (!CFG.clientId) { ui(`<h2>Not set up yet</h2><p>This copy of the app has no Google sign-in set up. Fill in config.js (see the README).</p>`); return new Promise(() => {}) }
    const online = navigator.onLine;
    // keep the Drive sign-in fresh without asking, when possible
    if (online && store.folderId && !tokenOk() && !sessionStorage.getItem('sc.silentTried')) { signIn(true); return new Promise(() => {}) }
    await lock();
    if (!store.folderId || !tokenOk()) {
      const haveLocal = await L.exists('~/Library/Application Support/StoryCraft Creatives/Data/shoots.json');
      if (store.folderId && haveLocal) { if (online) banner() }               // work from this device's copy, sync later
      else if (!online) { ui(`<h2>You’re offline</h2><p>Connect to the internet once to sign in to Google Drive. After that the app also works offline.</p>`); return new Promise(() => {}) }
      else if (!tokenOk()) {
        const e = sessionStorage.getItem('sc.authError');
        const g = ui(`<h2>StoryCraft Creatives</h2><p>Sign in with the Google account that has the <b>StoryCraft Creatives</b> folder in its Drive.</p>${e && e !== 'interaction_required' && e !== 'login_required' ? `<p class="sch">Google said: ${esc(e)}</p>` : ''}<div class="sca"><button class="scp" id="scgo">Sign in with Google</button></div>`);
        await wait(g, '#scgo'); signIn(false); return new Promise(() => {});
      } else {
        try { store.folderId = await findLinkedFolder(); save() } catch (e) {}
        if (!store.folderId || !(await idOf(DTOP + '/shoots.json').catch(() => null))) { store.folderId = null; await link() }
      }
    }
    await askDeviceName();
    await offerPasskey();
  }

  const ready = start();
  const desk = {
    platform: 'web',
    fs,
    shell: { openPath, showItemInFolder: p => openPath(p).catch(() => {}) },
    os: { username: async () => store.device || 'iPhone' },
    permissions: { state: async () => 'granted', request: async () => 'granted' },
    app: { dock: { setIcon: async () => {} }, signIn: () => signIn(false), relink: () => { store.folderId = null; save(); location.reload() } }
  };
  window.claude = Object.assign(window.claude || {}, {
    use: async name => { if (name !== 'desktop') throw new Error('Not available here: ' + name); await ready; return desk }
  });
})();
