// Controllers only read the request and send the response (SDD 4.2.1).
// Validated input arrives in req.valid (see middleware/validate.js).
import * as authService from './auth.service.js';

const GENERIC_EMAIL_REPLY =
  'If an account exists for this email, a message has been sent.';

export async function register(req, res) {
  const user = await authService.register(req.valid);
  res.status(201).json({
    message: 'Account created. Please check your email to verify your address.',
    user,
  });
}

export async function verifyEmail(req, res) {
  const user = await authService.verifyEmail(req.valid.token);
  res.json({ message: 'Email verified.', user });
}

export async function resendVerification(req, res) {
  await authService.resendVerification(req.valid.email);
  res.json({ message: GENERIC_EMAIL_REPLY });
}

export async function login(req, res) {
  const { token, user } = await authService.login(req.valid);
  res.json({ token, role: user.role, user });
}

export async function forgotPassword(req, res) {
  await authService.forgotPassword(req.valid.email);
  res.json({ message: GENERIC_EMAIL_REPLY });
}

export async function resetPassword(req, res) {
  await authService.resetPassword(req.valid);
  res.json({ message: 'Password changed. Please log in with your new password.' });
}
