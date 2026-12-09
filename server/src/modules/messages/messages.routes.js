// /api/jobs/:id/messages (FR-8.3): the customer and the hired provider only.
//   GET  /api/jobs/:id/messages   list (marks incoming messages read)
//   POST /api/jobs/:id/messages   send { text }
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../constants/enums.js';
import { body, mongoIdParam } from '../../validators/common.js';
import { listMessages, sendMessage } from './messages.service.js';

const messageRules = [
  mongoIdParam(),
  body('text').isString().withMessage('Write a message.').bail().trim()
    .isLength({ min: 1, max: 1000 }).withMessage('Message must be 1 to 1000 characters.'),
];

export function createMessagesRouter() {
  const router = Router();
  const party = [authenticate, authorize(ROLES.USER, ROLES.PROVIDER)];
  router.get('/:id/messages', ...party, validate([mongoIdParam()]), async (req, res) =>
    res.json(await listMessages(req.user.id, req.valid.id)));
  router.post('/:id/messages', ...party, validate(messageRules), async (req, res) =>
    res.status(201).json({ message: await sendMessage(req.user.id, req.valid.id, req.valid.text) }));
  return router;
}
