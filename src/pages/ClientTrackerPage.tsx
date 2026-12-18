import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageCircle,
  Package,
  Sparkles,
  Truck,
} from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { useApp } from '../store/AppContext'
import type { OrderStatus } from '../types'
import {
  buildWhatsAppUrl,
  calcCarpetTotal,
  calcOrderArea,
  calcOrderTotal,
  formatDateTime,
  formatKzt,
  maskPhone,
  STATUS_META,
} from '../utils/helpers'

const STEPS: { key: OrderStatus; label: string; desc: string; icon: typeof Clock }[] = [
  { key: 'new', label: 'Заявка принята', desc: 'Ожидает выезда водителя', icon: Clock },
  { key: 'at_washer', label: 'В цеху стирки', desc: 'Чистка, полоскание и замеры м²', icon: Sparkles },
  { key: 'at_packer', label: 'На упаковке', desc: 'Контроль качества и сушка', icon: Package },
  { key: 'ready', label: 'Готов к доставке', desc: 'Упакован и ждёт развоза', icon: Truck },
  { key: 'closed', label: 'Выполнен', desc: 'Доставлен и подтверждён', icon: CheckCircle2 },
]

function statusToStepIndex(status: OrderStatus): number {
  switch (status) {
    case 'new':
      return 0
    case 'at_washer':
      return 1
    case 'at_packer':
      return 2
    case 'ready':
      return 3
    case 'delivered':
    case 'closed':
      return 4
    default:
      return -1
  }
}

export function ClientTrackerPage() {
  const { state, trackedOrderNo, currentUser, navigate, openClientTracker } = useApp()

  const order =
    state.orders.find((o) => o.orderNo === trackedOrderNo) ??
    state.orders.find((o) => o.status === 'ready') ??
    state.orders[0]

  const enterprise = state.enterprises.find((e) => e.id === order?.enterpriseId)
  const tariff = state.tariffs.find((t) => t.id === order?.tariffId)
  const activeStep = order ? statusToStepIndex(order.status) : 0

  return (
    <div className="min-h-screen bg-transparent px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BrandMark />
          <button
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
            onClick={() => navigate(currentUser ? 'dashboard' : 'landing')}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {currentUser ? 'Вернуться в систему' : 'На главную'}
          </button>
        </div>

        {/* Demo order switcher so buyer can test tracker states */}
        <div className="panel flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
          <span className="font-semibold text-muted-foreground">
            Демо-просмотр трекера для клиента:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {state.orders.slice(0, 5).map((o) => (
              <button
                key={o.id}
                onClick={() => openClientTracker(o.orderNo)}
                className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                  o.orderNo === order?.orderNo
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground hover:bg-muted'
                }`}
              >
                №{o.orderNo}
              </button>
            ))}
          </div>
        </div>

        {order && (
          <div className="panel space-y-6 p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <div className="text-xs font-bold text-primary uppercase">
                  {enterprise?.name ?? 'WASH МАСТЕР'} · Онлайн-статус
                </div>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
                  Заказ №{order.orderNo}
                </h1>
                <div className="mt-1 text-xs text-muted-foreground">
                  Клиент: <strong className="text-foreground">{order.clientName}</strong> ({maskPhone(order.clientPhone)})
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold ${STATUS_META[order.status].bg} ${STATUS_META[order.status].color}`}
              >
                {STATUS_META[order.status].label}
              </span>
            </div>

            {/* 5-step progress tracker */}
            {order.status === 'cancelled' ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
                <strong>Заказ отменён.</strong>{' '}
                {order.cancelReason || 'Уточните детали у оператора.'}
              </div>
            ) : (
              <div className="space-y-3">
                {STEPS.map((step, idx) => {
                  const done = idx < activeStep
                  const current = idx === activeStep
                  const Icon = step.icon
                  return (
                    <div
                      key={step.key}
                      className={`flex items-center gap-3.5 rounded-xl border p-3.5 transition ${
                        current
                          ? 'border-primary bg-accent/60'
                          : done
                            ? 'border-border bg-white/80'
                            : 'border-border/60 bg-background/40 opacity-60'
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          current || done
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-muted-foreground'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-foreground">
                          {step.label}
                        </div>
                        <div className="text-xs text-muted-foreground">{step.desc}</div>
                      </div>
                      {done && (
                        <span className="text-xs font-bold text-primary">Готово</span>
                      )}
                      {current && (
                        <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground">
                          Сейчас
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Carpet details & transparent pricing */}
            <div className="space-y-3 border-t border-border pt-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold">Состав и расчёт</h2>
                <span className="text-xs text-muted-foreground">
                  Тариф: <strong className="text-foreground">{tariff?.name ?? 'Стандарт'}</strong>
                </span>
              </div>

              {order.carpets.length === 0 ? (
                <div className="rounded-xl bg-background/70 p-3.5 text-xs text-muted-foreground">
                  Количество и точные замеры появятся сразу после забора и измерения в цеху.
                </div>
              ) : (
                <div className="space-y-2">
                  {order.carpets.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-border bg-white/80 p-3.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-foreground">
                          {c.label}{' '}
                          {c.areaSqm
                            ? `(${c.widthM} × ${c.lengthM} м = ${c.areaSqm} м²)`
                            : ''}
                        </span>
                        <span className="font-mono font-extrabold text-foreground">
                          {calcCarpetTotal(c) > 0
                            ? formatKzt(calcCarpetTotal(c))
                            : 'Расчёт в цеху'}
                        </span>
                      </div>
                      {c.services.length > 0 && (
                        <div className="text-[11px] text-muted-foreground">
                          Доп. услуги:{' '}
                          {c.services
                            .map((s) => `${s.name} (+${formatKzt(s.price)})`)
                            .join(', ')}
                        </div>
                      )}
                      {c.defectPhotos.length > 0 && (
                        <div className="pt-1.5">
                          <div className="mb-1 text-[11px] font-semibold text-muted-foreground">
                            Фото-фиксация состояния до стирки:
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {c.defectPhotos.map((ph) => (
                              <img
                                key={ph.id}
                                src={ph.url}
                                alt={ph.note}
                                className="h-16 w-16 rounded-lg border border-border object-cover"
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-accent/70 px-4 py-3 text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">
                    Общая площадь: <strong>{calcOrderArea(order).toFixed(2)} м²</strong>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Создан: {formatDateTime(order.createdAt)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Итого к оплате</div>
                  <div className="font-mono text-xl font-extrabold text-foreground">
                    {calcOrderTotal(order) > 0
                      ? formatKzt(calcOrderTotal(order))
                      : 'Уточняется'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div className="text-xs text-muted-foreground">
                Есть вопросы по времени доставки или оплате Kaspi?
              </div>
              <a
                href={buildWhatsAppUrl(
                  '+77014421980',
                  `Здравствуйте! Вопрос по заказу №${order.orderNo} в WASH МАСТЕР.`
                )}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary text-xs"
              >
                <MessageCircle className="h-4 w-4" />
                Написать в WhatsApp
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
