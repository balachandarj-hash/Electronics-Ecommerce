import React from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useStore } from '../context/StoreContext'

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useStore()
  if (toasts.length === 0) return null

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => {
        const Icon =
          t.type === 'success'
            ? CheckCircle2
            : t.type === 'warning'
              ? AlertTriangle
              : t.type === 'error'
                ? XCircle
                : Info
        const iconColor =
          t.type === 'success'
            ? '#34d399'
            : t.type === 'warning'
              ? '#fbbf24'
              : t.type === 'error'
                ? '#f87171'
                : '#60a5fa'

        return (
          <div key={t.id} className={`toast-item ${t.type}`}>
            <Icon size={18} color={iconColor} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t.title}</div>
              {t.description && (
                <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 2 }}>{t.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', padding: 2 }}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
