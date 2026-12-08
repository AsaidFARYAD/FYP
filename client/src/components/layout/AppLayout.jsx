import { Suspense, useState } from 'react';
import { Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { resendVerification } from '../../api/auth.js';
import NavBar from './NavBar.jsx';
import Footer from './Footer.jsx';

// FR-1.3: an unverified member can browse, but must verify before posting jobs,
// sending offers or publishing a shop (D-21). This banner says so.
function VerifyBanner({ email }) {
  const { t } = useTranslation();
  const [state, setState] = useState('idle');
  const resend = async () => {
    setState('sending');
    try { await resendVerification(email); setState('sent'); } catch { setState('idle'); }
  };
  return (
    <div role="status" className="border-b border-saffron/40 bg-saffron-tint">
      <p className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5 text-sm text-ink lg:px-8">
        {t('auth.verify.banner')}
        {state === 'sent' ? (
          <span className="font-semibold text-forest">{t('auth.verify.resent')}</span>
        ) : (
          <button type="button" onClick={resend} disabled={state === 'sending'} className="min-h-10 font-semibold text-forest underline">{t('auth.verify.resend')}</button>
        )}
      </p>
    </div>
  );
}

export default function AppLayout() {
  const { user, role } = useAuth();
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar role={role} />
      {user && !user.emailVerified && <VerifyBanner email={user.email} />}
      <main className="flex-1">
        {/* Shown for a moment while a page that loads on demand is downloaded. */}
        <Suspense fallback={<p className="px-5 py-24 text-center text-stone">…</p>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
