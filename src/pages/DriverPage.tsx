import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Banknote,
  Camera,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  ScanLine,
  Truck,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import type { Order, PaymentMethod } from '../types'
import {
  build2GisUrl,
  buildCarpetTagCode,
  buildOrderWaMessage,
  buildWhatsAppUrl,
  calcOrderTotal,
  formatKzt,
} from '../utils/helpers'

const PAYMENT_METHODS: PaymentMethod[] = [
  'Наличные',
  'Kaspi перевод',
  'Карта',
  'Оплачено заранее',
]

export function DriverPage() {
  const {
    state,
    currentUser,
    activeEnterprise,
    activeEnterpriseId,
    driverPickupOrder,
    driverDeliverOrder,
    driverReportIssue,
    toggleCarpetCheck,
    highlightedScan,
    setScannerOpen,
  } = useApp()

  const [tab, setTab] = useState<'pickup' | 'delivery' | 'shift'>('pickup')
  const [issueOrder, setIssueOrder] = useState<Order | null>(null)
  const [issueKind, setIssueKind] = useState<'reschedule' | 'refused'>('reschedule')
  const [issueReason, setIssueReason] = useState('')
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10))

  useEffect(() => {
    if (!highlightedScan) return
    const ord = state.orders.find((o) => o.id === highlightedScan.orderId)
    if (ord?.status === 'ready') setTab('delivery')
    else if (ord?.status === 'new') setTab('pickup')
  }, [highlightedScan, state.orders])

  const isDriverRole = currentUser?.role === 'driver'

  const myOrders = useMemo(() => {
    return state.orders.filter((o) => {
      if (o.enterpriseId !== activeEnterpriseId || o.selfPickup) return false
      if (isDriverRole && o.driverId && o.driverId !== currentUser?.id) return false
      return true
    })
  }, [state.orders, activeEnterpriseId, isDriverRole, currentUser?.id])

  const pickupOrders = myOrders.filter((o) => o.status === 'new')
  const deliveryOrders = myOrders.filter((o) => o.status === 'ready')
  const shiftOrders = myOrders.filter(
    (o) => o.status === 'delivered' || o.status === 'closed'
  )

  const extraCatalog = useMemo(
    () =>
      state.catalog.filter(
        (c) =>
          c.enterpriseId === activeEnterpriseId &&
          c.kind === 'extra_object' &&
          c.active
      ),
    [state.catalog, activeEnterpriseId]
  )

  const cashOnHand = shiftOrders
    .filter((o) => o.paymentMethod === 'Наличные' && !o.cashHandedOver)
    .reduce((s, o) => s + calcOrderTotal(o), 0)
  const kaspiShift = shiftOrders
    .filter((o) => o.paymentMethod === 'Kaspi перевод')
    .reduce((s, o) => s + calcOrderTotal(o), 0)

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!issueOrder || !issueReason.trim()) return
    driverReportIssue(
      issueOrder.id,
      issueKind,
      issueReason.trim(),
      issueKind === 'reschedule' ? newDate : undefined
    )
    setIssueOrder(null)
    setIssueReason('')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Мои рейсы</h1>
        <p className="text-sm text-muted-foreground">
          Забор и доставка ваших заказов. Удаление заказов отключено — любые переносы и отказы фиксируются с причиной.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab('pickup')}
          className={`btn text-xs ${tab === 'pickup' ? 'btn-primary' : 'btn-outline'}`}
        >
          <Truck className="h-4 w-4" />
          Забрать ({pickupOrders.length})
        </button>
        <button
          onClick={() => setTab('delivery')}
          className={`btn text-xs ${tab === 'delivery' ? 'btn-primary' : 'btn-outline'}`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Развоз ({deliveryOrders.length})
        </button>
        <button
          onClick={() => setTab('shift')}
          className={`btn text-xs ${tab === 'shift' ? 'btn-primary' : 'btn-outline'}`}
        >
          <Banknote className="h-4 w-4" />
          Моя смена и касса
        </button>
      </div>

      {tab === 'pickup' && (
        <div className="space-y-4">
          {pickupOrders.length === 0 ? (
            <div className="panel p-6 text-center text-sm text-muted-foreground">
              Заданий на забор нет.
            </div>
          ) : (
            pickupOrders.map((order) => (
              <PickupCard
                key={order.id}
                order={order}
                city={activeEnterprise.city}
                extraCatalog={extraCatalog}
                onPickup={driverPickupOrder}
                onIssue={() => {
                  setIssueOrder(order)
                  setIssueKind('reschedule')
                }}
              />
            ))
          )}
        </div>
      )}

      {tab === 'delivery' && (
        <div className="space-y-4">
          {deliveryOrders.length === 0 ? (
            <div className="panel p-6 text-center text-sm text-muted-foreground">
              Готовых заказов к развозу пока нет.
            </div>
          ) : (
            deliveryOrders.map((order) => (
              <DeliveryCard
                key={order.id}
                order={order}
                city={activeEnterprise.city}
                highlighted={highlightedScan?.orderId === order.id}
                onToggleLoaded={(carpetId) =>
                  toggleCarpetCheck(order.id, carpetId, 'driver')
                }
                onOpenScanner={() => setScannerOpen(true)}
                onDeliver={driverDeliverOrder}
                onReschedule={() => {
                  setIssueOrder(order)
                  setIssueKind('reschedule')
                }}
              />
            ))
          )}
        </div>
      )}

      {tab === 'shift' && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="panel p-5">
              <div className="text-xs font-semibold text-muted-foreground">
                Наличные к сдаче владельцу
              </div>
              <div className="mt-1 text-2xl font-extrabold text-amber-700">
                {formatKzt(cashOnHand)}
              </div>
            </div>
            <div className="panel p-5">
              <div className="text-xs font-semibold text-muted-foreground">
                Оплачено на Kaspi (по вашим рейсам)
              </div>
              <div className="mt-1 text-2xl font-extrabold text-primary">
                {formatKzt(kaspiShift)}
              </div>
            </div>
          </div>

          <div className="panel space-y-2 p-5">
            <h2 className="text-sm font-extrabold">Выполненные доставки</h2>
            {shiftOrders.length === 0 ? (
              <p className="text-xs text-muted-foreground">Пока нет доставленных заказов.</p>
            ) : (
              shiftOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold">№{o.orderNo}</span> · {o.address}
                    <div className="text-muted-foreground">
                      Оплата: {o.paymentMethod}{' '}
                      {o.paymentMethod === 'Наличные' &&
                        (o.cashHandedOver ? '(сдано в кассу)' : '(на руках)')}
                    </div>
                  </div>
                  <div className="font-mono font-extrabold">
                    {formatKzt(calcOrderTotal(o))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {issueOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleReportSubmit}
            className="panel w-full max-w-md space-y-4 p-6"
          >
            <h3 className="text-lg font-extrabold">
              Недозвон / перенос — Заказ №{issueOrder.orderNo}
            </h3>
            <p className="text-xs text-muted-foreground">
              Заказ не удаляется. Причина фиксируется в аудит-логе и сразу видна владельцу.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIssueKind('reschedule')}
                className={`btn flex-1 text-xs ${
                  issueKind === 'reschedule' ? 'btn-primary' : 'btn-outline'
                }`}
              >
                Перенос даты
              </button>
              {issueOrder.status === 'new' && (
                <button
                  type="button"
                  onClick={() => setIssueKind('refused')}
                  className={`btn flex-1 text-xs ${
                    issueKind === 'refused' ? 'btn-danger' : 'btn-outline'
                  }`}
                >
                  Отказ клиента
                </button>
              )}
            </div>
            {issueKind === 'reschedule' && (
              <label className="block space-y-1 text-xs font-semibold text-muted-foreground">
                Новая дата
                <input
                  type="date"
                  className="field text-xs"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
              </label>
            )}
            <textarea
              className="field min-h-20 text-xs"
              placeholder="Укажите причину (например: клиент не открыл дверь / попросил перенести на завтра)..."
              value={issueReason}
              onChange={(e) => setIssueReason(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-outline text-xs"
                onClick={() => setIssueOrder(null)}
              >
                Отмена
              </button>
              <button type="submit" className="btn btn-warning text-xs">
                Зафиксировать
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

function PickupCard({
  order,
  city,
  extraCatalog,
  onPickup,
  onIssue,
}: {
  order: Order
  city: string
  extraCatalog: { id: string; name: string; price: number }[]
  onPickup: (
    orderId: string,
    carpetCount: number,
    extraIds: string[],
    comment: string,
    photos: { url: string; note: string }[]
  ) => void
  onIssue: () => void
}) {
  const [carpetCount, setCarpetCount] = useState(2)
  const [selectedExtras, setSelectedExtras] = useState<string[]>([])
  const [comment, setComment] = useState(order.comment ?? '')
  const [photos, setPhotos] = useState<{ url: string; note: string }[]>([])

  const toggleExtra = (id: string) => {
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotos((prev) => [
          ...prev,
          { url: reader.result as string, note: 'Фото дефекта при заборе' },
        ])
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-extrabold">№{order.orderNo}</span>
            <span className="font-bold">{order.clientName}</span>
          </div>
          <div className="mt-1 text-sm font-semibold text-foreground">
            {order.address}
          </div>
          {order.comment && (
            <div className="mt-1 text-xs text-muted-foreground">{order.comment}</div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`tel:${order.clientPhone.replace(/[^+\d]/g, '')}`}
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <Phone className="h-3.5 w-3.5" />
            Позвонить
          </a>
          <a
            href={build2GisUrl(order.address, city)}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <MapPin className="h-3.5 w-3.5" />
            2ГИС
          </a>
          <a
            href={buildWhatsAppUrl(order.clientPhone, buildOrderWaMessage(order, 'pickup'))}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs text-emerald-700"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>
        </div>
      </div>

      <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
        <label className="block space-y-1 text-xs font-semibold text-muted-foreground">
          Количество ковров
          <input
            type="number"
            min={0}
            className="field"
            value={carpetCount}
            onChange={(e) => setCarpetCount(Math.max(0, Number(e.target.value) || 0))}
          />
        </label>
        <label className="block space-y-1 text-xs font-semibold text-muted-foreground">
          Заметка для цеха
          <input
            className="field"
            placeholder="Например, сильное пятно у края..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </label>
      </div>

      {/* Fixed price extra objects */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-muted-foreground">
          Доп. объекты (только по фиксированному прайсу владельца)
        </div>
        <div className="flex flex-wrap gap-2">
          {extraCatalog.map((item) => {
            const active = selectedExtras.includes(item.id)
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleExtra(item.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-primary bg-accent text-accent-foreground'
                    : 'border-border bg-background/60 text-foreground hover:bg-muted'
                }`}
              >
                {item.name} · {formatKzt(item.price)}
              </button>
            )
          })}
        </div>
      </div>

      {/* Defect photo */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="btn btn-outline min-h-9 cursor-pointer px-3 py-1.5 text-xs">
          <Camera className="h-4 w-4" />
          Прикрепить фото дефекта
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </label>
        {photos.length > 0 && (
          <span className="text-xs font-semibold text-primary">
            Прикреплено фото: {photos.length}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          className="btn btn-primary flex-1 text-xs"
          disabled={carpetCount < 1 && selectedExtras.length === 0}
          onClick={() =>
            onPickup(order.id, carpetCount, selectedExtras, comment, photos)
          }
        >
          <CheckCircle2 className="h-4 w-4" />
          Принял ковры (передать в цех)
        </button>
        <button className="btn btn-warning text-xs" onClick={onIssue}>
          <AlertCircle className="h-4 w-4" />
          Недозвон / Перенос
        </button>
      </div>
    </div>
  )
}

function DeliveryCard({
  order,
  city,
  highlighted,
  onToggleLoaded,
  onOpenScanner,
  onDeliver,
  onReschedule,
}: {
  order: Order
  city: string
  highlighted: boolean
  onToggleLoaded: (carpetId: string) => void
  onOpenScanner: () => void
  onDeliver: (orderId: string, paymentMethod: PaymentMethod) => void
  onReschedule: () => void
}) {
  const [payment, setPayment] = useState<PaymentMethod>('Kaspi перевод')
  const total = calcOrderTotal(order)
  const loadedCount = order.carpets.filter((c) => Boolean(c.driverLoadedAt)).length

  return (
    <div
      className={`panel space-y-4 p-5 transition ${
        highlighted ? 'border-primary ring-2 ring-primary/30' : ''
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-extrabold">№{order.orderNo}</span>
            <span className="font-bold">{order.clientName}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                loadedCount === order.carpets.length && order.carpets.length > 0
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              Погружено по QR: {loadedCount} / {order.carpets.length}
            </span>
          </div>
          <div className="mt-1 text-sm font-semibold">{order.address}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {order.carpets.length} поз. · К оплате:{' '}
            <strong className="text-base text-foreground">{formatKzt(total)}</strong>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenScanner}
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <ScanLine className="h-3.5 w-3.5" />
            Скан погрузки
          </button>
          <a
            href={`tel:${order.clientPhone.replace(/[^+\d]/g, '')}`}
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <Phone className="h-3.5 w-3.5" />
            Позвонить
          </a>
          <a
            href={build2GisUrl(order.address, city)}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <MapPin className="h-3.5 w-3.5" />
            2ГИС
          </a>
          <a
            href={buildWhatsAppUrl(order.clientPhone, buildOrderWaMessage(order, 'ready'))}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs text-emerald-700"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>
        </div>
      </div>

      {/* Carpet QR loading checklist */}
      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        {order.carpets.map((c, idx) => {
          const loaded = Boolean(c.driverLoadedAt)
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onToggleLoaded(c.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                loaded
                  ? 'border-primary bg-accent text-accent-foreground'
                  : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              <span className="font-mono font-bold">
                {buildCarpetTagCode(order.orderNo, idx)}
              </span>{' '}
              · {c.label} {loaded ? '✓ в машине' : '(отметить)'}
            </button>
          )
        })}
      </div>

      <div className="space-y-1.5 border-t border-border pt-3">
        <div className="text-xs font-semibold text-muted-foreground">Способ оплаты</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PAYMENT_METHODS.map((pm) => (
            <button
              key={pm}
              type="button"
              onClick={() => setPayment(pm)}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                payment === pm
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background/60 text-foreground hover:bg-muted'
              }`}
            >
              {pm}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          className="btn btn-primary flex-1 text-xs"
          onClick={() => onDeliver(order.id, payment)}
        >
          <CheckCircle2 className="h-4 w-4" />
          Доставил ({payment})
        </button>
        <button className="btn btn-warning text-xs" onClick={onReschedule}>
          <AlertCircle className="h-4 w-4" />
          Перенести доставку
        </button>
      </div>
    </div>
  )
}
