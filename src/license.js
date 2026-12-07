// Offline checksum-verified buyout license for Xiaohongshu shop delivery.
// Supports both manual redemption (ONSEN-XXXX-YYYY) and direct unlock links (?code=ONSEN-XXXX-YYYY).
const LICENSE_KEY = 'animal-onsen.buyout.v1';
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const SALT = 'TANGWU-ONSEN-2026-DESIGNER-BUYOUT';

function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

function signBody(body) {
  const h1 = fnv1a(SALT + ':' + body);
  const h2 = fnv1a(body + ':' + SALT + ':V1');
  let out = '';
  let n = h1;
  for (let i = 0; i < 2; i++) {
    out += ALPHABET[n % ALPHABET.length];
    n = Math.floor(n / ALPHABET.length);
  }
  n = h2;
  for (let i = 0; i < 2; i++) {
    out += ALPHABET[n % ALPHABET.length];
    n = Math.floor(n / ALPHABET.length);
  }
  return out;
}

export function normalizeCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function verifyCode(raw) {
  const code = normalizeCode(raw);
  const match = /^ONSEN-([2-9A-HJ-NP-Z]{4})-([2-9A-HJ-NP-Z]{4})$/.exec(code);
  if (!match) return false;
  return signBody(match[1]) === match[2];
}

// The pending form is kept only until the story (including the gift) is saved.
// Existing installations store the redeemed code as plain text.
function readLicense() {
  try {
    const saved = globalThis.localStorage?.getItem(LICENSE_KEY);
    if (!saved) return null;
    const entry = saved.startsWith('{') ? JSON.parse(saved) : { code: saved };
    return verifyCode(entry?.code) ? entry : null;
  } catch {
    return null;
  }
}

export const isUnlocked = () => !!readLicense();
export const pendingGift = () => readLicense()?.pending === true;

export function finishGift() {
  const entry = readLicense();
  if (entry?.pending) {
    try { globalThis.localStorage.setItem(LICENSE_KEY, entry.code); } catch {}
  }
}

export function redeemCode(raw) {
  const code = normalizeCode(raw);
  if (!verifyCode(code)) return { ok: false, already: false, code };
  if (isUnlocked()) return { ok: true, already: true };
  try {
    globalThis.localStorage.setItem(LICENSE_KEY, JSON.stringify({ code, pending: true }));
    return { ok: true, already: false };
  } catch {
    return { ok: false, reason: 'storage' };
  }
}

export function checkUrlCode() {
  try {
    const url = new URL(globalThis.location.href);
    const param = url.searchParams.get('code');
    if (!param) return null;
    const res = redeemCode(param);
    if (res.ok) {
      url.searchParams.delete('code');
      try {
        globalThis.history?.replaceState(globalThis.history.state, '', url.pathname + url.search + url.hash);
      } catch { /* Some embedded browsers prohibit editing the address bar. */ }
    }
    return res;
  } catch {
    return null;
  }
}
