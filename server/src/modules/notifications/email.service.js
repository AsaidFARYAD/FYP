// Sends email through SMTP with Nodemailer (SI-4).
//   - SMTP_HOST set:      the email is really sent.
//   - development, none:  the email is printed in the API terminal, so links can be
//                         tested without an email account.
//   - NODE_ENV=test:      the email is kept in `testOutbox` for the tests to read.
import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

export const testOutbox = [];

let transporter;
function getTransporter() {
  if (!transporter) {
    const { host, port, user, password } = env.smtp;
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass: password } : undefined,
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  if (env.isTest) {
    testOutbox.push({ to, subject, text, html });
    return;
  }
  if (!env.smtp.host) {
    if (env.isProduction) throw new Error('SMTP_HOST is not configured');
    console.log(`\n[email not sent: SMTP_HOST is empty]\nTo: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  await getTransporter().sendMail({ from: env.smtp.from, to, subject, text, html });
}
