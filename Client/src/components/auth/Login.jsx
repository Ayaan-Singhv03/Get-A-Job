import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { api, errorMessage, useLoginMutation, useAuthConfigQuery } from '@/services/api';
import { setUser } from '@/redux/authSlice';
import AuthLayout from '../design/AuthLayout';
import AuthNotice from './AuthNotice';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
export default function Login() {
  const config = useAuthConfigQuery();
  const [input, setInput] = useState({ email: '', password: '' });
  const [login, { isLoading, error }] = useLoginMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((state) => state.auth.user);
  if (user) return <Navigate to={user.role === 'recruiter' ? '/admin/jobs' : '/jobs'} replace />;
  async function submit(event) {
    event.preventDefault();
    try {
      const result = await login(input).unwrap();
      dispatch(api.util.resetApiState());
      dispatch(setUser(result.user));
      const from = location.state?.from;
      const allowed =
        typeof from === 'string' &&
        from.startsWith('/') &&
        !from.startsWith('//') &&
        !['/login', '/signup'].includes(from);
      navigate(allowed ? from : result.user.role === 'recruiter' ? '/admin/jobs' : '/jobs', {
        replace: true,
      });
    } catch {
      /* Render the mutation error below. */
    }
  }
  return (
    <AuthLayout>
      <h1>Welcome back.</h1>
      <p className="auth-description">Good to see you. Let’s pick up where you left off.</p>
      <AuthNotice query={config} />
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          Email
          <Input
            autoComplete="email"
            type="email"
            required
            value={input.email}
            onChange={(e) => setInput({ ...input, email: e.target.value })}
          />
        </label>
        <label className="block">
          Password
          <Input
            autoComplete="current-password"
            type="password"
            required
            value={input.password}
            onChange={(e) => setInput({ ...input, password: e.target.value })}
          />
        </label>
        <div className="auth-assistance">
          <Link to="/auth/forgot-password">Forgot password?</Link>
          <Link to="/auth/resend">Resend confirmation</Link>
        </div>
        {error && <p role="alert">{errorMessage(error)}</p>}
        <Button type="submit" disabled={isLoading || !config.data?.configured}>
          {isLoading ? 'Signing in…' : 'Login'}
        </Button>
        <p>
          New here?{' '}
          <Link className="underline" to="/signup">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
