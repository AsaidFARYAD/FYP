// All client routes in one place. Screens not built yet point to ComingSoonPage
// so every navigation link leads somewhere honest (Phase 3 replaces them).
import { createBrowserRouter } from 'react-router';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import HomePage from '../pages/public/HomePage.jsx';
import ComingSoonPage from '../pages/public/ComingSoonPage.jsx';

const routes = [
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '*', element: <ComingSoonPage /> },
    ],
  },
];

// Design-system showcase: development builds only, never shipped to production.
if (import.meta.env.DEV) {
  routes.unshift({
    path: '/design-system',
    lazy: async () => ({ Component: (await import('../pages/dev/DesignSystemPage.jsx')).default }),
  });
}

export const router = createBrowserRouter(routes);
