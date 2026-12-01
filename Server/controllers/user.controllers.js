import { User, publicUser } from '../models/user.model.js';
import { asyncHandler, HttpError, text, email, phone, list } from '../utils/http.js';
import { requestSupabase, clearAuthCookies, authError, callbackUrl } from '../services/supabase.js';
import { resolveIdentity } from '../services/identity.js';
import { ROLES } from '../utils/constants.js';
function password(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value) > 72)
    throw new HttpError(400, 'Password must have at least 8 characters and at most 72 bytes');
  return value;
}
export const authConfig = (req, res) =>
  res.json({
    success: true,
    configured: Boolean(req.app.locals.config.supabaseUrl && req.app.locals.config.supabaseKey),
  });
export const register = asyncHandler(async (req, res) => {
  const metadata = {
    fullname: text(req.body.fullname, 'name'),
    phoneNumber: phone(req.body.phoneNumber),
    role: req.body.role,
  };
  if (!ROLES.includes(metadata.role))
    throw new HttpError(400, 'Select a valid role');
  const { data, error } = await requestSupabase(req, res).auth.signUp({
    email: email(req.body.email),
    password: password(req.body.password),
    options: { data: metadata, emailRedirectTo: callbackUrl(req, '/auth/confirm') },
  });
  authError(error, 'Unable to create your account. Please check your details.');
  // No profile or application access is created for an unconfirmed or obfuscated user.
  const user = data.session && data.user ? await resolveIdentity(data.user) : null;
  res.status(201).json({
    success: true,
    verificationRequired: !data.session,
    message: data.session
      ? 'Account created'
      : 'If this email can be registered, a confirmation link has been sent. Check your inbox.',
    ...(user ? { user: publicUser(user) } : {}),
  });
});
export const login = asyncHandler(async (req, res) => {
  const address = email(req.body.email);
  if (
    typeof req.body.password !== 'string' ||
    !req.body.password ||
    Buffer.byteLength(req.body.password) > 72
  )
    throw new HttpError(400, 'Invalid password');
  const { data, error } = await requestSupabase(req, res).auth.signInWithPassword({
    email: address,
    password: req.body.password,
  });
  authError(error, 'Unable to sign in. Please try again.');
  const user = await resolveIdentity(data.user);
  res.json({ success: true, user: publicUser(user), message: `Welcome back ${user.fullname}` });
});
export const logout = asyncHandler(async (req, res) => {
  let revocationPending = false;
  if (req.app.locals.config.supabaseUrl && req.app.locals.config.supabaseKey) {
    const { error } = await requestSupabase(req, res).auth.signOut({ scope: 'local' });
    revocationPending = Boolean(error && ![401, 403, 404].includes(error.status));
    if (revocationPending) console.warn('Supabase logout revocation unavailable', error.name);
  }
  // Always end this browser's session, even if the provider cannot be reached.
  clearAuthCookies(req, res);
  res.json({ success: true, message: 'Signed out on this browser', revocationPending });
});
export const session = (req, res) => res.json({ success: true, user: publicUser(req.user) });
export const verify = asyncHandler(async (req, res) => {
  const type = req.body.type;
  if (!['email', 'recovery'].includes(type)) throw new HttpError(400, 'Invalid confirmation type');
  const token_hash = text(req.body.token_hash, 'confirmation token', { max: 2048 });
  const { data, error } = await requestSupabase(req, res).auth.verifyOtp({ token_hash, type });
  authError(error, 'This link is invalid or has expired. Please request a new one.');
  const user = await resolveIdentity(data.user);
  res.json({
    success: true,
    user: publicUser(user),
    message: type === 'recovery' ? 'Recovery link verified' : 'Email confirmed',
  });
});
export const resend = asyncHandler(async (req, res) => {
  const { error } = await requestSupabase(req, res).auth.resend({
    type: 'signup',
    email: email(req.body.email),
    options: { emailRedirectTo: callbackUrl(req, '/auth/confirm') },
  });
  authError(error, 'Unable to send confirmation. Please try again later.');
  res.json({
    success: true,
    message: 'If your account needs confirmation, a new link has been sent.',
  });
});
export const forgotPassword = asyncHandler(async (req, res) => {
  const { error } = await requestSupabase(req, res).auth.resetPasswordForEmail(
    email(req.body.email),
    { redirectTo: callbackUrl(req, '/auth/reset-password') },
  );
  authError(error, 'Unable to send the reset link. Please try again later.');
  res.json({
    success: true,
    message: 'If an account exists for that email, a password reset link has been sent.',
  });
});
export const resetPassword = asyncHandler(async (req, res) => {
  const { error } = await requestSupabase(req, res).auth.updateUser({
    password: password(req.body.password),
  });
  authError(error, 'Unable to update your password. Please request a new reset link.');
  res.json({ success: true, message: 'Password updated successfully' });
});
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.id).select('+profile.resumeAssetId');
  if (!user) throw new HttpError(401, 'Please sign in');
  if (req.body.fullname !== undefined) user.fullname = text(req.body.fullname, 'name');
  if (req.body.email !== undefined && email(req.body.email) !== user.email)
    throw new HttpError(400, 'Email is managed by your verified authentication account');
  if (req.body.phoneNumber !== undefined) user.phoneNumber = phone(req.body.phoneNumber);
  if (req.body.bio !== undefined)
    user.profile.bio = text(req.body.bio, 'bio', { empty: true, max: 2000 });
  if (req.body.skills !== undefined) user.profile.skills = list(req.body.skills, 'skills');
  const oldResume = user.profile.resumeAssetId;
  const media = req.app.locals.media;
  let upload;
  try {
    if (req.file) {
      upload = await media.upload(req.file, 'resume');
      user.profile.resumeAssetId = upload.public_id;
      user.profile.resumeOriginalName = text(req.file.originalname, 'file name', { max: 255 });
    }
    await user.save();
  } catch (error) {
    if (upload) await media.destroy(upload.public_id, 'resume');
    throw error;
  }
  if (upload) await media.destroy(oldResume, 'resume');
  res.json({ success: true, message: 'Profile updated', user: publicUser(user) });
});
export const getOwnResume = asyncHandler(async (req, res) => {
  const user = await User.findById(req.id).select('+profile.resumeAssetId');
  if (!user?.profile?.resumeAssetId)
    throw new HttpError(
      404,
      'Resume not found. Please upload it again if it predates the upgrade.',
    );
  res
    .set('Cache-Control', 'no-store')
    .redirect(req.app.locals.media.resumeUrl(user.profile.resumeAssetId));
});

export const updatePhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a profile image');
  const user = await User.findById(req.id).select('+profile.photoAssetId');
  if (!user) throw new HttpError(401, 'Please sign in');
  const media = req.app.locals.media;
  const oldPhoto = user.profile.photoAssetId;
  const upload = await media.upload(req.file);
  try {
    user.profile.profilePhoto = upload.secure_url;
    user.profile.photoAssetId = upload.public_id;
    await user.save();
  } catch (error) {
    await media.destroy(upload.public_id);
    throw error;
  }
  await media.destroy(oldPhoto);
  res.json({ success: true, message: 'Profile photo updated', user: publicUser(user) });
});
