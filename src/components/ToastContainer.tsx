import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { useApp } from '../store/AppContext'

export function ToastContainer() {
  const { toasts } = useApp()
  if (toasts.length === 0) return null
  return (
    <div className="no-print fixed right-4 bottom-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="panel flex items-center gap-2.5 px-4 py-3 text-sm font-medium shadow-lg"
        >
          {t.kind === 'success' && <CheckCircle2 className="h-4 w-4 text-primary" />}
          {t.kind === 'error' && <XCircle className="h-4 w-4 text-destructive" />}
          {t.kind === 'info' && <Info className="h-4 w-4 text-sky-600" />}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  )
}
