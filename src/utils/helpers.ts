import type { Carpet, Order, OrderStatus, Role } from '../types'

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Супер-админ',
  admin: 'Владелец',
  driver: 'Водитель',
  washer: 'Стирщик',
  packer: 'Упаковщик',
}

export const STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; bg: string }
> = {
  new: { label: 'Новый (забор)', color: 'text-amber-800', bg: 'bg-amber-100/80' },
  at_washer: { label: 'В стирке', color: 'text-sky-800', bg: 'bg-sky-100/80' },
  at_packer: { label: 'На упаковке', color: 'text-violet-800', bg: 'bg-violet-100/80' },
  ready: { label: 'Готов к доставке', color: 'text-emerald-800', bg: 'bg-emerald-100/80' },
  delivered: { label: 'Ожидает подтверждения', color: 'text-teal-800', bg: 'bg-teal-100/80' },
  closed: { label: 'Закрыт', color: 'text-stone-700', bg: 'bg-stone-200/80' },
  cancelled: { label: 'Отменён', color: 'text-rose-800', bg: 'bg-rose-100/80' },
}

export function formatKzt(value: number): string {
  return `${Math.round(value).toLocaleString('ru-RU')} ₸`
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function calcCarpetTotal(c: Carpet): number {
  const servicesSum = c.services.reduce((acc, s) => acc + s.price, 0)
  return Math.round(c.finalPrice + servicesSum)
}

export function calcOrderTotal(order: Order): number {
  return order.carpets.reduce((acc, c) => acc + calcCarpetTotal(c), 0)
}

export function calcOrderArea(order: Order): number {
  return order.carpets.reduce((acc, c) => acc + (c.areaSqm ?? 0), 0)
}

export function hasManualPriceAdjustment(order: Order): boolean {
  return order.carpets.some((c) => c.priceAdjustedManually)
}

export function normalizePhoneForWa(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('8') && digits.length === 11) {
    return '7' + digits.slice(1)
  }
  return digits
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const clean = normalizePhoneForWa(phone)
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`
}

export function build2GisUrl(address: string, city = 'Алматы'): string {
  return `https://2gis.kz/search/${encodeURIComponent(`${city}, ${address}`)}`
}

export function buildCarpetTagCode(orderNo: number, carpetIndexZeroBased: number): string {
  return `WM-${orderNo}-${carpetIndexZeroBased + 1}`
}

export function buildCarpetTagUrl(orderNo: number, carpetIndexZeroBased: number): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://wash-master.kz'
  return `${origin}/?tag=${encodeURIComponent(buildCarpetTagCode(orderNo, carpetIndexZeroBased))}`
}

export function buildClientTrackUrl(orderNo: number): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://wash-master.kz'
  return `${origin}/?track=WM-${orderNo}`
}

export type ParsedQrScan =
  | { kind: 'tag'; orderNo: number; carpetIndex: number; code: string }
  | { kind: 'track'; orderNo: number; code: string }
  | { kind: 'order'; orderNo: number; code: string }

export function parseQrCodeInput(raw: string): ParsedQrScan | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  // 1. Try URL query parameters (?tag=WM-104-1 or ?track=WM-104)
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.includes('?')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://local.test/${trimmed.replace(/^\/+/, '')}`)
      const tag = url.searchParams.get('tag')
      if (tag) return parseQrCodeInput(tag)
      const track = url.searchParams.get('track')
      if (track) {
        const m = track.toUpperCase().match(/(?:WM-)?(\d+)/)
        if (m) return { kind: 'track', orderNo: Number(m[1]), code: `WM-${m[1]}` }
      }
    }
  } catch {
    // continue regex parsing
  }

  const upper = trimmed.toUpperCase()
  // 2. WM-104-2 or 104-2
  const tagMatch = upper.match(/^(?:WM-)?(\d+)-(\d+)$/)
  if (tagMatch) {
    const orderNo = Number(tagMatch[1])
    const idx = Math.max(0, Number(tagMatch[2]) - 1)
    return { kind: 'tag', orderNo, carpetIndex: idx, code: buildCarpetTagCode(orderNo, idx) }
  }

  // 3. WM-104
  const wmOrder = upper.match(/^WM-(\d+)$/)
  if (wmOrder) {
    const orderNo = Number(wmOrder[1])
    return { kind: 'order', orderNo, code: `WM-${orderNo}` }
  }

  // 4. Plain order number (#104 or 104)
  const plain = upper.match(/^#?№?(\d{2,6})$/)
  if (plain) {
    const orderNo = Number(plain[1])
    return { kind: 'order', orderNo, code: `WM-${orderNo}` }
  }

  return null
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 7) return '***'
  return `+${digits.slice(0, 1)} ${digits.slice(1, 4)} *** ${digits.slice(-4, -2)} ${digits.slice(-2)}`
}

export function playScanBeep(ok = true) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = ok ? 920 : 320
    gain.gain.value = 0.08
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + (ok ? 0.11 : 0.22))
  } catch {
    // ignore audio errors
  }
}

export function buildOrderWaMessage(order: Order, kind: 'pickup' | 'ready' | 'reminder'): string {
  const total = calcOrderTotal(order)
  const area = calcOrderArea(order)
  const trackUrl = buildClientTrackUrl(order.orderNo)
  if (kind === 'pickup') {
    return `Здравствуйте, ${order.clientName}! Ваш заказ №${order.orderNo} принят в WASH МАСТЕР (${order.carpets.length} поз.). Отслеживать готовность онлайн: ${trackUrl}`
  }
  if (kind === 'ready') {
    return `Здравствуйте, ${order.clientName}! Заказ №${order.orderNo} готов после чистки и упаковки. Площадь: ${area.toFixed(2)} м², к оплате: ${formatKzt(total)}. Детали и фото: ${trackUrl} — Когда удобно принять доставку? (Kaspi перевод / наличные)`
  }
  return `Здравствуйте, ${order.clientName}! Прошло 6 месяцев с вашей последней чистки ковров в WASH МАСТЕР. Хотите освежить ковры со скидкой 10% для постоянных клиентов?`
}

export function exportOrdersToCsv(orders: Order[], staffMap: Map<string, string>) {
  const headers = [
    '№ заказа',
    'Дата',
    'Статус',
    'Клиент',
    'Телефон',
    'Адрес',
    'Самовывоз',
    'Ковров',
    'Площадь м²',
    'Сумма ₸',
    'Оплата',
    'Водитель',
    'Ручная правка цены',
    'Причина отмены',
  ]
  const rows = orders.map((o) => [
    o.orderNo,
    o.scheduledDate,
    STATUS_META[o.status].label,
    o.clientName,
    o.clientPhone,
    o.address || 'Самовывоз',
    o.selfPickup ? 'Да' : 'Нет',
    o.carpets.length,
    calcOrderArea(o).toFixed(2),
    calcOrderTotal(o),
    o.paymentMethod || '',
    o.driverId ? staffMap.get(o.driverId) || '' : '',
    hasManualPriceAdjustment(o) ? 'Да' : 'Нет',
    o.cancelReason || '',
  ])

  const escape = (val: string | number) => {
    const s = String(val).replace(/"/g, '""')
    return `"${s}"`
  }
  const csv =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escape).join(';')).join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `wash-master-orders-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
