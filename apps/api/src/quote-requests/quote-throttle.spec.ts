import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { makeQuoteTracker } from './quote-throttle.js';

const TOKEN = 'secret-de-test';
const tracker = makeQuoteTracker(TOKEN);
const context = {} as ExecutionContext; // non utilisé par notre tracker

// Simule la requête reçue par l'API (req.ip = IP de la connexion, ici le serveur Next)
function track(headers: Record<string, string | string[]>) {
  return tracker({ ip: '10.0.0.1', headers }, context);
}

describe('makeQuoteTracker', () => {
  it("compte par IP du visiteur quand le jeton est le bon", () => {
    expect(track({ 'x-internal-token': TOKEN, 'x-client-ip': '203.0.113.7' })).toBe(
      'client:203.0.113.7',
    );
  });

  it('accepte aussi une IPv6', () => {
    expect(track({ 'x-internal-token': TOKEN, 'x-client-ip': '2001:db8::1' })).toBe(
      'client:2001:db8::1',
    );
  });

  it.each([
    ['sans jeton', { 'x-client-ip': '203.0.113.7' }],
    ['avec un mauvais jeton', { 'x-internal-token': 'faux', 'x-client-ip': '203.0.113.7' }],
    ['avec un jeton presque bon', { 'x-internal-token': `${TOKEN}x`, 'x-client-ip': '203.0.113.7' }],
    ["avec une « IP » qui n'en est pas une", { 'x-internal-token': TOKEN, 'x-client-ip': 'pas-une-ip' }],
    ['sans IP transmise', { 'x-internal-token': TOKEN }],
    ['avec un en-tête en double', { 'x-internal-token': [TOKEN, TOKEN], 'x-client-ip': '203.0.113.7' }],
  ])("ignore X-Client-IP %s et compte l'IP de la connexion", (_label, headers) => {
    expect(track(headers)).toBe('ip:10.0.0.1');
  });
});
