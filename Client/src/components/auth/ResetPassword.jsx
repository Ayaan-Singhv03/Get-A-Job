import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useVerifyEmailMutation, useResetPasswordMutation, errorMessage } from '@/services/api';
import AuthLayout from '../design/AuthLayout';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const [verifiedOnArrival] = useState(
    () => new URLSearchParams(location.search).get('verified') === '1',
  );
  const [token] = useState(() => new URLSearchParams(location.search).get('token_hash'));
  const [verify, verification] = useVerifyEmailMutation();
  const [reset, state] = useResetPasswordMutation();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [formError, setFormError] = useState('');
  useEffect(() => {
    if (location.search || location.hash) navigate('/auth/reset-password', { replace: true });
  }, [location.search, location.hash, navigate]);
  async function openLink() {
    try {
      await verify({ token_hash: token, type: 'recovery' }).unwrap();
      // Reboot in-memory state after switching identity, without losing the reset step.
      // This flag is UI state only; the API still requires a verified session.
      window.location.replace('/auth/reset-password?verified=1');
    } catch {
      /* Show verification error. */
    }
  }
  async function submit(event) {
    event.preventDefault();
    if (password !== confirm) {
      setFormError('Your passwords do not match.');
      return;
    }
    setFormError('');
    try {
      await reset({ password }).unwrap();
    } catch {
      /* Show reset error. */
    }
  }
  return (
    <AuthLayout>
      <h1>{state.isSuccess ? 'A fresh start, secured.' : 'Choose a new password.'}</h1>
      <p className="auth-description">
        {state.isSuccess
          ? 'Your password is updated. You can return to your account.'
          : 'Make it something strong and unique to you.'}
      </p>
      {state.isSuccess ? (
        <Link className="button-link" to="/login">
          Continue to your account
        </Link>
      ) : !(verifiedOnArrival && user) ? (
        <>
          {verification.error && <p role="alert">{errorMessage(verification.error)}</p>}
          {token ? (
            <Button className="w-full" disabled={verification.isLoading} onClick={openLink}>
              {verification.isLoading ? 'Verifying…' : 'Verify reset link'}
            </Button>
          ) : (
            <p role="alert">This link is missing its reset token. Please request a new one.</p>
          )}
        </>
      ) : (
        <form onSubmit={submit}>
          <label>
            New password
            <Input
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label>
            Confirm new password
            <Input
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          {(formError || state.error) && (
            <p role="alert">{formError || errorMessage(state.error)}</p>
          )}
          <Button type="submit" disabled={state.isLoading}>
            {state.isLoading ? 'Updating…' : 'Update password'}
          </Button>
        </form>
      )}
      <p className="auth-back-link">
        <Link to="/auth/forgot-password">Request a new reset link</Link>
      </p>
    </AuthLayout>
  );
}
