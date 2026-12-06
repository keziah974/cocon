import type { MailMessage } from '../../lib/mailer';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function resetPasswordEmail(params: {
  to: string;
  name: string;
  link: string;
  minutes: number;
}): MailMessage {
  const name = escapeHtml(params.name);
  const link = escapeHtml(params.link);
  return {
    to: params.to,
    subject: 'Réinitialise ton mot de passe Cocon',
    text: `Bonjour ${params.name},\n\nPour choisir un nouveau mot de passe, ouvre ce lien (valable ${params.minutes} minutes) :\n${params.link}\n\nSi tu n'es pas à l'origine de cette demande, ignore simplement cet e-mail.\n\n— Cocon`,
    html: `<div style="font-family:system-ui,sans-serif;background:#fbf6ee;padding:32px;color:#3b2f2a">
  <div style="max-width:480px;margin:auto;background:#fff;border-radius:20px;padding:28px">
    <h1 style="font-size:22px;margin:0 0 12px">Bonjour ${name} 👋</h1>
    <p>Pour choisir un nouveau mot de passe, clique sur le bouton ci-dessous. Le lien est valable ${params.minutes} minutes.</p>
    <p style="text-align:center;margin:28px 0"><a href="${link}" style="background:#c8643f;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">Choisir un mot de passe</a></p>
    <p style="font-size:13px;color:#7a6a62">Si tu n'es pas à l'origine de cette demande, ignore simplement cet e-mail.</p>
  </div></div>`,
  };
}
