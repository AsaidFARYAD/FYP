import { Outlet } from 'react-router';
import NavBar from './NavBar.jsx';
import Footer from './Footer.jsx';

// Until AuthContext exists (Increment 1 front end), everyone sees the guest navigation.
export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
