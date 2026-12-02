import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// On remplace le SDK Resend : aucun appel réseau. vi.hoisted crée le faux avant
// vi.mock, que Vitest remonte tout en haut du fichier.
const { sendMock, ResendMock } = vi.hoisted(() => {
  const sendMock = vi.fn();
  const ResendMock = vi.fn(function (this: { emails: unknown }) {
    this.emails = { send: sendMock };
  });
  return { sendMock, ResendMock };
});
vi.mock('resend', () => ({ Resend: ResendMock }));

import { MailService } from './mail.service.js';

const env: Record<string, string> = {
  RESEND_API_KEY: 're_test',
  MAIL_FROM: 'SST <devis@example.com>',
  MAIL_TO_SST: 'sst@example.com',
};

function makeConfig(values: Record<string, string>) {
  return {
    getOrThrow: (key: string) => {
      if (!(key in values)) throw new TypeError(`Configuration key "${key}" does not exist`);
      return values[key];
    },
  } as unknown as ConfigService;
}

const message = {
  to: 'jean@example.com',
  subject: 'Sujet',
  html: '<p>Bonjour</p>',
  text: 'Bonjour',
};

describe('MailService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('crée le client Resend avec la clé de la configuration', () => {
    const service = new MailService(makeConfig(env));
    expect(ResendMock).toHaveBeenCalledWith('re_test');
    expect(service.sstAddress).toBe('sst@example.com');
  });

  it.each(['RESEND_API_KEY', 'MAIL_FROM', 'MAIL_TO_SST'])(
    "refuse de démarrer si %s manque",
    (missing) => {
      const { [missing]: _removed, ...rest } = env;
      expect(() => new MailService(makeConfig(rest))).toThrow(missing);
    },
  );

  it("envoie l'email avec l'expéditeur de la configuration", async () => {
    sendMock.mockResolvedValue({ data: { id: 'email_1' }, error: null });

    await new MailService(makeConfig(env)).send({ ...message, replyTo: 'x@example.com' });

    expect(sendMock).toHaveBeenCalledWith({
      from: 'SST <devis@example.com>',
      ...message,
      replyTo: 'x@example.com',
    });
  });

  it('lève une erreur quand Resend renvoie { error } (il ne lève pas lui-même)', async () => {
    sendMock.mockResolvedValue({
      data: null,
      error: { name: 'validation_error', message: 'Invalid `to` field', statusCode: 422 },
    });

    await expect(new MailService(makeConfig(env)).send(message)).rejects.toThrow(
      "Resend a refusé l'email (validation_error) : Invalid `to` field",
    );
  });
});
