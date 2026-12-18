import { useMemo, useState } from 'react'
import { BellRing, MessageCircle, Search, Users } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { buildWhatsAppUrl, formatKzt } from '../utils/helpers'

function monthsSince(dateStr: string): number {
  const d = new Date(dateStr)
  const diffDays = (Date.now() - d.getTime()) / (1000 * 3600 * 24)
  return Math.floor(diffDays / 30)
}

export function ClientsPage() {
  const { state, activeEnterpriseId } = useApp()
  const [search, setSearch] = useState('')

  const clients = useMemo(() => {
    return state.clients
      .filter((c) => c.enterpriseId === activeEnterpriseId)
      .filter((c) => {
        if (!search.trim()) return true
        const q = search.toLowerCase()
        return [c.name, c.phone, c.address, c.notes ?? '']
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
  }, [state.clients, activeEnterpriseId, search])

  const dueCount = clients.filter((c) => monthsSince(c.lastOrderDate) >= 6).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Клиенты (CRM)</h1>
          <p className="text-sm text-muted-foreground">
            База постоянных клиентов, история чеков и напоминания о повторной чистке через 6 месяцев.
          </p>
        </div>
        {dueCount > 0 && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-amber-100 px-3.5 py-2 text-xs font-bold text-amber-900">
            <BellRing className="h-4 w-4" />
            Пора напомнить о чистке: {dueCount} клиент(ов)
          </div>
        )}
      </div>

      <div className="panel p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
          <input
            className="field pl-9 text-xs"
            placeholder="Поиск по имени, телефону или адресу..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {clients.map((cl) => {
          const months = monthsSince(cl.lastOrderDate)
          const needsReminder = months >= 6
          const reminderText = `Здравствуйте, ${cl.name}! Прошло ${months} мес. с вашей последней чистки ковров в WASH МАСТЕР. Хотите освежить ковры со скидкой 10% для постоянных клиентов?`

          return (
            <div
              key={cl.id}
              className={`panel flex flex-col justify-between gap-3 p-4 ${
                needsReminder ? 'border-amber-400/80' : ''
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="font-bold text-foreground">{cl.name}</span>
                  </div>
                  {needsReminder && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      Прошло {months} мес.
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {cl.phone} · {cl.address}
                </div>
                {cl.notes && (
                  <div className="rounded-lg bg-background/70 px-2.5 py-1.5 text-xs text-muted-foreground">
                    {cl.notes}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                <div className="space-x-3 text-muted-foreground">
                  <span>
                    Заказов: <strong className="text-foreground">{cl.ordersCount}</strong>
                  </span>
                  <span>
                    Сумма: <strong className="text-foreground">{formatKzt(cl.totalSpent)}</strong>
                  </span>
                </div>
                <a
                  href={buildWhatsAppUrl(cl.phone, reminderText)}
                  target="_blank"
                  rel="noreferrer"
                  className={`btn min-h-8 px-3 py-1 text-xs ${
                    needsReminder ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {needsReminder ? 'Напомнить в WA' : 'WhatsApp'}
                </a>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
