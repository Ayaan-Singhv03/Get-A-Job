import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider, Link } from 'react-router-dom';
const Home = lazy(() => import('./components/Home'));
const Jobs = lazy(() => import('./components/Jobs'));
const Login = lazy(() => import('./components/auth/Login'));
const Signup = lazy(() => import('./components/auth/Signup'));
const ConfirmEmail = lazy(() => import('./components/auth/ConfirmEmail'));
const ResetPassword = lazy(() => import('./components/auth/ResetPassword'));
const EmailRequest = lazy(() => import('./components/auth/EmailRequest'));
const Profile = lazy(() => import('./components/Profile'));
const JobDescription = lazy(() => import('./components/JobDescription'));
const Companies = lazy(() => import('./components/admin/Companies'));
const CompanyCreate = lazy(() => import('./components/admin/CompanyCreate'));
const CompanySetup = lazy(() => import('./components/admin/CompanySetup'));
const AdminJobs = lazy(() => import('./components/admin/AdminJobs'));
const PostJob = lazy(() => import('./components/admin/PostJob'));
const JobApplicants = lazy(() => import('./components/admin/JobApplicants'));
import ProtectedRoute from './components/admin/ProtectedRoute';
import SessionGate from './components/SessionGate';
const recruiter = (element) => <ProtectedRoute>{element}</ProtectedRoute>;
const router = createBrowserRouter(
  [
    { path: '/', element: <Home /> },
    { path: '/jobs', element: <Jobs /> },
    { path: '/browse', element: <Jobs /> },
    { path: '/login', element: <Login /> },
    { path: '/signup', element: <Signup /> },
    { path: '/auth/confirm', element: <ConfirmEmail /> },
    { path: '/auth/resend', element: <EmailRequest /> },
    { path: '/auth/forgot-password', element: <EmailRequest recovery /> },
    { path: '/auth/reset-password', element: <ResetPassword /> },
    { path: '/description/:id', element: <JobDescription /> },
    {
      path: '/profile',
      element: (
        <ProtectedRoute role="student">
          <Profile />
        </ProtectedRoute>
      ),
    },
    { path: '/admin/companies', element: recruiter(<Companies />) },
    { path: '/admin/companies/create', element: recruiter(<CompanyCreate />) },
    { path: '/admin/companies/:id', element: recruiter(<CompanySetup />) },
    { path: '/admin/jobs', element: recruiter(<AdminJobs />) },
    { path: '/admin/jobs/create', element: recruiter(<PostJob />) },
    { path: '/admin/jobs/:id/applicants', element: recruiter(<JobApplicants />) },
    {
      path: '*',
      element: (
        <main className="not-found">
          <span className="not-found-flower" aria-hidden="true">
            ✳
          </span>
          <p className="eyebrow">A LITTLE OFF THE BEATEN PATH</p>
          <h1>Let’s find your way back.</h1>
          <p>This page has moved on. Your next opportunity is still out there.</p>
          <Link className="button-link" to="/">
            Return home
          </Link>
        </main>
      ),
    },
  ],
  {},
);
export default function App() {
  return (
    <SessionGate>
      <Suspense
        fallback={
          <p role="status" className="app-status">
            Loading page…
          </p>
        }
      >
        <RouterProvider router={router} />
      </Suspense>
    </SessionGate>
  );
}
