import { Router } from 'express';
import {
  getAllJobs,
  getJobById,
  getRecruiterJobs,
  postJob,
} from '../controllers/job.controllers.js';
import { hasAuthCookies } from '../services/supabase.js';
import authUser, { requireRole } from '../middlewares/authUser.js';
const router = Router();
router.post('/post', authUser, requireRole('recruiter'), postJob);
router.get('/get', getAllJobs);
router.get('/get-recruiter-job', authUser, requireRole('recruiter'), getRecruiterJobs);
router.get(
  '/get/:id',
  (req, res, next) => (hasAuthCookies(req) ? authUser(req, res, next) : next()),
  getJobById,
);
export default router;
