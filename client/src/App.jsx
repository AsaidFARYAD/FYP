// App root: global providers + the router.
import { RouterProvider } from 'react-router';
import { ToastProvider } from './components/ui/index.js';
import { router } from './routes/router.jsx';

export default function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  );
}
