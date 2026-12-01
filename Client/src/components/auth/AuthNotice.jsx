export default function AuthNotice({ query }) {
  if (query.error)
    return (
      <p role="alert">
        Unable to check sign-in availability.{' '}
        <button type="button" className="text-link" onClick={query.refetch}>
          Retry
        </button>
      </p>
    );
  if (query.data && !query.data.configured)
    return (
      <p role="status" className="auth-notice">
        Sign-in is being set up. You can still explore public jobs. Please try again later.
      </p>
    );
  return null;
}
