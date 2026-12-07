// All routes. Pages that are not built yet render ComingSoonPage with their increment,
// taken from routes/navigation.js so the two lists cannot disagree.
import { Route, Routes } from 'react-router';
import AppLayout from '../components/layout/AppLayout.jsx';
import HomePage from '../pages/public/HomePage.jsx';
import ComingSoonPage from '../pages/public/ComingSoonPage.jsx';
import NotFoundPage from '../pages/public/NotFoundPage.jsx';
import { NAV_LINKS } from './navigation.js';

const planned = new Map();
for (const links of Object.values(NAV_LINKS)) {
  for (const { to, increment } of links) planned.set(to.split('?')[0], increment);
}
// Pages reached from buttons rather than the navigation bar.
for (const [path, increment] of [['/login', 1], ['/register', 1], ['/notifications', 5], ['/account', 1], ['/providers/:id', 2]]) {
  planned.set(path, increment);
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        {[...planned].map(([path, increment]) => (
          <Route key={path} path={path} element={<ComingSoonPage increment={increment} />} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
