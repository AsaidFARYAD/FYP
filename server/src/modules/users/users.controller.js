import * as usersService from './users.service.js';

export async function getMe(req, res) {
  res.json({ user: await usersService.getMe(req.user.id) });
}

export async function updateMe(req, res) {
  res.json({ user: await usersService.updateMe(req.user.id, req.valid) });
}

export async function changePassword(req, res) {
  res.json(await usersService.changePassword(req.user.id, req.valid));
}

export async function deactivate(req, res) {
  await usersService.deactivate(req.user.id, req.valid);
  res.json({ message: 'Your account has been deactivated.' });
}
