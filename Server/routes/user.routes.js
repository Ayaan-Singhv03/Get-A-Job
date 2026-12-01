import { Router } from 'express';
import {
  register,
  login,
  logout,
  updateProfile,
  session,
  getOwnResume,
  authConfig,
  verify,
  resend,
  forgotPassword,
  resetPassword,
  updatePhoto,
} from '../controllers/user.controllers.js';
import authUser from '../middlewares/authUser.js';
import { singleUpload, validateFile } from '../middlewares/multer.js';
const router = Router();
router.get('/auth-config', authConfig);
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.post('/verify', verify);
router.post('/resend', resend);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', authUser, resetPassword);
router.get('/session', authUser, session);
router.get('/resume', authUser, getOwnResume);
router.post('/profile/update', authUser, singleUpload, validateFile('resume'), updateProfile);
router.post('/photo', authUser, singleUpload, validateFile('image'), updatePhoto);
export default router;
