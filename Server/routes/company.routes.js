import { Router } from 'express';
import {
  registerCompany,
  getCompanyDetailsByUser,
  getCompanyDetailsById,
  updateCompany,
} from '../controllers/company.controllers.js';
import authUser, { requireRole } from '../middlewares/authUser.js';
import { singleUpload, validateFile } from '../middlewares/multer.js';
const router = Router();
router.use(authUser, requireRole('recruiter'));
router.post('/register', registerCompany);
router.get('/get', getCompanyDetailsByUser);
router.get('/get/:id', getCompanyDetailsById);
router.post('/update/:id', singleUpload, validateFile('image'), updateCompany);
export default router;
