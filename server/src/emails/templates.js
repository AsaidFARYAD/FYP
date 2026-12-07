// Email texts. Links point to pages of the React app, which call the API.
import { env } from '../config/env.js';
import { EMAIL_TOKEN_HOURS, RESET_TOKEN_MINUTES } from '../constants/security.js';

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function layout(title, bodyHtml) {
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#0f172a">
  <h2 style="color:#0f766e">Community Hub</h2><h3>${escapeHtml(title)}</h3>${bodyHtml}
  <p style="color:#475569;font-size:13px">If you did not request this, you can ignore this email.</p></div>`;
}

export function verifyEmailTemplate(name, token) {
  const link = `${env.clientOrigin}/verify-email?token=${token}`;
  return {
    subject: 'Verify your email address',
    text: `Hello ${name},\n\nPlease verify your email address by opening this link ` +
      `(valid for ${EMAIL_TOKEN_HOURS} hours):\n${link}\n\nCommunity Hub`,
    html: layout('Verify your email address',
      `<p>Hello ${escapeHtml(name)},</p><p>Please verify your email address. ` +
      `The link is valid for ${EMAIL_TOKEN_HOURS} hours.</p>` +
      `<p><a href="${link}" style="background:#0f766e;color:#fff;padding:10px 18px;` +
      `border-radius:8px;text-decoration:none">Verify email</a></p>`),
  };
}

export function resetPasswordTemplate(name, token) {
  const link = `${env.clientOrigin}/reset-password?token=${token}`;
  return {
    subject: 'Reset your password',
    text: `Hello ${name},\n\nReset your password by opening this link ` +
      `(valid for ${RESET_TOKEN_MINUTES} minutes):\n${link}\n\nCommunity Hub`,
    html: layout('Reset your password',
      `<p>Hello ${escapeHtml(name)},</p><p>Use the button below to choose a new password. ` +
      `The link is valid for ${RESET_TOKEN_MINUTES} minutes.</p>` +
      `<p><a href="${link}" style="background:#0f766e;color:#fff;padding:10px 18px;` +
      `border-radius:8px;text-decoration:none">Reset password</a></p>`),
  };
}
