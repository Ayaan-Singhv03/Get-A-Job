import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSessionQuery } from '@/services/api';
import { setUser } from '@/redux/authSlice';
export default function SessionGate({ children }) {
  const { data, error, isLoading, refetch } = useSessionQuery(undefined, {
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const sessionUser = error?.status === 401 ? null : data?.user || null;
  useEffect(() => {
    dispatch(setUser(sessionUser));
  }, [sessionUser, dispatch]);
  if (isLoading || user !== sessionUser)
    return (
      <p role="status" className="app-status">
        Checking your session…
      </p>
    );
  if (error && error.status !== 401)
    return (
      <div role="alert" className="app-status">
        Unable to check your session.{' '}
        <button className="button-link" onClick={refetch}>
          Retry
        </button>
      </div>
    );
  return children;
}
