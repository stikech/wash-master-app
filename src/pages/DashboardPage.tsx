import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Banknote,
  Calculator,
  CheckCircle2,
  Download,
  UserPlus,
  Users,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import type { Role } from '../types'
import {
  calcOrderArea,
  calcOrderTotal,
  exportOrdersToCsv,
  formatKzt,
  hasManualPriceAdjustment,
  ROLE_LABELS,
  STATUS_META,
} from '../utils/helpers'

export function DashboardPage() {
  const {
    state,
    activeEnterprise,
    activeEnterpriseId,
    currentUser,
    adminConfirmOrder,
    markDriverCashHandedOver,
    addStaffMember,
    removeStaffMember,
    updateSalaryRates,
  } = useApp()

  const orders = useMemo(
    () => state.orders.filter((o) => o.enterpriseId === activeEnterpriseId),
    [state.orders, activeEnterpriseId]
  )
  const staff = useMemo(
    () => state.staff.filter((s) => s.enterpriseId === activeEnterpriseId),
    [state.staff, activeEnterpriseId]
  )
  const staffMap = useMemo(
    () => new Map(staff.map((s) => [s.id, s.name])),
    [staff]
  )

  const [newStaffName, setNewStaffName] = useState('')
  const [newStaffEmail, setNewStaffEmail] = useState('')
  const [newStaffRole, setNewStaffRole] = useState<Role>('driver')

  const [rates, setRates] = useState(activeEnterprise.salaryRates)

  const closedOrders = orders.filter((o) => o.status === 'closed')
  const pendingConfirm = orders.filter((o) => o.status === 'delivered')
  const activeOrders = orders.filter(
    (o) => !['closed', 'cancelled'].includes(o.status)
  )
  const revenueTotal = closedOrders.reduce((s, o) => s + calcOrderTotal(o), 0)
  const avgCheck = closedOrders.length > 0 ? revenueTotal / closedOrders.length : 0

  // Driver cashbox summary
  const drivers = staff.filter((s) => s.role === 'driver')
  const driverCashbox = drivers.map((drv) => {
    const drvOrders = orders.filter(
      (o) =>
        o.driverId === drv.id &&
        (o.status === 'delivered' || o.status === 'closed')
    )
    const cashPending = drvOrders
      .filter((o) => o.paymentMethod === 'Наличные' && !o.cashHandedOver)
      .reduce((s, o) => s + calcOrderTotal(o), 0)
    const cashHanded = drvOrders
      .filter((o) => o.paymentMethod === 'Наличные' && o.cashHandedOver)
      .reduce((s, o) => s + calcOrderTotal(o), 0)
    const kaspiTotal = drvOrders
      .filter((o) => o.paymentMethod === 'Kaspi перевод')
      .reduce((s, o) => s + calcOrderTotal(o), 0)
    return { driver: drv, cashPending, cashHanded, kaspiTotal, count: drvOrders.length }
  })

  // Piece-rate salary calculation
  const salaryRows = staff
    .filter((s) => ['driver', 'washer', 'packer'].includes(s.role))
    .map((member) => {
      if (member.role === 'washer') {
        let sqm = 0
        orders.forEach((o) => {
          if (o.status === 'cancelled') return
          o.carpets.forEach((c) => {
            if (c.washerId === member.id && c.status === 'washed') {
              sqm += c.areaSqm ?? 0
            }
          })
        })
        return {
          member,
          metric: `${sqm.toFixed(2)} м²`,
          rateLabel: `${formatKzt(activeEnterprise.salaryRates.washerPerSqm)} / м²`,
          earned: sqm * activeEnterprise.salaryRates.washerPerSqm,
        }
      }
      if (member.role === 'driver') {
        const trips = orders.filter(
          (o) =>
            o.driverId === member.id &&
            o.status !== 'cancelled' &&
            (o.acceptedAt || o.deliveredAt)
        ).length
        return {
          member,
          metric: `${trips} рейс.`,
          rateLabel: `${formatKzt(activeEnterprise.salaryRates.driverPerTrip)} / рейс`,
          earned: trips * activeEnterprise.salaryRates.driverPerTrip,
        }
      }
      const packedCarpets = orders
        .filter((o) => o.packerId === member.id && o.status !== 'cancelled')
        .reduce((sum, o) => sum + o.carpets.length, 0)
      return {
        member,
        metric: `${packedCarpets} ковр.`,
        rateLabel: `${formatKzt(activeEnterprise.salaryRates.packerPerCarpet)} / ковёр`,
        earned: packedCarpets * activeEnterprise.salaryRates.packerPerCarpet,
      }
    })

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newStaffName.trim() || !newStaffEmail.trim()) return
    addStaffMember({
      name: newStaffName,
      email: newStaffEmail,
      role: newStaffRole,
    })
    setNewStaffName('')
    setNewStaffEmail('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Дашборд и контроль кассы
          </h1>
          <p className="text-sm text-muted-foreground">
            Выручка, сверка наличных и Kaspi по водителям, сдельная зарплата и подтверждение заказов.
          </p>
        </div>
        <button
          className="btn btn-outline text-xs"
          onClick={() => exportOrdersToCsv(orders, staffMap)}
        >
          <Download className="h-4 w-4" />
          Экспорт в Excel / CSV
        </button>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel p-5">
          <div className="text-xs font-semibold text-muted-foreground">
            Закрытая выручка
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-foreground">
            {formatKzt(revenueTotal)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Закрыто заказов: {closedOrders.length}
          </div>
        </div>
        <div className="panel p-5">
          <div className="text-xs font-semibold text-muted-foreground">
            Средний чек
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-foreground">
            {formatKzt(avgCheck)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            В работе сейчас: {activeOrders.length}
          </div>
        </div>
        <div className="panel p-5">
          <div className="text-xs font-semibold text-muted-foreground">
            Наличные на руках у водителей
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-amber-700">
            {formatKzt(driverCashbox.reduce((s, d) => s + d.cashPending, 0))}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Ожидают сдачи в кассу
          </div>
        </div>
        <div className="panel p-5">
          <div className="text-xs font-semibold text-muted-foreground">
            Ожидают подтверждения
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-primary">
            {pendingConfirm.length}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Доставлено / самовывоз
          </div>
        </div>
      </div>

      {/* Pending confirmation */}
      <section className="panel p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold">
              Ожидают подтверждения выполнения
            </h2>
            <p className="text-xs text-muted-foreground">
              Проверьте оплату и ручные правки цены перед закрытием заказа.
            </p>
          </div>
        </div>

        {pendingConfirm.length === 0 ? (
          <div className="rounded-xl bg-background/70 p-4 text-xs text-muted-foreground">
            Нет заказов, ожидающих подтверждения.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingConfirm.map((o) => {
              const adjusted = hasManualPriceAdjustment(o)
              return (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-background/60 p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold">
                        №{o.orderNo}
                      </span>
                      <span className="text-sm font-bold">{o.clientName}</span>
                      <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                        {o.paymentMethod ?? 'Самовывоз'}
                      </span>
                      {adjusted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Цена изменена вручную
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {o.carpets.length} поз. · {calcOrderArea(o).toFixed(2)} м² · Водитель:{' '}
                      {o.driverId ? staffMap.get(o.driverId) : '—'}
                    </div>
                    {adjusted && (
                      <div className="text-xs font-medium text-amber-800">
                        Причина правки:{' '}
                        {o.carpets
                          .filter((c) => c.priceAdjustedManually)
                          .map((c) => `${c.label}: ${c.priceAdjustmentReason}`)
                          .join('; ')}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-base font-extrabold tabular-nums">
                        {formatKzt(calcOrderTotal(o))}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {STATUS_META[o.status].label}
                      </div>
                    </div>
                    <button
                      className="btn btn-primary text-xs"
                      onClick={() => adminConfirmOrder(o.id)}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Подтвердить
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Driver Cashbox + Piece-rate Salary */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-extrabold">Касса водителей за смену</h2>
              <p className="text-xs text-muted-foreground">
                Сверка наличных на руках и переводов на Kaspi.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {driverCashbox.map((row) => (
              <div
                key={row.driver.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-xs"
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold">{row.driver.name}</div>
                  <div className="flex flex-wrap gap-3 text-muted-foreground">
                    <span>
                      На руках:{' '}
                      <strong className="text-amber-700">
                        {formatKzt(row.cashPending)}
                      </strong>
                    </span>
                    <span>
                      Kaspi: <strong className="text-foreground">{formatKzt(row.kaspiTotal)}</strong>
                    </span>
                    <span>
                      Сдано: <strong className="text-primary">{formatKzt(row.cashHanded)}</strong>
                    </span>
                  </div>
                </div>
                <button
                  disabled={row.cashPending === 0}
                  onClick={() => markDriverCashHandedOver(row.driver.id)}
                  className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
                >
                  {row.cashPending > 0 ? 'Принять кассу' : 'Касса сдана'}
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="panel p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-extrabold">Сдельная зарплата команды</h2>
              <p className="text-xs text-muted-foreground">
                Авторасчёт по фактическим м², рейсам и упакованным коврам.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {salaryRows.map((row) => (
              <div
                key={row.member.id}
                className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-bold text-foreground">{row.member.name}</div>
                  <div className="text-muted-foreground">
                    {ROLE_LABELS[row.member.role]} · {row.metric} × {row.rateLabel}
                  </div>
                </div>
                <div className="font-mono text-sm font-extrabold text-primary">
                  {formatKzt(row.earned)}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground">
                Стирщик ₸/м²
              </span>
              <input
                type="number"
                className="field min-h-9 py-1 text-xs"
                value={rates.washerPerSqm}
                onChange={(e) =>
                  setRates({ ...rates, washerPerSqm: Number(e.target.value) || 0 })
                }
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground">
                Водитель ₸/рейс
              </span>
              <input
                type="number"
                className="field min-h-9 py-1 text-xs"
                value={rates.driverPerTrip}
                onChange={(e) =>
                  setRates({ ...rates, driverPerTrip: Number(e.target.value) || 0 })
                }
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground">
                Упаковщик ₸/шт
              </span>
              <input
                type="number"
                className="field min-h-9 py-1 text-xs"
                value={rates.packerPerCarpet}
                onChange={(e) =>
                  setRates({ ...rates, packerPerCarpet: Number(e.target.value) || 0 })
                }
              />
            </label>
          </div>
          <button
            className="btn btn-outline w-full min-h-9 py-1.5 text-xs"
            onClick={() => updateSalaryRates(rates)}
          >
            Сохранить ставки зарплаты
          </button>
        </section>
      </div>

      {/* Staff management */}
      <section className="panel p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-base font-extrabold">Сотрудники предприятия</h2>
            <p className="text-xs text-muted-foreground">
              У каждого сотрудника изолированный интерфейс только под его задачи.
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {staff.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 p-3 text-xs"
            >
              <div className="min-w-0">
                <div className="truncate font-bold text-foreground">
                  {m.name} {m.id === currentUser?.id ? '(Вы)' : ''}
                </div>
                <div className="truncate text-muted-foreground">
                  {ROLE_LABELS[m.role]} · {m.email}
                </div>
              </div>
              {m.id !== currentUser?.id && m.role !== 'super_admin' && (
                <button
                  className="btn btn-danger min-h-8 px-2.5 py-1 text-[11px]"
                  onClick={() => removeStaffMember(m.id)}
                >
                  Уволить
                </button>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddStaff}
          className="grid gap-3 border-t border-border pt-4 sm:grid-cols-4"
        >
          <input
            className="field text-xs"
            placeholder="Имя сотрудника"
            value={newStaffName}
            onChange={(e) => setNewStaffName(e.target.value)}
            required
          />
          <input
            type="email"
            className="field text-xs"
            placeholder="email@washmaster.kz"
            value={newStaffEmail}
            onChange={(e) => setNewStaffEmail(e.target.value)}
            required
          />
          <select
            className="field text-xs"
            value={newStaffRole}
            onChange={(e) => setNewStaffRole(e.target.value as Role)}
          >
            <option value="driver">Водитель</option>
            <option value="washer">Стирщик</option>
            <option value="packer">Упаковщик</option>
            <option value="admin">Владелец</option>
          </select>
          <button type="submit" className="btn btn-primary text-xs">
            <UserPlus className="h-4 w-4" />
            Добавить сотрудника
          </button>
        </form>
      </section>
    </div>
  )
}
