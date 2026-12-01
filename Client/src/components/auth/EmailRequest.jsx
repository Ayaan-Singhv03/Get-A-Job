import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import {
  useAuthConfigQuery,
  useResendConfirmationMutation,
  useForgotPasswordMutation,
  errorMessage,
} from '@/services/api';
import AuthLayout from '../design/AuthLayout';
import AuthNotice from './AuthNotice';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
export default function EmailRequest({ recovery = false }) {
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') || '');
  const config = useAuthConfigQuery();
  const [resend, resendState] = useResendConfirmationMutation();
  const [reset, resetState] = useForgotPasswordMutation();
  const state = recovery ? resetState : resendState;
  async function submit(event) {
    event.preventDefault();
    try {
      await (recovery ? reset : resend)({ email }).unwrap();
    } catch {
      /* Render request error. */
    }
  }
  return (
    <AuthLayout>
      <h1>{recovery ? 'A little fresh start.' : 'Let’s try that again.'}</h1>
      <p className="auth-description">
        {recovery
          ? 'Enter your account email. We’ll send a link to choose a new password.'
          : 'Need another confirmation email? We’ll help you finish setting up your account.'}
      </p>
      <AuthNotice query={config} />
      {state.isSuccess ? (
        <div className="auth-email-sent" role="status">
          <MailCheck size={30} />
          <p>{state.data.message}</p>
          <p className="auth-help-copy">
            Check your spam folder too. Wait a minute before requesting another message.
          </p>
        </div>
      ) : (
        <form onSubmit={submit}>
          <label>
            Email
            <Input
              required
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {state.error && <p role="alert">{errorMessage(state.error)}</p>}
          <Button disabled={state.isLoading || !config.data?.configured} type="submit">
            {state.isLoading ? 'Sending…' : recovery ? 'Send reset link' : 'Resend confirmation'}
          </Button>
        </form>
      )}
      <p className="auth-back-link">
        <Link to="/login">Back to login</Link>
      </p>
    </AuthLayout>
  );
}
