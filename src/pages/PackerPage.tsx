import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Package, QrCode, ScanLine } from 'lucide-react'
import { QrTagModal } from '../components/QrTagModal'
import { useApp } from '../store/AppContext'
import type { Order } from '../types'
import {
  buildCarpetTagCode,
  calcCarpetTotal,
  calcOrderArea,
  formatKzt,
} from '../utils/helpers'

export function PackerPage() {
  const {
    state,
    activeEnterpriseId,
    packerCompleteOrder,
    toggleCarpetCheck,
    highlightedScan,
    setScannerOpen,
    notify,
  } = useApp()
  const [qrOrder, setQrOrder] = useState<Order | null>(null)

  const orders = useMemo(
    () =>
      state.orders.filter(
        (o) => o.enterpriseId === activeEnterpriseId && o.status === 'at_packer'
      ),
    [state.orders, activeEnterpriseId]
  )
  const tariffMap = useMemo(
    () => new Map(state.tariffs.map((t) => [t.id, t.name])),
    [state.tariffs]
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">На упаковке</h1>
          <p className="text-sm text-muted-foreground">
            Сканируйте QR-бирки для контроля комплектности, печатайте этикетки и передавайте готовый заказ в доставку.
          </p>
        </div>
        <button
          className="btn btn-primary text-xs"
          onClick={() => setScannerOpen(true)}
        >
          <ScanLine className="h-4 w-4" />
          Сканировать бирку комплекта
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="panel p-6 text-center text-sm text-muted-foreground">
          Нет заказов на упаковке.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <PackerOrderCard
              key={order.id}
              order={order}
              tariffName={tariffMap.get(order.tariffId) ?? 'Стандарт'}
              highlightedCarpetId={
                highlightedScan?.orderId === order.id
                  ? highlightedScan.carpetId
                  : undefined
              }
              onToggleVerify={(carpetId) =>
                toggleCarpetCheck(order.id, carpetId, 'packer')
              }
              onOpenQr={() => setQrOrder(order)}
              onComplete={(adj) => packerCompleteOrder(order.id, adj)}
              onError={(msg) => notify(msg, 'error')}
            />
          ))}
        </div>
      )}

      {qrOrder && (
        <QrTagModal
          order={qrOrder}
          tariffName={tariffMap.get(qrOrder.tariffId) ?? 'Стандарт'}
          onClose={() => setQrOrder(null)}
        />
      )}
    </div>
  )
}

