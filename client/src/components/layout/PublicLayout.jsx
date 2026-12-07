// Shell for public pages: top navigation, page content, footer.
import { Outlet, useLocation, ScrollRestoration } from 'react-router';
import { Navbar } from './Navbar.jsx';
import { Footer } from './Footer.jsx';

export function PublicLayout() {
  const { pathname } = useLocation();
  const overHero = pathname === '/';
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar overHero={overHero} />
      <main id="main" className={overHero ? 'flex-1' : 'flex-1 pt-16 lg:pt-18'}>
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
