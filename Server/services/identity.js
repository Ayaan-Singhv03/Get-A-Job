import { User } from '../models/user.model.js';
import { email, phone, text, HttpError } from '../utils/http.js';
import { ROLES } from '../utils/constants.js';
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export async function resolveIdentity(identity) {
  if (!identity || !uuid.test(identity.id) || !identity.email || !identity.email_confirmed_at)
    throw new HttpError(401, 'A verified email account is required');
  const address = email(identity.email);
  let user = await User.findOne({ supabaseId: identity.id });
  if (user) {
    // Supabase is authoritative for verified emails; local roles never follow editable metadata.
    if (user.email !== address) {
      if (await User.exists({ email: address, _id: { $ne: user._id } }))
        throw new HttpError(
          409,
          'Your verified email conflicts with another profile. Please contact support.',
        );
      user.email = address;
      await user.save();
    }
    return user;
  }
  // A verified email can claim its existing, unlinked legacy profile, preserving all Mongo IDs.
  user = await User.findOne({ email: address }).select('+supabaseId');
  if (user) {
    if (user.supabaseId && user.supabaseId !== identity.id)
      throw new HttpError(
        409,
        'This profile is already linked to a different account. Please contact support.',
      );
    const linked = await User.findOneAndUpdate(
      { _id: user._id, $or: [{ supabaseId: { $exists: false } }, { supabaseId: identity.id }] },
      { $set: { supabaseId: identity.id }, $unset: { password: '' } },
      { new: true, runValidators: true },
    );
    if (!linked)
      throw new HttpError(
        409,
        'This profile is already linked to a different account. Please contact support.',
      );
    return linked;
  }
  const metadata = identity.user_metadata || {};
  if (!ROLES.includes(metadata.role))
    throw new HttpError(409, 'Your account profile is incomplete. Please contact support.');
  const values = {
    supabaseId: identity.id,
    email: address,
    fullname: text(metadata.fullname, 'name'),
    phoneNumber: phone(metadata.phoneNumber),
    role: metadata.role,
  };
  try {
    return await User.create(values);
  } catch (error) {
    if (error.code === 11000) {
      const existing = await User.findOne({ supabaseId: identity.id });
      if (existing) return existing;
    }
    throw error;
  }
}
