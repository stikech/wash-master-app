import { useMemo, useState } from 'react'
import { Sparkles, UserCheck } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { formatKzt } from '../utils/helpers'

export function OrderFormPage({ selfPickup }: { selfPickup: boolean }) {
  const { state, activeEnterpriseId, createOrder, navigate } = useApp()

  const tariffs = useMemo(
    () =>
      state.tariffs.filter(
        (t) => t.enterpriseId === activeEnterpriseId && t.active
      ),
    [state.tariffs, activeEnterpriseId]
  )
  const drivers = useMemo(
    () =>
      state.staff.filter(
        (s) => s.enterpriseId === activeEnterpriseId && s.role === 'driver' && s.active
      ),
    [state.staff, activeEnterpriseId]
  )
  const clients = useMemo(
    () => state.clients.filter((c) => c.enterpriseId === activeEnterpriseId),
    [state.clients, activeEnterpriseId]
  )

  const [phone, setPhone] = useState('')
  const [clientName, setClientName] = useState('')
  const [address, setAddress] = useState('')
  const [scheduledDate, setScheduledDate] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [tariffId, setTariffId] = useState(tariffs[0]?.id ?? '')
  const [driverId, setDriverId] = useState(drivers[0]?.id ?? '')
  const [carpetCount, setCarpetCount] = useState(selfPickup ? 1 : 0)
  const [comment, setComment] = useState('')
  const [matchedClientInfo, setMatchedClientInfo] = useState<string | null>(null)

  const handlePhoneChange = (val: string) => {
    setPhone(val)
    const clean = val.replace(/\D/g, '')
    if (clean.length >= 6) {
      const hit = clients.find((c) => c.phone.replace(/\D/g, '').includes(clean))
      if (hit) {
        setClientName(hit.name)
        if (!selfPickup && hit.address !== 'Самовывоз') setAddress(hit.address)
        if (hit.notes && !comment) setComment(hit.notes)
        setMatchedClientInfo(
          `Постоянный клиент из CRM: ${hit.ordersCount} заказ(ов), сумма ${formatKzt(hit.totalSpent)}`
        )
        return
      }
    }
    setMatchedClientInfo(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!clientName.trim() || !phone.trim()) return
    createOrder({
      clientName,
      clientPhone: phone,
      address,
      scheduledDate,
      selfPickup,
      tariffId: tariffId || tariffs[0]?.id || '',
      carpetCount: selfPickup ? Math.max(1, carpetCount) : undefined,
      driverId: selfPickup ? undefined : driverId,
      comment,
    })
    navigate('orders')
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          {selfPickup ? 'Самовывоз (приём в цеху)' : 'Новый заказ на выезд'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {selfPickup
            ? 'Клиент привёз ковры сам — заказ сразу уходит стирщику, без водителя.'
            : 'При вводе телефона система автоматически подтянет имя, адрес и заметки постоянного клиента из CRM.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="panel space-y-4 p-6">
        <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
          Телефон клиента (автопоиск по CRM)
          <input
            className="field"
            placeholder="+7 701 442 19 80"
            value={phone}
            onChange={(e) => handlePhoneChange(e.target.value)}
            required
          />
        </label>

        {matchedClientInfo && (
          <div className="flex items-center gap-2 rounded-xl bg-accent px-3.5 py-2.5 text-xs font-semibold text-accent-foreground">
            <UserCheck className="h-4 w-4 shrink-0" />
            {matchedClientInfo}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
            Имя клиента
            <input
              className="field"
              placeholder="Например, Мадина Омарова"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
            />
          </label>
          <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
            Дата
            <input
              type="date"
              className="field"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              required
            />
          </label>
        </div>

        {!selfPickup && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
              Адрес забора
              <input
                className="field"
                placeholder="Улица, дом, квартира"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
              Назначить водителя
              <select
                className="field"
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
              >
                <option value="">Любой свободный водитель</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
            Тариф за м²
            <select
              className="field"
              value={tariffId}
              onChange={(e) => setTariffId(e.target.value)}
            >
              {tariffs.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — {formatKzt(t.pricePerSqm)}/м²
                </option>
              ))}
            </select>
          </label>
          {selfPickup && (
            <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
              Количество ковров
              <input
                type="number"
                min={1}
                className="field"
                value={carpetCount}
                onChange={(e) => setCarpetCount(Number(e.target.value) || 1)}
                required
              />
            </label>
          )}
        </div>

        <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
          Комментарий
          <textarea
            rows={2}
            className="field min-h-20"
            placeholder="Домофон, время звонка, особенности ковров…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </label>

        <div className="flex items-center justify-between gap-3 pt-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Замеры вносит стирщик, расчёт автоматический по тарифу.
          </span>
          <button type="submit" className="btn btn-primary">
            {selfPickup ? 'Оформить самовывоз' : 'Создать заказ'}
          </button>
        </div>
      </form>
    </div>
  )
}
