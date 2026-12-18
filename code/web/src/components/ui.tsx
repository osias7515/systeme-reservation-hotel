import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Inbox, Loader2, X } from 'lucide-react';

export function Spinner({ className = '' }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} size={18} />;
}

export function PageLoader({ label = 'Chargement' }: { label?: string }) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-4">
      <Spinner className="text-brass" />
      <span className="label">{label}</span>
    </div>
  );
}

const tones: Record<string, string> = {
  confirmed: 'bg-brass/12 text-[#7d6135] border-brass/35',
  checked_in: 'bg-night/8 text-night border-night/25',
  completed: 'bg-ash/10 text-ash border-ash/25',
  cancelled: 'bg-terracotta/10 text-terracotta border-terracotta/25',
  available: 'bg-sea/10 text-sea border-sea/25',
  maintenance: 'bg-terracotta/10 text-terracotta border-terracotta/25',
  hidden: 'bg-ash/10 text-ash border-ash/25',
};

export function StatusBadge({
  children,
  tone,
  className = '',
}: {
  children: ReactNode;
  tone: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap ${
        tones[tone] ?? tones.hidden
      } ${className}`}
    >
      <span className="h-1 w-1 rounded-full bg-current opacity-70" />
      {children}
    </span>
  );
}

export function ErrorNote({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex items-start gap-3 border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm text-terracotta">
      <AlertCircle size={17} className="mt-0.5 shrink-0" />
      <div className="flex-1">{message}</div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] underline underline-offset-4"
        >
          Réessayer
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
  icon,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-5 text-ash/60">{icon ?? <Inbox size={30} />}</div>
      <p className="font-display text-xl">{title}</p>
      {text && <p className="mt-2 max-w-sm text-sm text-ash">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
  className = '',
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label mb-1.5 block">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ash">{hint}</span>}
    </label>
  );
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6"
          data-lenis-prevent
        >
          <motion.button
            type="button"
            aria-label="Fermer"
            className="absolute inset-0 bg-ink/55 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`relative z-10 max-h-[92vh] w-full overflow-y-auto bg-paper p-6 shadow-panel sm:p-8 ${
              wide ? 'max-w-4xl' : 'max-w-lg'
            }`}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mb-6 flex items-start justify-between gap-6 border-b border-ink/10 pb-4">
              <div>
                {eyebrow && <p className="label mb-2">{eyebrow}</p>}
                <h2 className="font-display text-2xl sm:text-3xl">{title}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center border border-ink/15 transition hover:bg-ink hover:text-paper"
                aria-label="Fermer"
              >
                <X size={15} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = 'Confirmer',
  danger = true,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  text: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} eyebrow="Confirmation">
      <p className="text-sm text-ash">{text}</p>
      <div className="mt-8 flex justify-end gap-3">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Annuler
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'bg-terracotta text-white' : 'btn-dark'}`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy && <Spinner />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div>
        <p className="label mb-2">{eyebrow}</p>
        <h1 className="font-display text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-xl text-sm text-ash">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
