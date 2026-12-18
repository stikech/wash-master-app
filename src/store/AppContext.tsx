import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  SEED_CATALOG,
  SEED_CLIENTS,
  SEED_ENTERPRISES,
  SEED_ORDERS,
  SEED_STAFF,
  SEED_TARIFFS,
} from '../data/seed'
import type {
  AppPage,
  AuditEntry,
  Carpet,
  CatalogItem,
  Client,
  Enterprise,
  Order,
  PaymentMethod,
  Role,
  StaffMember,
  Tariff,
} from '../types'
import { parseQrCodeInput, playScanBeep } from '../utils/helpers'

interface AppState {
  enterprises: Enterprise[]
  staff: StaffMember[]
  tariffs: Tariff[]
  catalog: CatalogItem[]
  clients: Client[]
  orders: Order[]
}

const STORAGE_KEY = 'wash_master_v2_state'

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.enterprises)) {
        return parsed
      }
    }
  } catch {
    // fallback to seed
  }
  return {
    enterprises: SEED_ENTERPRISES,
    staff: SEED_STAFF,
    tariffs: SEED_TARIFFS,
    catalog: SEED_CATALOG,
    clients: SEED_CLIENTS,
    orders: SEED_ORDERS,
  }
}

export function getDefaultPageForRole(role: Role): AppPage {
  switch (role) {
    case 'super_admin':
      return 'enterprises'
    case 'admin':
      return 'dashboard'
    case 'driver':
      return 'driver'
    case 'washer':
      return 'washer'
    case 'packer':
      return 'packer'
  }
}

export function canRoleAccessPage(role: Role, page: AppPage): boolean {
  if (page === 'landing' || page === 'auth' || page === 'track') return true
  if (role === 'super_admin') return true
  if (role === 'admin') return page !== 'enterprises'
  if (role === 'driver') return page === 'driver'
  if (role === 'washer') return page === 'washer'
  if (role === 'packer') return page === 'packer'
  return false
}

interface Toast {
  id: string
  message: string
  kind: 'success' | 'error' | 'info'
}

export interface HighlightedScan {
  orderId: string
  carpetId?: string
  code: string
}

interface AppContextValue {
  state: AppState
  currentUser: StaffMember | null
  activeEnterpriseId: string
  activeEnterprise: Enterprise
  page: AppPage
  toasts: Toast[]
  trackedOrderNo: number | null
  highlightedScan: HighlightedScan | null
  scannerOpen: boolean
  pendingTagCode: string | null
  setScannerOpen: (open: boolean) => void
  clearHighlightedScan: () => void
  openClientTracker: (orderNo: number) => void
  handleQrScan: (raw: string) => boolean
  toggleCarpetCheck: (orderId: string, carpetId: string, stage: 'packer' | 'driver') => void
  notify: (message: string, kind?: Toast['kind']) => void
  navigate: (page: AppPage) => void
  loginAsRole: (role: Role) => void
  loginByEmail: (email: string) => boolean
  logout: () => void
  setActiveEnterpriseId: (id: string) => void
  resetDemoData: () => void

  // Enterprises & Staff
  addEnterprise: (data: { name: string; city: string; ownerName: string; ownerEmail: string }) => void
  updateSalaryRates: (rates: Enterprise['salaryRates']) => void
  addStaffMember: (data: { name: string; email: string; role: Role }) => void
  removeStaffMember: (id: string) => void

  // Tariffs & Fixed Price Catalog
  addTariff: (name: string, pricePerSqm: number) => void
  updateTariff: (id: string, name: string, pricePerSqm: number, active: boolean) => void
  addCatalogItem: (kind: 'service' | 'extra_object', name: string, price: number) => void
  updateCatalogItem: (id: string, name: string, price: number, active: boolean) => void

