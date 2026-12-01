import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { LogOut, Menu, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage, useLogoutMutation } from '@/services/api';
import { setUser } from '@/redux/authSlice';
import Brand from '../design/Brand';
import { Button } from '../ui/button';
export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [logout, { isLoading }] = useLogoutMutation();
  async function signOut() {
    try {
      await logout().unwrap();
      dispatch(setUser(null));
      dispatch(api.util.resetApiState());
      navigate('/login', { replace: true });
      setMenuOpen(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  const links =
    user?.role === 'recruiter'
      ? [
          ['/admin/jobs', 'My jobs'],
          ['/admin/companies', 'Companies'],
        ]
      : [
          ['/jobs', 'Find a job'],
          ['/browse', 'Explore opportunities'],
          ...(user ? [['/profile', 'Profile']] : []),
        ];
  return (
    <header className="site-header">
      <nav aria-label="Main navigation" className="site-nav">
        <Brand />
        <div className="desktop-nav">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {label}
            </NavLink>
          ))}
        </div>
        <div className="nav-account">
          {user ? (
            <>
              <span className="account-avatar" aria-hidden="true">
                {user.fullname.slice(0, 1)}
              </span>
              <span className="account-name">
                {user.fullname}
                <small>
                  {user.role === 'recruiter' ? 'Recruiter workspace' : 'Your next chapter'}
                </small>
              </span>
              <Button
                variant="ghost"
                className="logout-button"
                disabled={isLoading}
                onClick={signOut}
              >
                <LogOut size={16} />
                <span>Logout</span>
              </Button>
            </>
          ) : (
            <>
              <Link className="nav-login" to="/login">
                Login
              </Link>
              <Link className="button-link" to="/signup">
                Get started
              </Link>
            </>
          )}
        </div>
        <button
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>
      {menuOpen && (
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="mobile-nav">
          {links.map(([to, label]) => (
            <NavLink to={to} key={to} onClick={() => setMenuOpen(false)}>
              {label}
            </NavLink>
          ))}
          {!user && (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)}>
                Login
              </Link>
              <Link to="/signup" onClick={() => setMenuOpen(false)}>
                Create an account
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
