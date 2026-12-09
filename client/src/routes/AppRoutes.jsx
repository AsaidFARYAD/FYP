// All routes. Pages that are not built yet (PLANNED_PAGES in navigation.js) show
// "Coming soon". Pages that only some roles may use are wrapped in RequireRole (FR-1.5).
import { lazy } from 'react';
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
// Pages with the map are loaded only when opened, so the home page does not have to
// download the map library (Leaflet) first.
const SearchPage = lazy(() => import('../pages/public/SearchPage.jsx'));
const ProviderPage = lazy(() => import('../pages/public/ProviderPage.jsx'));
const AccountPage = lazy(() => import('../pages/account/AccountPage.jsx'));
const ProviderProfilePage = lazy(() => import('../pages/provider/ProviderProfilePage.jsx'));
const VerificationPage = lazy(() => import('../pages/provider/VerificationPage.jsx'));
// Increment 3: jobs and offers
const PostJobPage = lazy(() => import('../pages/user/PostJobPage.jsx'));
const MyJobsPage = lazy(() => import('../pages/user/MyJobsPage.jsx'));
const JobPage = lazy(() => import('../pages/user/JobPage.jsx'));
const ProviderDashboardPage = lazy(() => import('../pages/provider/ProviderDashboardPage.jsx'));
const ProviderWorkPage = lazy(() => import('../pages/provider/ProviderWorkPage.jsx'));
const ProviderJobPage = lazy(() => import('../pages/provider/ProviderJobPage.jsx'));
const NotificationsPage = lazy(() => import('../pages/account/NotificationsPage.jsx'));
// Increment 5: shops, reviews
const ShopsPage = lazy(() => import('../pages/public/ShopsPage.jsx'));
const ShopPage = lazy(() => import('../pages/public/ShopPage.jsx'));
const MyShopPage = lazy(() => import('../pages/shopOwner/MyShopPage.jsx'));
const CataloguePage = lazy(() => import('../pages/shopOwner/CataloguePage.jsx'));
const PromotionsPage = lazy(() => import('../pages/shopOwner/PromotionsPage.jsx'));
const ReceivedReviewsPage = lazy(() => import('../pages/account/ReceivedReviewsPage.jsx'));
// Increment 6: administration (Module 9)
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage.jsx'));
const VerificationsPage = lazy(() => import('../pages/admin/VerificationsPage.jsx'));
const ShopApprovalsPage = lazy(() => import('../pages/admin/ShopApprovalsPage.jsx'));
const ReportsPage = lazy(() => import('../pages/admin/ReportsPage.jsx'));
const MembersPage = lazy(() => import('../pages/admin/MembersPage.jsx'));
const CategoriesPage = lazy(() => import('../pages/admin/CategoriesPage.jsx'));
const AiModelPage = lazy(() => import('../pages/admin/AiModelPage.jsx'));
const SettingsPage = lazy(() => import('../pages/admin/SettingsPage.jsx'));
import RequireRole from './RequireRole.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { homeForRole } from '../utils/validation.js';
import { PLANNED_PAGES, SIGNED_IN } from './navigation.js';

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
        {/* Increment 2: search and discovery (FR-1.7 to FR-1.9, FR-2.1 to FR-2.5) */}
        <Route path="search" element={<SearchPage />} />
        <Route path="map" element={<SearchPage initialView="map" />} />
        <Route path="providers/:id" element={<ProviderPage />} />
        <Route path="account" element={<RequireRole roles={SIGNED_IN}><AccountPage /></RequireRole>} />
        <Route path="provider/profile" element={<RequireRole roles={['provider']}><ProviderProfilePage /></RequireRole>} />
        <Route path="provider/verification" element={<RequireRole roles={['provider']}><VerificationPage /></RequireRole>} />
        {/* Increment 3: jobs, offers, hiring, provider dashboard (FR-3.x, FR-4.x), notifications (FR-8.1) */}
        <Route path="jobs/new" element={<RequireRole roles={['user']}><PostJobPage /></RequireRole>} />
        <Route path="jobs" element={<RequireRole roles={['user']}><MyJobsPage /></RequireRole>} />
        <Route path="jobs/:id" element={<RequireRole roles={['user']}><JobPage /></RequireRole>} />
        <Route path="provider" element={<RequireRole roles={['provider']}><ProviderDashboardPage /></RequireRole>} />
        <Route path="provider/requests" element={<RequireRole roles={['provider']}><ProviderWorkPage /></RequireRole>} />
        <Route path="provider/jobs/:id" element={<RequireRole roles={['provider']}><ProviderJobPage /></RequireRole>} />
        <Route path="notifications" element={<RequireRole roles={SIGNED_IN}><NotificationsPage /></RequireRole>} />
        {/* Increment 5: shops (FR-5.x), reviews and reports (FR-7.x) */}
        <Route path="shops" element={<ShopsPage />} />
        <Route path="shops/:id" element={<ShopPage />} />
        <Route path="shop" element={<RequireRole roles={['shop_owner']}><MyShopPage /></RequireRole>} />
        <Route path="shop/catalogue" element={<RequireRole roles={['shop_owner']}><CataloguePage /></RequireRole>} />
        <Route path="shop/promotions" element={<RequireRole roles={['shop_owner']}><PromotionsPage /></RequireRole>} />
        <Route path="shop/reviews" element={<RequireRole roles={['shop_owner']}><ReceivedReviewsPage /></RequireRole>} />
        <Route path="provider/reviews" element={<RequireRole roles={['provider']}><ReceivedReviewsPage /></RequireRole>} />
        {/* Increment 6: administration (FR-9.1 to FR-9.6, FR-6.6) */}
        <Route path="admin" element={<RequireRole roles={['admin']}><AdminDashboardPage /></RequireRole>} />
        <Route path="admin/verifications" element={<RequireRole roles={['admin']}><VerificationsPage /></RequireRole>} />
        <Route path="admin/shops" element={<RequireRole roles={['admin']}><ShopApprovalsPage /></RequireRole>} />
        <Route path="admin/reports" element={<RequireRole roles={['admin']}><ReportsPage /></RequireRole>} />
        <Route path="admin/users" element={<RequireRole roles={['admin']}><MembersPage /></RequireRole>} />
        <Route path="admin/categories" element={<RequireRole roles={['admin']}><CategoriesPage /></RequireRole>} />
        <Route path="admin/ai-model" element={<RequireRole roles={['admin']}><AiModelPage /></RequireRole>} />
        <Route path="admin/settings" element={<RequireRole roles={['admin']}><SettingsPage /></RequireRole>} />
        {PLANNED_PAGES.map(({ path, increment, roles }) => {
          let page = <ComingSoonPage increment={increment} />;
          if (roles) page = <RequireRole roles={roles}>{page}</RequireRole>;
          return <Route key={path} path={path} element={page} />;
        })}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
