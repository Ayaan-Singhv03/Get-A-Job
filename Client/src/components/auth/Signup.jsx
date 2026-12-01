import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { MailCheck } from 'lucide-react';
import { api, errorMessage, useSignupMutation, useAuthConfigQuery } from '@/services/api';
import { setUser } from '@/redux/authSlice';
import AuthLayout from '../design/AuthLayout';
import AuthNotice from './AuthNotice';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
export default function Signup() {
  const [signup, { isLoading, error }] = useSignupMutation();
  const [input, setInput] = useState({
    fullname: '',
    email: '',
    phoneNumber: '',
    password: '',
    role: 'student',
  });
  const [sent, setSent] = useState(false);
  const config = useAuthConfigQuery();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  if (user) return <Navigate to={user.role === 'recruiter' ? '/admin/jobs' : '/jobs'} replace />;
  async function submit(event) {
    event.preventDefault();
    try {
      const result = await signup(input).unwrap();
      if (result.verificationRequired) {
        setSent(true);
      } else {
        dispatch(api.util.resetApiState());
        dispatch(setUser(result.user));
        navigate(result.user.role === 'recruiter' ? '/admin/jobs' : '/jobs', { replace: true });
      }
    } catch {
      /* Render provider error. */
    }
  }
  if (sent)
    return (
      <AuthLayout signup>
        <span className="auth-success-icon">
          <MailCheck size={30} />
        </span>
        <h1>Check your inbox.</h1>
        <p className="auth-description">
          If this email can be registered, we’ve sent a confirmation link to{' '}
          <strong>{input.email}</strong>. Open it to finish setting up your account.
        </p>
        <p className="auth-help-copy">
          Already have an account? Sign in or request a password reset instead. Check spam if you
          don’t see the email.
        </p>
        <Link className="button-link" to={`/auth/resend?email=${encodeURIComponent(input.email)}`}>
          Resend confirmation
        </Link>
        <p className="auth-back-link">
          <Link to="/login">Back to login</Link>
        </p>
      </AuthLayout>
    );
  return (
    <AuthLayout signup>
      <h1>A fresh start.</h1>
      <p className="auth-description">A few details today. A world of possibility tomorrow.</p>
      <AuthNotice query={config} />
      <form onSubmit={submit}>
        {[
          ['fullname', 'Full name', 'text', 'name'],
          ['email', 'Email', 'email', 'email'],
          ['phoneNumber', 'Phone number', 'tel', 'tel'],
          ['password', 'Password', 'password', 'new-password'],
        ].map(([name, label, type, autoComplete]) => (
          <label key={name} className="block">
            {label}
            <Input
              name={name}
              type={type}
              required
              minLength={name === 'password' ? 8 : undefined}
              maxLength={
                name === 'password' ? 72 : name === 'fullname' ? 200 : name === 'email' ? 254 : 25
              }
              autoComplete={autoComplete}
              value={input[name]}
              onChange={(e) => setInput({ ...input, [name]: e.target.value })}
            />
          </label>
        ))}
        <label htmlFor="signup-role">
          Account type
          <select
            id="signup-role"
            name="role"
            className="block w-full"
            value={input.role}
            onChange={(e) => setInput({ ...input, role: e.target.value })}
          >
            <option value="student">Student</option>
            <option value="recruiter">Recruiter</option>
          </select>
        </label>
        <p className="auth-help-copy">
          Use at least 8 characters for your password. You can add your photo and resume after
          confirming your email.
        </p>
        {error && <p role="alert">{errorMessage(error)}</p>}
        <Button disabled={isLoading || !config.data?.configured} type="submit">
          {isLoading ? 'Creating account…' : 'Create account'}
        </Button>
        <p>
          Have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
