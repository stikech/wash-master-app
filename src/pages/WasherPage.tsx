import { useMemo, useState } from 'react'
import { Camera, CheckCircle2, Plus, QrCode, ScanLine, Sparkles } from 'lucide-react'
import { QrTagModal } from '../components/QrTagModal'
import { useApp } from '../store/AppContext'
import type { Carpet, Order } from '../types'
import { buildCarpetTagCode, formatKzt } from '../utils/helpers'

export function WasherPage() {
  const {
    state,
    activeEnterpriseId,
    washerTakeCarpet,
    washerCompleteCarpet,
    washerAddCarpetOrExtra,
    highlightedScan,
    setScannerOpen,
  } = useApp()

  const [qrOrder, setQrOrder] = useState<Order | null>(null)

  const orders = useMemo(
    () =>
      state.orders.filter(
        (o) => o.enterpriseId === activeEnterpriseId && o.status === 'at_washer'
      ),
    [state.orders, activeEnterpriseId]
  )
  const serviceCatalog = useMemo(
    () =>
      state.catalog.filter(
        (c) =>
          c.enterpriseId === activeEnterpriseId && c.kind === 'service' && c.active
      ),
    [state.catalog, activeEnterpriseId]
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
  const tariffMap = useMemo(
    () => new Map(state.tariffs.map((t) => [t.id, t])),
    [state.tariffs]
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Ковры в стирке</h1>
          <p className="text-sm text-muted-foreground">
            Изолированный режим цеха: телефоны, адреса клиентов и выручка скрыты. Сканируйте QR-бирку ковра для быстрого открытия.
          </p>
        </div>
        <button className="btn btn-primary text-xs" onClick={() => setScannerOpen(true)}>
          <ScanLine className="h-4 w-4" />
          Сканировать ковёр
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="panel p-6 text-center text-sm text-muted-foreground">
          В цеху пока нет активных заказов.
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const tariff = tariffMap.get(order.tariffId)
            const washedCount = order.carpets.filter((c) => c.status === 'washed').length
            return (
              <div key={order.id} className="panel space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-extrabold">
                        Заказ №{order.orderNo}
                      </span>
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                        Тариф: {tariff?.name ?? 'Стандарт'}
                      </span>
                      {order.selfPickup && (
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold">
                          Самовывоз
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Готово {washedCount} из {order.carpets.length} ·{' '}
                      {order.comment || 'Без комментария'}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
                      onClick={() => setQrOrder(order)}
                    >
                      <QrCode className="h-4 w-4" />
                      QR-бирки
                    </button>
                    <button
                      className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
                      onClick={() => washerAddCarpetOrExtra(order.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Ковёр
                    </button>
                    {extraCatalog.length > 0 && (
                      <select
                        className="field min-h-9 w-auto py-1 text-xs"
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            washerAddCarpetOrExtra(order.id, e.target.value)
                            e.target.value = ''
                          }
                        }}
                      >
                        <option value="">+ Доп. объект по прайсу</option>
                        {extraCatalog.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.name} ({formatKzt(ex.price)})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {order.carpets.map((carpet, idx) => (
                    <CarpetWorkCard
                      key={carpet.id}
                      orderId={order.id}
                      carpet={carpet}
                      tagCode={buildCarpetTagCode(order.orderNo, idx)}
                      highlighted={
                        highlightedScan?.orderId === order.id &&
                        highlightedScan?.carpetId === carpet.id
                      }
                      serviceCatalog={serviceCatalog}
                      onTake={washerTakeCarpet}
                      onComplete={washerCompleteCarpet}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {qrOrder && (
        <QrTagModal
          order={qrOrder}
          tariffName={tariffMap.get(qrOrder.tariffId)?.name ?? 'Стандарт'}
          onClose={() => setQrOrder(null)}
        />
      )}
    </div>
  )
}

function CarpetWorkCard({
  orderId,
  carpet,
  tagCode,
  highlighted,
  serviceCatalog,
  onTake,
  onComplete,
}: {
  orderId: string
  carpet: Carpet
  tagCode: string
  highlighted: boolean
  serviceCatalog: { id: string; name: string; price: number }[]
  onTake: (orderId: string, carpetId: string) => void
  onComplete: (
    orderId: string,
    carpetId: string,
    w: number,
    l: number,
    serviceIds: string[],
    photo?: { url: string; note: string }
  ) => void
}) {
  const [widthM, setWidthM] = useState(carpet.widthM ?? 2.0)
  const [lengthM, setLengthM] = useState(carpet.lengthM ?? 3.0)
  const [selectedServices, setSelectedServices] = useState<string[]>([])
  const [photo, setPhoto] = useState<{ url: string; note: string } | undefined>()

  const toggleSvc = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto({ url: reader.result, note: 'Фото дефекта в цеху' })
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 transition ${
        highlighted
          ? 'border-primary bg-accent/40 ring-2 ring-primary/30'
          : 'border-border bg-background/70'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-foreground px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
            {tagCode}
          </span>
          <span className="font-bold text-foreground">{carpet.label}</span>
          {highlighted && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
              Отсканировано
            </span>
          )}
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            carpet.status === 'washed'
              ? 'bg-emerald-100 text-emerald-800'
              : carpet.status === 'in_progress'
                ? 'bg-sky-100 text-sky-800'
                : 'bg-secondary text-secondary-foreground'
          }`}
        >
          {carpet.status === 'washed'
            ? 'Выстиран'
            : carpet.status === 'in_progress'
              ? 'В работе'
              : 'Ожидает'}
        </span>
      </div>

      {carpet.status === 'pending' && (
        <button
          className="btn btn-primary w-full text-xs"
          onClick={() => onTake(orderId, carpet.id)}
        >
          <Sparkles className="h-4 w-4" />
          Взять в работу
        </button>
      )}

      {carpet.status === 'in_progress' && (
        <div className="space-y-3">
          {!carpet.isExtra && (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-xs font-semibold text-muted-foreground">
                Ширина, м
                <input
                  type="number"
                  step="0.1"
                  min="0.3"
                  className="field text-xs"
                  value={widthM}
                  onChange={(e) => setWidthM(Number(e.target.value) || 0)}
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-muted-foreground">
                Длина, м
                <input
                  type="number"
                  step="0.1"
                  min="0.3"
                  className="field text-xs"
                  value={lengthM}
                  onChange={(e) => setLengthM(Number(e.target.value) || 0)}
                />
              </label>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-muted-foreground">
              Доп. услуги из прайса (цены фиксированы)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {serviceCatalog.map((svc) => {
                const on = selectedServices.includes(svc.id)
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => toggleSvc(svc.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      on
                        ? 'border-primary bg-accent text-accent-foreground'
                        : 'border-border bg-card text-foreground'
                    }`}
                  >
                    {svc.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="btn btn-outline min-h-8 cursor-pointer px-2.5 py-1 text-[11px]">
              <Camera className="h-3.5 w-3.5" />
              {photo ? 'Фото добавлено' : 'Фото дефекта'}
              <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
            </label>
            <button
              className="btn btn-primary min-h-9 px-4 py-1.5 text-xs"
              onClick={() =>
                onComplete(orderId, carpet.id, widthM, lengthM, selectedServices, photo)
              }
            >
              <CheckCircle2 className="h-4 w-4" />
              Выполнил
            </button>
          </div>
        </div>
      )}

      {carpet.status === 'washed' && (
        <div className="text-xs text-muted-foreground">
          {carpet.areaSqm
            ? `Замер: ${carpet.widthM} × ${carpet.lengthM} м (${carpet.areaSqm} м²)`
            : 'Доп. объект по прайсу'}
          {carpet.services.length > 0 && (
            <div className="mt-1">
              Услуги: {carpet.services.map((s) => s.name).join(', ')}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
