// Short pop-up notifications: const toast = useToast(); toast.success('Saved').
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CircleCheck, CircleAlert, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const ToastContext = createContext(null);

const STYLES = {
  success: { icon: CircleCheck, className: 'text-success-700' },
  error: { icon: CircleAlert, className: 'text-danger-700' },
  info: { icon: Info, className: 'text-brand-700' },
};

export function ToastProvider({ children }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((x) => x.id !== id)), []);

  const show = useCallback((type, message) => {
    const id = crypto.randomUUID();
    setToasts((list) => [...list.slice(-2), { id, type, message }]);
    setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);

  const api = useMemo(() => ({
    success: (m) => show('success', m),
    error: (m) => show('error', m),
    info: (m) => show('info', m),
  }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:items-end sm:pe-6" aria-live="polite">
        {toasts.map(({ id, type, message }) => {
          const { icon: Icon, className } = STYLES[type];
          return (
            <div key={id} className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-lift animate-fade-up" role="status">
              <Icon className={cn('mt-0.5 size-5 shrink-0', className)} aria-hidden />
              <p className="flex-1 text-sm text-ink">{message}</p>
              <button type="button" onClick={() => dismiss(id)} className="text-ink-subtle hover:text-ink" aria-label={t('common.close')}>
                <X className="size-4" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
