import { Router } from 'express';
import {
  applyJob,
  getAppliedJobs,
  getApplicants,
  updateStatus,
  getApplicantResume,
} from '../controllers/application.controllers.js';
import authUser, { requireRole } from '../middlewares/authUser.js';
const router = Router();
router.use(authUser);
router.post('/apply/:id', requireRole('student'), applyJob);
router.get('/get', requireRole('student'), getAppliedJobs);
router.get('/:id/applicants', requireRole('recruiter'), getApplicants);
router.post('/status/:id/update', requireRole('recruiter'), updateStatus);
router.get('/:id/resume', requireRole('recruiter'), getApplicantResume);
export default router;
