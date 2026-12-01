import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { toast } from 'sonner';
import { useUpdateProfileMutation, useUpdatePhotoMutation, errorMessage } from '@/services/api';
import { setUser } from '@/redux/authSlice';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Input } from './ui/input';
import { Button } from './ui/button';
export default function UpdateProfileDialog({ open, setOpen }) {
  const user = useSelector((state) => state.auth.user);
  const [update, { isLoading, error }] = useUpdateProfileMutation();
  const [photo, photoState] = useUpdatePhotoMutation();
  const [fileError, setFileError] = useState('');
  const dispatch = useDispatch();
  async function submit(event) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    const file = body.get('file');
    if (!file?.size) body.delete('file');
    if (file?.size > 5 * 1024 * 1024) {
      setFileError('Resume must be at most 5 MB.');
      return;
    }
    setFileError('');
    try {
      const result = await update(body).unwrap();
      dispatch(setUser(result.user));
      setOpen(false);
      toast.success('Profile updated');
    } catch {
      /* Keep the form and error visible. */
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update profile</DialogTitle>
          <DialogDescription>
            Update your details and optionally replace your PDF resume.
          </DialogDescription>
        </DialogHeader>
        <p className="auth-help-copy">Verified account email: {user?.email}</p>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            const body = new FormData(event.currentTarget);
            try {
              const result = await photo(body).unwrap();
              dispatch(setUser(result.user));
              toast.success('Profile photo updated');
            } catch {
              /* Render upload error. */
            }
          }}
          className="profile-photo-form"
        >
          <label>
            Profile photo (JPG, PNG, WebP; up to 5 MB)
            <Input name="file" type="file" accept="image/jpeg,image/png,image/webp" required />
          </label>
          {photoState.error && <p role="alert">{errorMessage(photoState.error)}</p>}
          <Button type="submit" variant="outline" disabled={photoState.isLoading}>
            {photoState.isLoading ? 'Uploading…' : 'Upload photo'}
          </Button>
        </form>
        <form key={`${open}-${user?._id}`} onSubmit={submit} className="space-y-4">
          {[
            ['fullname', 'Full name', user?.fullname, 'text'],
            ['phoneNumber', 'Phone number', user?.phoneNumber, 'tel'],
            ['bio', 'Bio', user?.profile?.bio, 'text'],
            ['skills', 'Skills (comma separated)', user?.profile?.skills?.join(', '), 'text'],
          ].map(([name, label, value, type]) => (
            <label className="block" key={name}>
              {label}
              <Input
                name={name}
                type={type}
                defaultValue={value || ''}
                required={['fullname', 'email', 'phoneNumber'].includes(name)}
                maxLength={name === 'bio' ? 2000 : undefined}
              />
            </label>
          ))}
          <label className="block">
            Resume (PDF, up to 5 MB)
            <Input type="file" name="file" accept="application/pdf" />
          </label>
          {(error || fileError) && <p role="alert">{fileError || errorMessage(error)}</p>}
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Saving…' : 'Save profile'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