  // Orders & Workflow
  createOrder: (input: {
    clientName: string
    clientPhone: string
    address: string
    scheduledDate: string
    selfPickup: boolean
    tariffId: string
    carpetCount?: number
    driverId?: string
    comment?: string
  }) => void
  cancelOrderWithReason: (orderId: string, reason: string) => void
  driverReportIssue: (orderId: string, kind: 'reschedule' | 'refused', reason: string, newDate?: string) => void
  driverPickupOrder: (
    orderId: string,
    carpetCount: number,
    extraCatalogIds: string[],
    comment: string,
    defectPhotos: { url: string; note: string }[]
  ) => void
  driverDeliverOrder: (orderId: string, paymentMethod: PaymentMethod) => void
  markDriverCashHandedOver: (driverId: string) => void

  washerTakeCarpet: (orderId: string, carpetId: string) => void
  washerCompleteCarpet: (
    orderId: string,
    carpetId: string,
    widthM: number,
    lengthM: number,
    serviceCatalogIds: string[],
    defectPhoto?: { url: string; note: string }
  ) => void
  washerAddCarpetOrExtra: (orderId: string, extraCatalogId?: string) => void

  packerCompleteOrder: (
    orderId: string,
    adjustments: Record<string, { price: number; reason: string }>
  ) => void
  adminConfirmOrder: (orderId: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(loadInitialState)
  const [currentUser, setCurrentUser] = useState<StaffMember | null>(null)
  const [activeEnterpriseId, setActiveEnterpriseId] = useState<string>('ent-1')
  const [page, setPage] = useState<AppPage>('landing')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [trackedOrderNo, setTrackedOrderNo] = useState<number | null>(null)
  const [highlightedScan, setHighlightedScan] = useState<HighlightedScan | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)
  const [pendingTagCode, setPendingTagCode] = useState<string | null>(null)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota errors
    }
  }, [state])

  // Parse URL ?track=WM-104 or ?tag=WM-104-1 on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const track = params.get('track')
    const tag = params.get('tag')
    if (track) {
      const parsed = parseQrCodeInput(`?track=${track}`)
      if (parsed) {
        setTrackedOrderNo(parsed.orderNo)
        setPage('track')
      }
    } else if (tag) {
      const parsed = parseQrCodeInput(tag)
      if (parsed) {
        setPendingTagCode(parsed.code)
      }
    }
  }, [])

  const notify = useCallback((message: string, kind: Toast['kind'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev, { id, message, kind }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }, [])

  const activeEnterprise = useMemo(
    () =>
      state.enterprises.find((e) => e.id === activeEnterpriseId) ??
      state.enterprises[0],
    [state.enterprises, activeEnterpriseId]
  )

  const actor = useCallback(
    (): { name: string; role: Role } => ({
      name: currentUser?.name ?? 'Система',
      role: currentUser?.role ?? 'admin',
    }),
    [currentUser]
  )

  const makeAudit = useCallback(
    (action: string, details?: string): AuditEntry => {
      const a = actor()
      return {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        at: new Date().toISOString(),
        actorName: a.name,
        actorRole: a.role,
        action,
        details,
      }
    },
    [actor]
  )

  const clearHighlightedScan = useCallback(() => setHighlightedScan(null), [])

  const openClientTracker = useCallback((orderNo: number) => {
    setTrackedOrderNo(orderNo)
    setPage('track')
  }, [])

  const toggleCarpetCheck = useCallback(
    (orderId: string, carpetId: string, stage: 'packer' | 'driver') => {
      const now = new Date().toISOString()
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => {
          if (o.id !== orderId) return o
          return {
            ...o,
            carpets: o.carpets.map((c) => {
              if (c.id !== carpetId) return c
              if (stage === 'packer') {
                return { ...c, packerVerifiedAt: c.packerVerifiedAt ? undefined : now }
              }
              return { ...c, driverLoadedAt: c.driverLoadedAt ? undefined : now }
            }),
          }
        }),
      }))
    },
    []
  )

  const handleQrScan = useCallback(
    (raw: string): boolean => {
      const parsed = parseQrCodeInput(raw)
      if (!parsed) {
        playScanBeep(false)
        notify('Не удалось распознать код бирки. Пример: WM-103-1', 'error')
        return false
      }

      const order = state.orders.find((o) => o.orderNo === parsed.orderNo)
      if (!order) {
        playScanBeep(false)
        notify(`Заказ №${parsed.orderNo} не найден`, 'error')
        return false
      }

      if (parsed.kind === 'track') {
        playScanBeep(true)
        setTrackedOrderNo(order.orderNo)
        setPage('track')
        return true
      }

      const carpet =
        parsed.kind === 'tag' ? order.carpets[parsed.carpetIndex] : order.carpets[0]

      playScanBeep(true)
      setActiveEnterpriseId(order.enterpriseId)
      setHighlightedScan({
        orderId: order.id,
        carpetId: carpet?.id,
        code: parsed.code,
      })

      const role = currentUser?.role
      if (!role) {
        setPendingTagCode(parsed.code)
        notify(`Отсканирована бирка ${parsed.code} — выберите роль для открытия`, 'info')
        return true
      }

      // Role-smart routing & automatic completeness verification
      if (role === 'packer' && order.status === 'at_packer') {
        if (carpet && !carpet.packerVerifiedAt) {
          const now = new Date().toISOString()
          setState((prev) => ({
            ...prev,
            orders: prev.orders.map((o) =>
              o.id !== order.id
                ? o
                : {
                    ...o,
                    carpets: o.carpets.map((c) =>
                      c.id === carpet.id ? { ...c, packerVerifiedAt: now } : c
                    ),
                    audit: [
                      ...o.audit,
                      makeAudit(`QR-скан на упаковке: ${carpet.label} (${parsed.code}) подтверждён в комплекте`),
                    ],
                  }
            ),
          }))
          const verifiedAfter =
            order.carpets.filter((c) => c.packerVerifiedAt || c.id === carpet.id).length
          notify(
            `Бирка ${parsed.code}: ${carpet.label} подтверждён (${verifiedAfter} из ${order.carpets.length})`
          )
        } else {
          notify(`Открыт заказ №${order.orderNo} (${parsed.code})`, 'info')
        }
        setPage('packer')
        return true
      }

      if (role === 'driver' && order.status === 'ready') {
        if (carpet && !carpet.driverLoadedAt) {
          const now = new Date().toISOString()
          setState((prev) => ({
            ...prev,
            orders: prev.orders.map((o) =>
              o.id !== order.id
                ? o
                : {
                    ...o,
                    carpets: o.carpets.map((c) =>
                      c.id === carpet.id ? { ...c, driverLoadedAt: now } : c
                    ),
                    audit: [
                      ...o.audit,
                      makeAudit(`QR-скан погрузки водителем: ${carpet.label} (${parsed.code})`),
                    ],
                  }
            ),
          }))
          const loadedAfter =
            order.carpets.filter((c) => c.driverLoadedAt || c.id === carpet.id).length
          notify(
            `Погружено в машину: ${carpet.label} (${loadedAfter} из ${order.carpets.length})`
          )
        } else {
          notify(`Открыт заказ №${order.orderNo} в развозе`, 'info')
        }
        setPage('driver')
        return true
      }

      if (role === 'washer') {
        setPage('washer')
        notify(
          order.status === 'at_washer'
            ? `Найден ${carpet?.label ?? `заказ №${order.orderNo}`} (${parsed.code})`
            : `Заказ №${order.orderNo} уже не в стирке (статус: ${order.status})`,
          order.status === 'at_washer' ? 'success' : 'info'
        )
        return true
      }

      if (role === 'packer') {
        setPage('packer')
        notify(`Заказ №${order.orderNo} сейчас на другом этапе`, 'info')
        return true
      }

      if (role === 'driver') {
        setPage('driver')
        notify(`Открыты рейсы · бирка ${parsed.code}`, 'info')
        return true
      }

      // Admin / super_admin
      setPage('orders')
      notify(`Открыт заказ №${order.orderNo} по QR-бирке ${parsed.code}`)
      return true
    },
    [state.orders, currentUser?.role, makeAudit, notify]
  )

  const navigate = (next: AppPage) => {
    if (next === 'landing' || next === 'auth' || next === 'track') {
      setPage(next)
      return
    }
    if (!currentUser) {
      setPage('auth')
      return
    }
    if (!canRoleAccessPage(currentUser.role, next)) {
      notify('У вашей роли нет доступа к этому разделу', 'error')
      setPage(getDefaultPageForRole(currentUser.role))
      return
    }
    setPage(next)
  }

  const loginAsRole = (role: Role) => {
    const found =
      state.staff.find((s) => s.role === role && s.active) ??
      SEED_STAFF.find((s) => s.role === role)!
    setCurrentUser(found)
    setActiveEnterpriseId(found.enterpriseId)
    setPage(getDefaultPageForRole(role))
    notify(`Вход выполнен: ${found.name}`, 'info')
    if (pendingTagCode) {
      const code = pendingTagCode
      setPendingTagCode(null)
      setTimeout(() => {
        const parsed = parseQrCodeInput(code)
        if (parsed) {
          const order = state.orders.find((o) => o.orderNo === parsed.orderNo)
          if (order) {
            const carpet =
              parsed.kind === 'tag' ? order.carpets[parsed.carpetIndex] : order.carpets[0]
            setHighlightedScan({ orderId: order.id, carpetId: carpet?.id, code: parsed.code })
            if (role === 'admin' || role === 'super_admin') setPage('orders')
          }
        }
      }, 50)
    }
  }

  const loginByEmail = (email: string) => {
    const norm = email.trim().toLowerCase()
    const found = state.staff.find((s) => s.email.toLowerCase() === norm && s.active)
    if (!found) {
      notify('Неверный email или учётная запись отключена', 'error')
      return false
    }
    setCurrentUser(found)
    setActiveEnterpriseId(found.enterpriseId)
    setPage(getDefaultPageForRole(found.role))
    notify(`Добро пожаловать, ${found.name}`)
    return true
  }

  const logout = () => {
    setCurrentUser(null)
    setHighlightedScan(null)
    setPage('landing')
  }

  const resetDemoData = () => {
    window.localStorage.removeItem(STORAGE_KEY)
    setHighlightedScan(null)
    setState({
      enterprises: SEED_ENTERPRISES,
      staff: SEED_STAFF,
      tariffs: SEED_TARIFFS,
      catalog: SEED_CATALOG,
      clients: SEED_CLIENTS,
      orders: SEED_ORDERS,
    })
    notify('Демо-данные сброшены к исходным', 'info')
  }

  const addEnterprise = (data: {
    name: string
    city: string
    ownerName: string
    ownerEmail: string
  }) => {
    const id = `ent-${Date.now()}`
    const newEnt: Enterprise = {
      id,
      name: data.name.trim(),
      city: data.city.trim() || 'Алматы',
      ownerName: data.ownerName.trim(),
      ownerEmail: data.ownerEmail.trim(),
      createdAt: new Date().toISOString(),
      active: true,
      salaryRates: { washerPerSqm: 220, driverPerTrip: 900, packerPerCarpet: 250 },
    }
    const newOwner: StaffMember = {
      id: `u-${Date.now()}`,
      enterpriseId: id,
      name: data.ownerName.trim(),
      email: data.ownerEmail.trim(),
      role: 'admin',
      active: true,
    }
    const defaultTariff: Tariff = {
      id: `t-${Date.now()}`,
      enterpriseId: id,
      name: 'Стандарт',
      pricePerSqm: 1200,
      active: true,
    }
    setState((prev) => ({
      ...prev,
      enterprises: [...prev.enterprises, newEnt],
      staff: [...prev.staff, newOwner],
      tariffs: [...prev.tariffs, defaultTariff],
    }))
    notify('Предприятие и доступ владельца созданы')
  }

  const updateSalaryRates = (rates: Enterprise['salaryRates']) => {
    setState((prev) => ({
      ...prev,
      enterprises: prev.enterprises.map((e) =>
        e.id === activeEnterpriseId ? { ...e, salaryRates: rates } : e
      ),
    }))
    notify('Ставки сдельной зарплаты обновлены')
  }

  const addStaffMember = (data: { name: string; email: string; role: Role }) => {
    const member: StaffMember = {
      id: `u-${Date.now()}`,
      enterpriseId: activeEnterpriseId,
      name: data.name.trim(),
      email: data.email.trim(),
      role: data.role,
      active: true,
    }
    setState((prev) => ({ ...prev, staff: [...prev.staff, member] }))
    notify('Сотрудник добавлен')
  }

  const removeStaffMember = (id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
    }))
    notify('Сотрудник уволен', 'info')
  }

  const addTariff = (name: string, pricePerSqm: number) => {
    const t: Tariff = {
      id: `t-${Date.now()}`,
      enterpriseId: activeEnterpriseId,
      name: name.trim(),
      pricePerSqm,
      active: true,
    }
    setState((prev) => ({ ...prev, tariffs: [...prev.tariffs, t] }))
    notify('Тариф создан')
  }

  const updateTariff = (id: string, name: string, pricePerSqm: number, active: boolean) => {
    setState((prev) => ({
      ...prev,
      tariffs: prev.tariffs.map((t) =>
        t.id === id ? { ...t, name: name.trim(), pricePerSqm, active } : t
      ),
    }))
    notify('Тариф обновлён')
  }

  const addCatalogItem = (kind: 'service' | 'extra_object', name: string, price: number) => {
    const item: CatalogItem = {
      id: `cat-${Date.now()}`,
      enterpriseId: activeEnterpriseId,
      kind,
      name: name.trim(),
      price,
      active: true,
    }
    setState((prev) => ({ ...prev, catalog: [...prev.catalog, item] }))
    notify(kind === 'service' ? 'Доп. услуга добавлена в прайс' : 'Доп. объект добавлен в прайс')
  }

  const updateCatalogItem = (id: string, name: string, price: number, active: boolean) => {
    setState((prev) => ({
      ...prev,
      catalog: prev.catalog.map((c) =>
        c.id === id ? { ...c, name: name.trim(), price, active } : c
      ),
    }))
    notify('Позиция прайса обновлена')
  }

  const createOrder: AppContextValue['createOrder'] = (input) => {
    const now = new Date().toISOString()
    const nextNo =
      state.orders.reduce((max, o) => Math.max(max, o.orderNo), 100) + 1

    const initialCarpets: Carpet[] =
      input.selfPickup && input.carpetCount && input.carpetCount > 0
        ? Array.from({ length: input.carpetCount }, (_, i) => ({
            id: `c-${nextNo}-${i + 1}`,
            label: `Ковёр ${i + 1}`,
            isExtra: false,
            status: 'pending',
            basePrice: 0,
            finalPrice: 0,
            services: [],
            defectPhotos: [],
          }))
        : []

    const order: Order = {
      id: `ord-${Date.now()}`,
      enterpriseId: activeEnterpriseId,
      orderNo: nextNo,
      clientName: input.clientName.trim(),
      clientPhone: input.clientPhone.trim(),
      address: input.selfPickup ? '' : input.address.trim(),
      scheduledDate: input.scheduledDate,
      selfPickup: input.selfPickup,
      tariffId: input.tariffId,
      status: input.selfPickup ? 'at_washer' : 'new',
      comment: input.comment?.trim(),
      driverId: input.selfPickup ? undefined : input.driverId || undefined,
      createdAt: now,
      atWasherAt: input.selfPickup ? now : undefined,
      carpets: initialCarpets,
      audit: [
        makeAudit(
          input.selfPickup
            ? `Самовывоз №${nextNo} оформлен — передан в стирку`
            : `Заказ №${nextNo} создан`
        ),
      ],
    }

    setState((prev) => {
      const cleanPhone = input.clientPhone.replace(/\D/g, '')
      const existingClient = prev.clients.find(
        (c) =>
          c.enterpriseId === activeEnterpriseId &&
          c.phone.replace(/\D/g, '') === cleanPhone
      )
      const nextClients = existingClient
        ? prev.clients.map((c) =>
            c.id === existingClient.id
              ? {
                  ...c,
                  name: input.clientName.trim() || c.name,
                  address: input.address.trim() || c.address,
                  lastOrderDate: input.scheduledDate,
                  ordersCount: c.ordersCount + 1,
                }
              : c
          )
        : [
            {
              id: `cl-${Date.now()}`,
              enterpriseId: activeEnterpriseId,
              name: input.clientName.trim(),
              phone: input.clientPhone.trim(),
              address: input.address.trim() || 'Самовывоз',
              lastOrderDate: input.scheduledDate,
              ordersCount: 1,
              totalSpent: 0,
            },
            ...prev.clients,
          ]

      return {
        ...prev,
        orders: [order, ...prev.orders],
        clients: nextClients,
      }
    })
    notify(
      input.selfPickup
        ? `Самовывоз №${nextNo} оформлен — ковры у стирщика`
        : `Заказ №${nextNo} создан`
    )
  }

  const cancelOrderWithReason = (orderId: string, reason: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'cancelled',
              cancelReason: reason,
              audit: [
                ...o.audit,
                makeAudit('Заказ отменён (архивирован, без удаления)', reason),
              ],
            }
          : o
      ),
    }))
    notify('Заказ переведён в «Отменён» с фиксацией причины в аудите', 'info')
  }

  const driverReportIssue: AppContextValue['driverReportIssue'] = (
    orderId,
    kind,
    reason,
    newDate
  ) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o
        if (kind === 'refused' && o.status === 'new') {
          return {
            ...o,
            status: 'cancelled',
            cancelReason: `Отказ при заборе: ${reason}`,
            audit: [
              ...o.audit,
              makeAudit('Водитель зафиксировал отказ клиента при заборе', reason),
            ],
          }
        }
        return {
          ...o,
          scheduledDate: newDate || o.scheduledDate,
          rescheduleReason: reason,
          audit: [
            ...o.audit,
            makeAudit(
              `Перенос / недозвон${newDate ? ` на ${newDate}` : ''}`,
              reason
            ),
          ],
        }
      }),
    }))
    notify('Причина зафиксирована в аудите, владелец уведомлён', 'info')
  }

  const driverPickupOrder: AppContextValue['driverPickupOrder'] = (
    orderId,
    carpetCount,
    extraCatalogIds,
    comment,
    defectPhotos
  ) => {
    const now = new Date().toISOString()
    const extras = extraCatalogIds
      .map((id) => state.catalog.find((c) => c.id === id))
      .filter((x): x is CatalogItem => Boolean(x))

    const carpets: Carpet[] = [
      ...Array.from({ length: carpetCount }, (_, i) => ({
        id: `c-${Date.now()}-${i + 1}`,
        label: `Ковёр ${i + 1}`,
        isExtra: false,
        status: 'pending' as const,
        basePrice: 0,
        finalPrice: 0,
        services: [],
        defectPhotos:
          i === 0
            ? defectPhotos.map((p, idx) => ({
                id: `ph-${Date.now()}-${idx}`,
                url: p.url,
                note: p.note || 'Дефект зафиксирован при заборе',
                stage: 'pickup' as const,
                createdAt: now,
              }))
            : [],
      })),
      ...extras.map((item, idx) => ({
        id: `c-ex-${Date.now()}-${idx}`,
        label: item.name,
        isExtra: true,
        extraCatalogId: item.id,
        status: 'pending' as const,
        basePrice: item.price,
        finalPrice: item.price,
        services: [],
        defectPhotos: [],
      })),
    ]

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'at_washer',
              driverId: currentUser?.role === 'driver' ? currentUser.id : o.driverId,
              comment: comment || o.comment,
              acceptedAt: o.acceptedAt ?? now,
              atWasherAt: now,
              carpets,
              audit: [
                ...o.audit,
                makeAudit(
                  `Забран водителем (${carpets.length} поз.) и передан в стирку`,
                  extras.length
                    ? `Доп. объекты по прайсу: ${extras.map((e) => e.name).join(', ')}`
                    : undefined
                ),
              ],
            }
          : o
      ),
    }))
    notify('Ковры приняты и переданы в цех стирки')
  }

  const driverDeliverOrder = (orderId: string, paymentMethod: PaymentMethod) => {
    const now = new Date().toISOString()
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'delivered',
              driverId: currentUser?.role === 'driver' ? currentUser.id : o.driverId,
              paymentMethod,
              cashHandedOver: paymentMethod !== 'Наличные',
              deliveredAt: now,
              audit: [
                ...o.audit,
                makeAudit(`Доставлено клиенту (Оплата: ${paymentMethod})`),
              ],
            }
          : o
      ),
    }))
    notify('Доставка зафиксирована — заказ отправлен владельцу на подтверждение')
  }

  const markDriverCashHandedOver = (driverId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.driverId === driverId &&
        o.paymentMethod === 'Наличные' &&
        !o.cashHandedOver &&
        (o.status === 'delivered' || o.status === 'closed')
          ? {
              ...o,
              cashHandedOver: true,
              audit: [...o.audit, makeAudit('Наличные сданы в кассу владельцу')],
            }
          : o
      ),
    }))
    notify('Касса водителя отмечена как сданная')
  }

  const washerTakeCarpet = (orderId: string, carpetId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id !== orderId
          ? o
          : {
              ...o,
              carpets: o.carpets.map((c) =>
                c.id === carpetId
                  ? {
                      ...c,
                      status: 'in_progress',
                      washerId: currentUser?.id,
                      washerName: currentUser?.name,
                    }
                  : c
              ),
            }
      ),
    }))
    notify('Ковёр взят в работу')
  }

  const washerCompleteCarpet: AppContextValue['washerCompleteCarpet'] = (
    orderId,
    carpetId,
    widthM,
    lengthM,
    serviceCatalogIds,
    defectPhoto
  ) => {
    const now = new Date().toISOString()
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o
        const tariff = prev.tariffs.find((t) => t.id === o.tariffId)
        const rate = tariff?.pricePerSqm ?? 1200

        const nextCarpets = o.carpets.map((c) => {
          if (c.id !== carpetId) return c
          const areaSqm = c.isExtra ? 0 : Number((widthM * lengthM).toFixed(2))
          const basePrice = c.isExtra
            ? c.basePrice
            : Math.round((areaSqm * rate) / 50) * 50
          const services = serviceCatalogIds
            .map((cid) => prev.catalog.find((x) => x.id === cid))
            .filter((x): x is CatalogItem => Boolean(x))
            .map((item) => ({
              id: `cs-${Date.now()}-${item.id}`,
              catalogItemId: item.id,
              name: item.name,
              price: item.price,
              addedByRole: (currentUser?.role ?? 'washer') as Role,
              addedByName: currentUser?.name ?? 'Стирщик',
            }))

          return {
            ...c,
            widthM: c.isExtra ? undefined : widthM,
            lengthM: c.isExtra ? undefined : lengthM,
            areaSqm: c.isExtra ? undefined : areaSqm,
            washerId: c.washerId ?? currentUser?.id,
            washerName: c.washerName ?? currentUser?.name,
            status: 'washed' as const,
            basePrice,
            finalPrice: basePrice,
            services,
            defectPhotos: defectPhoto
              ? [
                  ...c.defectPhotos,
                  {
                    id: `ph-${Date.now()}`,
                    url: defectPhoto.url,
                    note: defectPhoto.note || 'Фото в цеху',
                    stage: 'wash' as const,
                    createdAt: now,
                  },
                ]
              : c.defectPhotos,
          }
        })

        const allWashed = nextCarpets.every((c) => c.status === 'washed')
        return {
          ...o,
          status: allWashed ? 'at_packer' : o.status,
          carpets: nextCarpets,
          audit: [
            ...o.audit,
            makeAudit(
              allWashed
                ? 'Все ковры выстираны — заказ передан упаковщику'
                : 'Ковёр выстиран и замерен'
            ),
          ],
        }
      }),
    }))
    notify('Ковёр выполнен, стоимость рассчитана автоматически по тарифу')
  }

  const washerAddCarpetOrExtra = (orderId: string, extraCatalogId?: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o
        if (extraCatalogId) {
          const item = prev.catalog.find((c) => c.id === extraCatalogId)
          if (!item) return o
          const newCarpet: Carpet = {
            id: `c-ex-${Date.now()}`,
            label: item.name,
            isExtra: true,
            extraCatalogId: item.id,
            status: 'pending',
            basePrice: item.price,
            finalPrice: item.price,
            services: [],
            defectPhotos: [],
          }
          return {
            ...o,
            carpets: [...o.carpets, newCarpet],
            audit: [
              ...o.audit,
              makeAudit(`Добавлен доп. объект по прайсу: ${item.name} (${item.price} ₸)`),
            ],
          }
        }
        const count = o.carpets.filter((c) => !c.isExtra).length + 1
        const newCarpet: Carpet = {
          id: `c-${Date.now()}`,
          label: `Ковёр ${count}`,
          isExtra: false,
          status: 'pending',
          basePrice: 0,
          finalPrice: 0,
          services: [],
          defectPhotos: [],
        }
        return {
          ...o,
          carpets: [...o.carpets, newCarpet],
          audit: [...o.audit, makeAudit(`Добавлен ${newCarpet.label} в заказ`)],
        }
      }),
    }))
    notify(extraCatalogId ? 'Доп. объект добавлен по прайсу' : 'Ковёр добавлен')
  }

  const packerCompleteOrder: AppContextValue['packerCompleteOrder'] = (
    orderId,
    adjustments
  ) => {
    const now = new Date().toISOString()
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o
        const auditAdds: AuditEntry[] = []
        const nextCarpets = o.carpets.map((c) => {
          const adj = adjustments[c.id]
          if (adj && adj.price !== c.basePrice) {
            auditAdds.push(
              makeAudit(
                `Ручная корректировка цены (${c.label}): ${c.basePrice} ₸ → ${adj.price} ₸`,
                adj.reason
              )
            )
            return {
              ...c,
              finalPrice: adj.price,
              priceAdjustedManually: true,
              priceAdjustmentReason: adj.reason,
            }
          }
          return c
        })

        auditAdds.push(
          makeAudit(
            o.selfPickup
              ? 'Упаковано (самовывоз) — ожидает подтверждения владельца'
              : 'Упаковано и передано на доставку водителю'
          )
        )

        return {
          ...o,
          status: o.selfPickup ? 'delivered' : 'ready',
          packerId: currentUser?.id,
          packedAt: now,
          readyAt: now,
          deliveredAt: o.selfPickup ? now : o.deliveredAt,
          carpets: nextCarpets,
          audit: [...o.audit, ...auditAdds],
        }
      }),
    }))
    notify('Упаковка завершена, исполнитель зафиксирован в истории')
  }

  const adminConfirmOrder = (orderId: string) => {
    const now = new Date().toISOString()
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId)
      const orderSum = target
        ? target.carpets.reduce(
            (sum, c) =>
              sum + c.finalPrice + c.services.reduce((s, x) => s + x.price, 0),
            0
          )
        : 0

      return {
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'closed',
                closedAt: now,
                audit: [...o.audit, makeAudit('Выполнение подтверждено, заказ закрыт')],
              }
            : o
        ),
        clients: target
          ? prev.clients.map((cl) =>
              cl.phone.replace(/\D/g, '') === target.clientPhone.replace(/\D/g, '')
                ? { ...cl, totalSpent: cl.totalSpent + orderSum }
                : cl
            )
          : prev.clients,
      }
    })
    notify('Заказ подтверждён и закрыт')
  }

  return (
    <AppContext.Provider
      value={{
        state,
        currentUser,
        activeEnterpriseId,
        activeEnterprise,
        page,
        toasts,
        trackedOrderNo,
        highlightedScan,
        scannerOpen,
        pendingTagCode,
        setScannerOpen,
        clearHighlightedScan,
        openClientTracker,
        handleQrScan,
        toggleCarpetCheck,
        notify,
        navigate,
        loginAsRole,
        loginByEmail,
        logout,
        setActiveEnterpriseId,
        resetDemoData,
        addEnterprise,
        updateSalaryRates,
        addStaffMember,
        removeStaffMember,
        addTariff,
        updateTariff,
        addCatalogItem,
        updateCatalogItem,
        createOrder,
        cancelOrderWithReason,
        driverReportIssue,
        driverPickupOrder,
        driverDeliverOrder,
        markDriverCashHandedOver,
        washerTakeCarpet,
        washerCompleteCarpet,
        washerAddCarpetOrExtra,
        packerCompleteOrder,
        adminConfirmOrder,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
