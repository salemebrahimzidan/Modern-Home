import { AlertCircle, Check, Trash2, X, type LucideIcon } from 'lucide-react'
import { useLocale } from '../../hooks/useLocale'
import { useToast, type ToastType } from '../../context/ToastContext'

const tone: Record<ToastType, { icon: LucideIcon; chip: string }> = {
  success: { icon: Check, chip: 'bg-[#fff1f2] text-[#e11d48]' },
  info: { icon: Trash2, chip: 'bg-[#f1f5f9] text-[#334155]' },
  error: { icon: AlertCircle, chip: 'bg-[#fef2f2] text-[#b42318]' },
}

export default function ToastViewport() {
  const { toasts, dismissToast } = useToast()
  const { t } = useLocale()

  if (toasts.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[60] flex flex-col items-center gap-2 px-3 sm:top-4 sm:px-4">
      {toasts.map((toast) => {
        const Icon = tone[toast.type].icon
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-3 font-['Cairo',var(--font-sans)] text-sm text-slate-900 shadow-[0_12px_30px_rgba(15,23,42,0.12)]"
            role="status"
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone[toast.type].chip}`}
            >
              <Icon size={16} aria-hidden />
            </span>
            <span className="min-w-0 flex-1 font-semibold leading-6">{toast.message}</span>
            <button
              type="button"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label={t('common.closeToast')}
              onClick={() => dismissToast(toast.id)}
            >
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
