// /api/users/me (SDD Table 4.2). Increment 1 provides GET, so the React app can
// restore the logged-in user. PATCH (edit, change password, deactivate; FR-1.9)
// comes with profile management in Increment 2.
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { User } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { toPublicUser } from '../../utils/publicUser.js';

export function createUsersRouter() {
  const router = Router();

  // Any logged-in member, always their own account: ownership comes from the token,
  // never from an id in the URL.
  router.get('/me', authenticate, async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) throw ApiError.notFound('Account not found.');
    res.json({ user: toPublicUser(user) });
  });

  return router;
}
