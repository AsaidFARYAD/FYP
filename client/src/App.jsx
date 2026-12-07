// Setup check screen only. Routing, AuthContext and real pages come in Increment 1.
import en from './i18n/locales/en.json';

export default function App() {
  return (
    <main className="min-h-screen grid place-items-center bg-surface p-6">
      <div className="card-3d max-w-md w-full p-8 text-center">
        <h1 className="text-2xl font-bold text-ink">{en.app.name}</h1>
        <p className="mt-2 text-ink-muted">{en.setup.ready}</p>
      </div>
    </main>
  );
}
