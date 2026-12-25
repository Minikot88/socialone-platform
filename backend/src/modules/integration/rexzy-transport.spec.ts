import { describe, expect, it } from 'vitest';
import { ProviderReadError } from './provider-contracts.js';
import { classifyRexzyTransportFailure, createRexzyTransport } from './rexzy-transport.js';

describe('Rexzy SOCKS5 transport', () => {
  it('fails closed without the approved proxy and never falls back to direct fetch', async () => {
    const request = createRexzyTransport(undefined);
    await expect(request(new URL('https://rexzy.app/api/v1/game-topup/balance'), { method: 'GET', redirect: 'error' })).rejects.toMatchObject({ code: 'proxy_unavailable' });
  });

  it('rejects any origin or method outside the read-only Rexzy HTTPS API before opening a socket', async () => {
    const request = createRexzyTransport('socks5h://127.0.0.1:1080');
    await expect(request(new URL('https://evil.example/api/v1/game-topup/balance'), { method: 'GET', redirect: 'error' })).rejects.toMatchObject({ code: 'invalid_response' });
    await expect(request(new URL('https://rexzy.app/api/v1/game-topup/orders'), { method: 'POST', redirect: 'error' })).rejects.toMatchObject({ code: 'invalid_response' });
  });

  it('rejects proxy URLs that could bypass the loopback-only remote-DNS policy', () => {
    expect(() => createRexzyTransport('socks5h://user:secret@127.0.0.1:1080')).toThrow(ProviderReadError);
    expect(() => createRexzyTransport('socks5://127.0.0.1:1080')).toThrow(ProviderReadError);
    expect(() => createRexzyTransport('socks5h://0.0.0.0:1080')).toThrow(ProviderReadError);
  });

  it('classifies the loopback listener being down as proxy unavailable', () => {
    expect(classifyRexzyTransportFailure(new Error('connect ECONNREFUSED 127.0.0.1:1080'))).toMatchObject({ code: 'proxy_unavailable' });
  });
});
