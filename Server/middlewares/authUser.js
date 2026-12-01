import { asyncHandler, HttpError } from '../utils/http.js';
import {
  requestSupabase,
  hasAuthCookies,
  clearAuthCookies,
  authError,
} from '../services/supabase.js';
import { resolveIdentity } from '../services/identity.js';
const authUser = asyncHandler(async (req, res, next) => {
  if (!hasAuthCookies(req)) throw new HttpError(401, 'Please sign in');
  const { data, error } = await requestSupabase(req, res).auth.getUser();
  if (error || !data?.user) {
    if (error && (!error.status || error.status >= 500 || error.name === 'AuthRetryableFetchError'))
      authError(error);
    clearAuthCookies(req, res);
    throw new HttpError(401, 'Your session has expired. Please sign in again.');
  }
  req.user = await resolveIdentity(data.user);
  req.id = req.user.id;
  next();
});
export const requireRole = (role) => (req, _res, next) => {
  if (req.user?.role !== role)
    return next(new HttpError(403, 'You do not have access to this action'));
  next();
};
export default authUser;
