/* Le protocole Web Push : signature du service (VAPID, RFC 8292) et chiffrement du message (RFC 8291). */
const enc = new TextEncoder(), C = crypto.subtle, P256 = 'P-256';
const colle = (...l) => { const t = new Uint8Array(l.reduce((n, x) => n + x.byteLength, 0)); let i = 0; for (const x of l) { t.set(new Uint8Array(x.buffer ? x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength) : x), i); i += x.byteLength; } return t; };
const b64 = (o) => btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function nouvellesCles() {
  const k = await C.generateKey({ name: 'ECDSA', namedCurve: P256 }, true, ['sign', 'verify']);
  return { publique: b64(await C.exportKey('raw', k.publicKey)), privee: await C.exportKey('jwk', k.privateKey) };
}
async function jeton(endpoint, cles, origine) {
  const k = await C.importKey('jwk', cles.privee, { name: 'ECDSA', namedCurve: P256 }, false, ['sign']);
  const t = `${b64(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))}.${b64(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: origine })))}`;
  return `${t}.${b64(await C.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(t)))}`;
}
async function hkdf(sel, cle, info, octets) { return new Uint8Array(await C.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel, info }, await C.importKey('raw', cle, 'HKDF', false, ['deriveBits']), octets * 8)); }
async function chiffrer(tel, texte) {
  const leur = deB64(tel.p256dh), sel = crypto.getRandomValues(new Uint8Array(16)), k = await C.generateKey({ name: 'ECDH', namedCurve: P256 }, true, ['deriveBits']), notre = new Uint8Array(await C.exportKey('raw', k.publicKey));
  const commun = await C.deriveBits({ name: 'ECDH', public: await C.importKey('raw', leur, { name: 'ECDH', namedCurve: P256 }, false, []) }, k.privateKey, 256);
  const base = await hkdf(deB64(tel.auth), commun, colle(enc.encode('WebPush: info\0'), leur, notre), 32);
  const cle = await C.importKey('raw', await hkdf(sel, base, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const corps = await C.encrypt({ name: 'AES-GCM', iv: await hkdf(sel, base, enc.encode('Content-Encoding: nonce\0'), 12) }, cle, colle(enc.encode(texte), new Uint8Array([2])));
  return colle(sel, new Uint8Array([0, 0, 16, 0, 65]), notre, corps);
}
/** Rend le statut HTTP du service de l'iPhone ou d'Android. Au-delà d'une demi-heure, le message n'a plus de sens : il est abandonné. */
export async function envoyer(tel, texte, cles, origine) {
  const r = await fetch(tel.endpoint, { method: 'POST', signal: AbortSignal.timeout(10000), body: await chiffrer(tel, texte), headers: { authorization: `vapid t=${await jeton(tel.endpoint, cles, origine)}, k=${cles.publique}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '1800', urgency: 'high' } });
  await r.body?.cancel(); return r.status;
}
