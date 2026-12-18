import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Ban,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  History,
  MapPin,
  MessageCircle,
  QrCode,
  Search,
} from 'lucide-react'
import { QrTagModal } from '../components/QrTagModal'
import { useApp } from '../store/AppContext'
import type { Order, OrderStatus } from '../types'
import {
  build2GisUrl,
  buildOrderWaMessage,
  buildWhatsAppUrl,
  calcOrderArea,
  calcOrderTotal,
  exportOrdersToCsv,
  formatDateTime,
  formatKzt,
  hasManualPriceAdjustment,
  ROLE_LABELS,
  STATUS_META,
} from '../utils/helpers'

export function OrdersPage() {
  const {
    state,
    activeEnterprise,
    activeEnterpriseId,
    cancelOrderWithReason,
    highlightedScan,
    openClientTracker,
  } = useApp()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [qrOrder, setQrOrder] = useState<Order | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null)
  const [cancelReason, setCancelReason] = useState('')

  useEffect(() => {
    if (highlightedScan?.orderId) {
      setExpandedId(highlightedScan.orderId)
    }
  }, [highlightedScan])

  const staffMap = useMemo(
    () => new Map(state.staff.map((s) => [s.id, s.name])),
    [state.staff]
  )
  const tariffMap = useMemo(
    () => new Map(state.tariffs.map((t) => [t.id, t.name])),
    [state.tariffs]
  )

  const orders = useMemo(() => {
    return state.orders
      .filter((o) => o.enterpriseId === activeEnterpriseId)
      .filter((o) => (statusFilter === 'all' ? true : o.status === statusFilter))
      .filter((o) => {
        if (!query.trim()) return true
        const q = query.trim().toLowerCase()
        return [
          String(o.orderNo),
          o.clientName,
          o.clientPhone,
          o.address,
          o.comment ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
  }, [state.orders, activeEnterpriseId, statusFilter, query])

  const submitCancel = (e: React.FormEvent) => {
    e.preventDefault()
    if (!cancelTarget || !cancelReason.trim()) return
    cancelOrderWithReason(cancelTarget.id, cancelReason.trim())
    setCancelTarget(null)
    setCancelReason('')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Все заказы</h1>
          <p className="text-sm text-muted-foreground">
            Доступно только владельцу и супер-админу. Вместо удаления — отмена с причиной и аудит-логом.
          </p>
        </div>
        <button
          className="btn btn-outline text-xs"
          onClick={() => exportOrdersToCsv(orders, staffMap)}
        >
          <Download className="h-4 w-4" />
          Экспорт CSV ({orders.length})
        </button>
      </div>

      {/* Filters */}
      <div className="panel grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
          <input
            className="field pl-9 text-xs"
            placeholder="Поиск по №, клиенту, телефону, адресу..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="field text-xs"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
        >
          <option value="all">Все статусы</option>
          {(Object.keys(STATUS_META) as OrderStatus[]).map((st) => (
            <option key={st} value={st}>
              {STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      {/* Orders list */}
      <div className="space-y-3">
        {orders.map((o) => {
          const isOpen = expandedId === o.id
          const meta = STATUS_META[o.status]
          const adjusted = hasManualPriceAdjustment(o)
          return (
            <div key={o.id} className="panel overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold">№{o.orderNo}</span>
                    <span className="text-sm font-bold">{o.clientName}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.bg} ${meta.color}`}
                    >
                      {meta.label}
                    </span>
                    {adjusted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        Правка цены
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{o.clientPhone}</span>
                    <span>·</span>
                    <span>{o.selfPickup ? 'Самовывоз' : o.address}</span>
                    <span>·</span>
                    <span>
                      {o.carpets.length} поз. ({calcOrderArea(o).toFixed(2)} м²)
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="mr-2 text-right">
                    <div className="text-base font-extrabold tabular-nums">
                      {formatKzt(calcOrderTotal(o))}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {o.paymentMethod ?? o.scheduledDate}
                    </div>
                  </div>

                  <a
                    href={buildWhatsAppUrl(
                      o.clientPhone,
                      buildOrderWaMessage(
                        o,
                        o.status === 'ready' || o.status === 'delivered'
                          ? 'ready'
                          : 'pickup'
                      )
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline min-h-9 px-2.5 py-1.5 text-xs text-emerald-700"
                    title="Отправить в WhatsApp"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WA
                  </a>

                  {!o.selfPickup && o.address && (
                    <a
                      href={build2GisUrl(o.address, activeEnterprise.city)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline min-h-9 px-2.5 py-1.5 text-xs"
                      title="Открыть в 2ГИС"
                    >
                      <MapPin className="h-4 w-4" />
                      2ГИС
                    </a>
                  )}

                  <button
                    className="btn btn-outline min-h-9 px-2.5 py-1.5 text-xs"
                    onClick={() => setQrOrder(o)}
                    title="QR-бирки и квитанция"
                  >
                    <QrCode className="h-4 w-4" />
                    Бирки
                  </button>

                  <button
                    className="btn btn-outline min-h-9 px-2.5 py-1.5 text-xs"
                    onClick={() => openClientTracker(o.orderNo)}
                    title="Открыть публичный трекер клиента"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Трекер
                  </button>

                  {o.status !== 'closed' && o.status !== 'cancelled' && (
                    <button
                      className="btn btn-danger min-h-9 px-2.5 py-1.5 text-xs"
                      onClick={() => setCancelTarget(o)}
                      title="Отменить с причиной (без удаления)"
                    >
                      <Ban className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    className="btn btn-outline min-h-9 px-2.5 py-1.5 text-xs"
                    onClick={() => setExpandedId(isOpen ? null : o.id)}
                  >
                    {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="grid gap-4 border-t border-border bg-background/50 p-4 text-xs md:grid-cols-2">
                  <div className="space-y-2">
                    <div className="font-bold text-foreground">Состав заказа</div>
                    {o.carpets.length === 0 ? (
                      <div className="text-muted-foreground">
                        Ковры ещё не приняты водителем.
                      </div>
                    ) : (
                      o.carpets.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-lg border border-border bg-card p-2.5"
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span>
                              {c.label} {c.areaSqm ? `(${c.areaSqm} м²)` : ''}
                            </span>
                            <span className="font-mono">{formatKzt(c.finalPrice)}</span>
                          </div>
                          {c.services.length > 0 && (
                            <div className="mt-1 text-[11px] text-muted-foreground">
                              Доп. услуги:{' '}
                              {c.services
                                .map((s) => `${s.name} (+${formatKzt(s.price)})`)
                                .join(', ')}
                            </div>
                          )}
                          {c.priceAdjustedManually && (
                            <div className="mt-1 text-[11px] font-semibold text-amber-800">
                              Ручная правка: было {formatKzt(c.basePrice)} →{' '}
                              {c.priceAdjustmentReason}
                            </div>
                          )}
                          {c.defectPhotos.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {c.defectPhotos.map((ph) => (
                                <img
                                  key={ph.id}
                                  src={ph.url}
                                  alt={ph.note}
                                  className="h-14 w-14 rounded-lg border border-border object-cover"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                    <div className="pt-1 text-muted-foreground">
                      Водитель: <strong>{o.driverId ? staffMap.get(o.driverId) : '—'}</strong> ·
                      Упаковщик: <strong>{o.packerId ? staffMap.get(o.packerId) : '—'}</strong>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-foreground">
                      <History className="h-3.5 w-3.5 text-primary" />
                      Аудит-лог и история движения
                    </div>
                    <div className="space-y-1.5">
                      {o.audit.map((a) => (
                        <div
                          key={a.id}
                          className="rounded-lg border border-border bg-card px-2.5 py-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                            <span>
                              <strong>{a.actorName}</strong> ({ROLE_LABELS[a.actorRole]})
                            </span>
                            <span className="font-mono">{formatDateTime(a.at)}</span>
                          </div>
                          <div className="mt-0.5 font-medium text-foreground">
                            {a.action}
                          </div>
                          {a.details && (
                            <div className="text-[11px] text-amber-800">{a.details}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {qrOrder && (
        <QrTagModal
          order={qrOrder}
          tariffName={tariffMap.get(qrOrder.tariffId) ?? 'Стандарт'}
          onClose={() => setQrOrder(null)}
        />
      )}

      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form onSubmit={submitCancel} className="panel w-full max-w-md space-y-4 p-6">
            <h3 className="text-lg font-extrabold">
              Отменить заказ №{cancelTarget.orderNo}
            </h3>
            <p className="text-xs text-muted-foreground">
              Заказ не удаляется из базы, а переводится в статус «Отменён» с записью причины в аудит-лог.
            </p>
            <textarea
              className="field min-h-24 text-xs"
              placeholder="Укажите причину отмены (например, дубликат заявки / клиент отказался)..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-outline text-xs"
                onClick={() => setCancelTarget(null)}
              >
                Назад
              </button>
              <button type="submit" className="btn btn-danger text-xs">
                Подтвердить отмену
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
