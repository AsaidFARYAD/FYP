// All routes. Pages that are not built yet render ComingSoonPage with their increment,
// taken from routes/navigation.js so the two lists cannot disagree. Pages that only some
// roles may use are wrapped in RequireRole (FR-1.5).
import { Navigate, Route, Routes } from 'react-router';
import AppLayout from '../components/layout/AppLayout.jsx';
import HomePage from '../pages/public/HomePage.jsx';
import ComingSoonPage from '../pages/public/ComingSoonPage.jsx';
import NotFoundPage from '../pages/public/NotFoundPage.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import RegisterPage from '../pages/auth/RegisterPage.jsx';
import VerifyEmailPage from '../pages/auth/VerifyEmailPage.jsx';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage.jsx';
import RequireRole from './RequireRole.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { homeForRole } from '../utils/validation.js';
import { plannedPages } from './navigation.js';

// Login and sign-up make no sense when already signed in.
function GuestOnly({ children }) {
  const { isSignedIn, role } = useAuth();
  return isSignedIn ? <Navigate to={homeForRole(role)} replace /> : children;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<GuestOnly><LoginPage /></GuestOnly>} />
        <Route path="register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        {plannedPages().map(({ path, increment, roles }) => {
          const page = <ComingSoonPage increment={increment} />;
          return <Route key={path} path={path} element={roles ? <RequireRole roles={roles}>{page}</RequireRole> : page} />;
        })}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
