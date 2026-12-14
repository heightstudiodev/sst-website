import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Les modules qui lisent la requête Next (cookies, en-têtes) n'existent pas hors
// d'un serveur Next : on les remplace par des fonctions de test.
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/client-ip', () => ({ getClientIp: vi.fn(async () => undefined) }));
vi.mock('@/lib/session', () => ({ createSession: vi.fn() }));

import { redirect } from 'next/navigation';
import { API_TIMEOUT_MESSAGE, API_WRITE_TIMEOUT_MS } from '@/lib/api-timeout';
import { createSession } from '@/lib/session';
import { login } from './actions';

function form(email: string, password: string): FormData {
  const data = new FormData();
  data.set('email', email);
  data.set('password', password);
  return data;
}

describe('login (Server Action)', () => {
  beforeEach(() => {
    vi.stubEnv('API_URL', 'http://api.test');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('renvoie le message de délai dépassé quand fetch lève une TimeoutError', async () => {
    // Exactement ce que lève fetch quand AbortSignal.timeout(...) expire
    const fetchMock = vi.fn(async () => {
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const state = await login({}, form('admin@sst.test', 'secret'));

    expect(state).toEqual({ error: API_TIMEOUT_MESSAGE, email: 'admin@sst.test' });
    // Ni session créée, ni redirection
    expect(createSession).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    // Le mot de passe n'est jamais renvoyé au formulaire
    expect(JSON.stringify(state)).not.toContain('secret');
  });

  it("passe un signal de délai à fetch (AbortSignal.timeout)", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout');
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(null, { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    const state = await login({}, form('admin@sst.test', 'mauvais'));

    expect(timeoutSpy).toHaveBeenCalledWith(API_WRITE_TIMEOUT_MS);
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(state).toEqual({ error: 'Email ou mot de passe incorrect.', email: 'admin@sst.test' });
  });

  it("garde le message « indisponible » pour une API injoignable (pas un délai)", async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('fetch failed');
    }));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const state = await login({}, form('admin@sst.test', 'secret'));

    expect(state.error).toBe('Service momentanément indisponible. Réessayez plus tard.');
  });
});
