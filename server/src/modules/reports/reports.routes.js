// /api/reports (SDD Table 4.2): POST a report about content (FR-7.6). Any member.
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../constants/enums.js';
import { createReportRules } from '../../validators/report.validators.js';
import { createReport } from './reports.service.js';

export function createReportsRouter() {
  const router = Router();
  router.post('/', authenticate, authorize(ROLES.USER, ROLES.PROVIDER, ROLES.SHOP_OWNER), validate(createReportRules),
    async (req, res) => res.status(201).json({ report: await createReport(req.user.id, req.valid) }));
  return router;
}
