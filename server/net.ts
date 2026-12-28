import type { IncomingMessage } from 'node:http';

// Who is on the other end of a request. Behind Coolify's proxy the socket address is the proxy, and the last
// X-Forwarded-For entry is the one that proxy appended. The header is only believed when the socket peer is a private
// or loopback address, which a proxy in the same network is; a visitor who reaches the port directly cannot choose their own address.
export function isPrivateAddress(raw: unknown): boolean {
  const a = String(raw || '')
    .toLowerCase()
    .replace(/^::ffff:/, '');
  if (a === '::1' || a === 'localhost') return true;
  if (a.includes(':')) return /^f[cd][0-9a-f]{2}:/.test(a) || /^fe[89ab][0-9a-f]:/.test(a);
  const m = a.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const p = Number(m[1]),
    q = Number(m[2]);
  return (
    p === 10 || p === 127 || (p === 192 && q === 168) || (p === 172 && q >= 16 && q <= 31) || (p === 169 && q === 254)
  );
}

// Only the two parts of a request that say where it came from, so tests can pass plain objects.
export type AddressSource = { socket?: { remoteAddress?: string } | null; headers: IncomingMessage['headers'] };

export function clientIp(req: AddressSource): string {
  const peer = req.socket?.remoteAddress || '';
  if (!isPrivateAddress(peer)) return peer;
  return (
    String(req.headers['x-forwarded-for'] || '')
      .split(',')
      .pop()
      ?.trim() || peer
  );
}

// The Host header as it may appear in a Content-Security-Policy source, or '' if it is anything else than a plain host name with an optional port.
export function cspHost(raw: unknown): string {
  const h = String(raw || '');
  return /^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?(:\d{1,5})?$/i.test(h) ? h.toLowerCase() : '';
}
