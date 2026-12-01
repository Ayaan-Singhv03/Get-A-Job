import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ShieldCheck } from 'lucide-react';
import { api, useVerifyEmailMutation, errorMessage } from '@/services/api';
import { setUser } from '@/redux/authSlice';
import AuthLayout from '../design/AuthLayout';
import { Button } from '../ui/button';
export default function ConfirmEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [token] = useState(() => new URLSearchParams(location.search).get('token_hash'));
  const [verify, { isLoading, error }] = useVerifyEmailMutation();
  // Remove the one-time token from history immediately; do not redeem it during render/effects.
  useEffect(() => {
    if (location.search || location.hash) navigate('/auth/confirm', { replace: true });
  }, [location.search, location.hash, navigate]);
  async function confirm() {
    try {
      const result = await verify({ token_hash: token, type: 'email' }).unwrap();
      dispatch(api.util.resetApiState());
      dispatch(setUser(result.user));
      navigate(result.user.role === 'recruiter' ? '/admin/jobs' : '/jobs', { replace: true });
    } catch {
      /* Show expired/invalid link without retrying automatically. */
    }
  }
  return (
    <AuthLayout>
      <span className="auth-success-icon">
        <ShieldCheck size={30} />
      </span>
      <h1>One last step.</h1>
      <p className="auth-description">Confirm your email to start your next chapter.</p>
      {token ? (
        <>
          {error && <p role="alert">{errorMessage(error)}</p>}
          <Button className="w-full" disabled={isLoading} onClick={confirm}>
            {isLoading ? 'Confirming…' : 'Confirm email'}
          </Button>
        </>
      ) : (
        <p role="alert">This link is missing its confirmation token. Please request a new one.</p>
      )}
      <p className="auth-back-link">
        <Link to="/auth/resend">Request a new confirmation</Link>
      </p>
    </AuthLayout>
  );
}
