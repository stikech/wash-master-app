import { useState } from 'react'
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Printer,
  QrCode,
  Receipt,
  X,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import type { Order } from '../types'
import {
  buildCarpetTagCode,
  buildCarpetTagUrl,
  buildClientTrackUrl,
  buildOrderWaMessage,
  buildWhatsAppUrl,
  calcOrderArea,
  calcOrderTotal,
  formatKzt,
} from '../utils/helpers'
import { QrCodeImg } from './QrCodeImg'

type PrintPreset = 'a4' | 'thermal58' | 'thermal80'

export function QrTagModal({
  order,
  tariffName,
  onClose,
}: {
  order: Order
  tariffName: string
  onClose: () => void
}) {
  const { openClientTracker, notify } = useApp()
  const [tab, setTab] = useState<'workshop' | 'client'>('workshop')
  const [preset, setPreset] = useState<PrintPreset>('a4')
  const [copied, setCopied] = useState(false)

  const tags =
    order.carpets.length > 0
      ? order.carpets
      : [
          {
            id: 'placeholder',
            label: 'Ковёр 1 (ожидает забора)',
            isExtra: false,
            areaSqm: undefined,
            services: [],
          },
        ]

  const trackUrl = buildClientTrackUrl(order.orderNo)

  const copyTrackLink = async () => {
    try {
      await navigator.clipboard.writeText(trackUrl)
      setCopied(true)
      notify('Ссылка трекера скопирована')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      notify(trackUrl, 'info')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <style>{`
        @media print {
          @page {
            size: ${preset === 'thermal58' ? '58mm 40mm' : preset === 'thermal80' ? '80mm 50mm' : 'A4'};
            margin: ${preset === 'a4' ? '10mm' : '2mm'};
          }
          body * { visibility: hidden; }
          #qr-print-area, #qr-print-area * { visibility: visible; }
          #qr-print-area {
            position: fixed;
            inset: 0;
            background: white !important;
            padding: 0 !important;
          }
        }
      `}</style>

      <div className="panel max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold">
              QR-бирки и квитанция — Заказ №{order.orderNo}
            </h3>
            <p className="text-xs text-muted-foreground">
              Настоящие QR-коды ISO 18004 — сканируются камерой телефона, встроенным сканером и USB-сканером.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn btn-primary text-xs" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Печать
            </button>
            <button className="btn btn-outline p-2" onClick={onClose} aria-label="Закрыть">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mode tabs & Printer format */}
        <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex gap-2">
            <button
              onClick={() => setTab('workshop')}
              className={`btn min-h-9 px-3 py-1.5 text-xs ${
                tab === 'workshop' ? 'btn-primary' : 'btn-outline'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              Бирки на ковры ({tags.length})
            </button>
            <button
              onClick={() => setTab('client')}
              className={`btn min-h-9 px-3 py-1.5 text-xs ${
                tab === 'client' ? 'btn-primary' : 'btn-outline'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              QR-трекер клиенту
            </button>
          </div>

          {tab === 'workshop' && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-muted-foreground">Принтер:</span>
              {(
                [
                  ['a4', 'A4 (сетка)'],
                  ['thermal58', '58×40 мм'],
                  ['thermal80', '80×50 мм'],
                ] as [PrintPreset, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setPreset(id)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    preset === id
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Printable area */}
        <div id="qr-print-area">
          {tab === 'workshop' ? (
            <div
              className={
                preset === 'a4'
                  ? 'grid gap-4 sm:grid-cols-2'
                  : 'flex flex-col items-center gap-4'
              }
            >
              {tags.map((c, idx) => {
                const code = buildCarpetTagCode(order.orderNo, idx)
                const url = buildCarpetTagUrl(order.orderNo, idx)
                const compact = preset === 'thermal58'
                return (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-border bg-white p-3.5 ${
                      preset === 'thermal58'
                        ? 'w-[260px]'
                        : preset === 'thermal80'
                          ? 'w-[340px]'
                          : 'w-full'
                    }`}
                  >
                    <div className="min-w-0 space-y-1 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-foreground px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                          {code}
                        </span>
                        <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-extrabold text-accent-foreground">
                          {idx + 1} / {tags.length}
                        </span>
                      </div>
                      <div className="text-lg leading-none font-extrabold text-foreground">
                        Заказ №{order.orderNo}
                      </div>
                      <div className="truncate font-bold text-foreground">
                        {c.label}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Тариф: <strong className="text-foreground">{tariffName}</strong>
                      </div>
                      {c.areaSqm ? (
                        <div className="font-mono text-[11px] font-bold text-primary">
                          {c.areaSqm.toFixed(2)} м²
                        </div>
                      ) : null}
                      {c.services.length > 0 && (
                        <div className="truncate text-[10px] font-semibold text-amber-800">
                          + {c.services.map((s) => s.name).join(', ')}
                        </div>
                      )}
                      <div className="text-[10px] text-muted-foreground">
                        {order.selfPickup ? 'САМОВЫВОЗ' : 'ДОСТАВКА · Телефон скрыт'}
                      </div>
                    </div>

                    <QrCodeImg value={url} size={compact ? 74 : 92} className="shrink-0" />
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="mx-auto max-w-md space-y-4 rounded-2xl border-2 border-dashed border-border bg-white p-6 text-center">
              <div className="text-xs font-extrabold tracking-wider text-primary uppercase">
                WASH МАСТЕР · Квитанция клиента
              </div>
              <div className="text-2xl font-extrabold">Заказ №{order.orderNo}</div>
              <p className="text-xs text-muted-foreground">
                Отсканируйте QR-код камерой телефона, чтобы в реальном времени видеть этап чистки, замеры м², фото дефектов и точную сумму к оплате.
              </p>
              <div className="flex justify-center py-2">
                <QrCodeImg value={trackUrl} size={160} />
              </div>
              <div className="rounded-xl bg-background/80 p-3 text-left text-xs space-y-1">
                <div>
                  Позиций: <strong>{order.carpets.length || 'уточняется при заборе'}</strong>
                  {calcOrderArea(order) > 0 && (
                    <> · Площадь: <strong>{calcOrderArea(order).toFixed(2)} м²</strong></>
                  )}
                </div>
                {calcOrderTotal(order) > 0 && (
                  <div>
                    Сумма: <strong>{formatKzt(calcOrderTotal(order))}</strong>
                  </div>
                )}
                <div className="truncate font-mono text-[11px] text-primary">
                  {trackUrl}
                </div>
              </div>

              <div className="no-print flex flex-wrap justify-center gap-2 pt-2">
                <button
                  className="btn btn-primary text-xs"
                  onClick={() => {
                    onClose()
                    openClientTracker(order.orderNo)
                  }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Открыть трекер
                </button>
                <button className="btn btn-outline text-xs" onClick={copyTrackLink}>
                  {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Скопировано' : 'Копировать ссылку'}
                </button>
                <a
                  href={buildWhatsAppUrl(
                    order.clientPhone,
                    buildOrderWaMessage(order, order.status === 'ready' ? 'ready' : 'pickup')
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline text-xs text-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  В WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