function PackerOrderCard({
  order,
  tariffName,
  highlightedCarpetId,
  onToggleVerify,
  onOpenQr,
  onComplete,
  onError,
}: {
  order: Order
  tariffName: string
  highlightedCarpetId?: string
  onToggleVerify: (carpetId: string) => void
  onOpenQr: () => void
  onComplete: (adjustments: Record<string, { price: number; reason: string }>) => void
  onError: (msg: string) => void
}) {
  const [prices, setPrices] = useState<Record<string, number>>(() =>
    Object.fromEntries(order.carpets.map((c) => [c.id, c.finalPrice]))
  )
  const [reasons, setReasons] = useState<Record<string, string>>({})

  const verifiedCount = order.carpets.filter((c) => Boolean(c.packerVerifiedAt)).length
  const allVerified = order.carpets.length > 0 && verifiedCount === order.carpets.length

  const computedTotal = order.carpets.reduce((sum, c) => {
    const p = prices[c.id] ?? c.finalPrice
    const svc = c.services.reduce((s, x) => s + x.price, 0)
    return sum + p + svc
  }, 0)

  const handleFinish = () => {
    const adjustments: Record<string, { price: number; reason: string }> = {}
    for (const c of order.carpets) {
      const p = prices[c.id] ?? c.basePrice
      if (p !== c.basePrice) {
        const r = (reasons[c.id] ?? '').trim()
        if (!r) {
          onError(`Укажите причину ручной правки цены для «${c.label}»`)
          return
        }
        adjustments[c.id] = { price: p, reason: r }
      }
    }
    onComplete(adjustments)
  }

  return (
    <div className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Package className="h-4 w-4 text-primary" />
            <span className="font-mono text-base font-extrabold">
              Заказ №{order.orderNo}
            </span>
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
              {tariffName}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                allVerified
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              Комплект QR: {verifiedCount} из {order.carpets.length}
            </span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Площадь: {calcOrderArea(order).toFixed(2)} м² · Итого:{' '}
            <strong className="text-foreground">{formatKzt(computedTotal)}</strong>
          </div>
        </div>
        <button className="btn btn-outline min-h-9 px-3 py-1.5 text-xs" onClick={onOpenQr}>
          <QrCode className="h-4 w-4" />
          Печать QR-бирок
        </button>
      </div>

      {!allVerified && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2 text-xs text-amber-900">
          Отсканируйте бирки всех ковров (или отметьте вручную), чтобы ни один ковёр не забыли в сушилке.
        </div>
      )}

      <div className="space-y-3">
        {order.carpets.map((c, idx) => {
          const currentPrice = prices[c.id] ?? c.basePrice
          const changed = currentPrice !== c.basePrice
          const tagCode = buildCarpetTagCode(order.orderNo, idx)
          const isHighlighted = highlightedCarpetId === c.id
          const verified = Boolean(c.packerVerifiedAt)

          return (
            <div
              key={c.id}
              className={`rounded-xl border p-3.5 text-xs space-y-2 transition ${
                isHighlighted
                  ? 'border-primary bg-accent/40 ring-2 ring-primary/30'
                  : 'border-border bg-background/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-foreground px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {tagCode}
                    </span>
                    <span className="font-bold text-foreground">{c.label}</span>
                    {isHighlighted && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                        Отсканировано
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-muted-foreground">
                    {c.areaSqm
                      ? `Замер стирщика: ${c.widthM} × ${c.lengthM} м (${c.areaSqm} м²)`
                      : 'Доп. объект по прайсу'}
                    {' · '}Автоцена: <strong>{formatKzt(c.basePrice)}</strong>
                  </div>
                  {c.services.length > 0 && (
                    <div className="text-muted-foreground">
                      Доп. услуги:{' '}
                      {c.services
                        .map((s) => `${s.name} (+${formatKzt(s.price)})`)
                        .join(', ')}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleVerify(c.id)}
                    className={`btn min-h-9 px-3 py-1 text-xs ${
                      verified ? 'btn-primary' : 'btn-outline'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {verified ? 'В комплекте' : 'Проверить'}
                  </button>
                  <label className="text-[11px] font-semibold text-muted-foreground">
                    Цена, ₸
                    <input
                      type="number"
                      step={50}
                      min={0}
                      className="field mt-0.5 min-h-9 w-28 py-1 text-xs font-mono"
                      value={currentPrice}
                      onChange={(e) =>
                        setPrices((prev) => ({
                          ...prev,
                          [c.id]: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  </label>
                </div>
              </div>

              {changed && (
                <div className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-2.5">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Ручная правка цены будет отмечена у владельца
                  </div>
                  <input
                    className="field min-h-8 bg-white py-1 text-xs"
                    placeholder="Обязательно укажите причину корректировки цены..."
                    value={reasons[c.id] ?? ''}
                    onChange={(e) =>
                      setReasons((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                  />
                </div>
              )}

              <div className="text-right font-mono text-[11px] text-muted-foreground">
                Позиция с услугами: {formatKzt(calcCarpetTotal({ ...c, finalPrice: currentPrice }))}
              </div>
            </div>
          )
        })}
      </div>

      <button className="btn btn-primary w-full text-xs" onClick={handleFinish}>
        <CheckCircle2 className="h-4 w-4" />
        {order.selfPickup
          ? 'Упаковано — клиент забирает сам'
          : allVerified
            ? 'Комплект проверен — передать водителю'
            : 'Упаковано — передать водителю на доставку'}
      </button>
    </div>
  )
}
