import { useEffect, useMemo, useRef, useState } from 'react'
import jsQR from 'jsqr'
import { Camera, Keyboard, QrCode, ScanLine, Sparkles, X } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { buildCarpetTagCode } from '../utils/helpers'

export function QrScannerModal() {
  const {
    scannerOpen,
    setScannerOpen,
    handleQrScan,
    state,
    activeEnterpriseId,
    currentUser,
  } = useApp()

  const [mode, setMode] = useState<'manual' | 'camera'>('manual')
  const [codeInput, setCodeInput] = useState('')
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [cameraReady, setCameraReady] = useState(false)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)

  // Quick demo tags tailored to the current role
  const demoTags = useMemo(() => {
    const enterpriseOrders = state.orders.filter(
      (o) => o.enterpriseId === activeEnterpriseId && o.status !== 'cancelled'
    )
    const prioritized = enterpriseOrders.filter((o) => {
      if (currentUser?.role === 'washer') return o.status === 'at_washer'
      if (currentUser?.role === 'packer') return o.status === 'at_packer'
      if (currentUser?.role === 'driver') return o.status === 'ready' || o.status === 'new'
      return o.carpets.length > 0
    })
    const pool = prioritized.length > 0 ? prioritized : enterpriseOrders
    const items: { code: string; label: string; status: string }[] = []
    for (const o of pool) {
      if (o.carpets.length === 0) {
        items.push({ code: `WM-${o.orderNo}`, label: `Заказ №${o.orderNo}`, status: o.status })
      } else {
        o.carpets.forEach((c, idx) => {
          items.push({
            code: buildCarpetTagCode(o.orderNo, idx),
            label: `№${o.orderNo} · ${c.label}`,
            status: o.status,
          })
        })
      }
    }
    return items.slice(0, 6)
  }, [state.orders, activeEnterpriseId, currentUser?.role])

  useEffect(() => {
    if (!scannerOpen || mode !== 'camera') {
      stopCamera()
      return
    }

    let cancelled = false
    setCameraError(null)
    setCameraReady(false)

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Камера недоступна в этом браузере — используйте ввод кода или USB-сканер.')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          setCameraReady(true)
          tick()
        }
      } catch {
        setCameraError('Нет доступа к камере (или камера отсутствует на устройстве). Вы можете ввести код бирки вручную или протестировать на демо-бирках ниже.')
      }
    }

    function tick() {
      if (cancelled) return
      const video = videoRef.current
      const canvas = canvasRef.current
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const decoded = jsQR(img.data, img.width, img.height, {
            inversionAttempts: 'dontInvert',
          })
          if (decoded?.data) {
            const ok = handleQrScan(decoded.data)
            if (ok) {
              stopCamera()
              setScannerOpen(false)
              return
            }
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    startCamera()

    return () => {
      cancelled = true
      stopCamera()
    }
  }, [scannerOpen, mode, handleQrScan, setScannerOpen])

  function stopCamera() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraReady(false)
  }

  if (!scannerOpen) return null

  const submitManual = (e: React.FormEvent) => {
    e.preventDefault()
    if (!codeInput.trim()) return
    const ok = handleQrScan(codeInput)
    if (ok) {
      setCodeInput('')
      setScannerOpen(false)
    }
  }

  const runDemoScan = (code: string) => {
    const ok = handleQrScan(code)
    if (ok) setScannerOpen(false)
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="panel w-full max-w-lg space-y-4 p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ScanLine className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">QR-сканер бирок</h3>
              <p className="text-xs text-muted-foreground">
                Камера телефона, USB-сканер штрихкода или код бирки (напр. WM-103-1)
              </p>
            </div>
          </div>
          <button
            className="btn btn-outline p-2"
            onClick={() => setScannerOpen(false)}
            aria-label="Закрыть сканер"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setMode('manual')}
            className={`btn flex-1 text-xs ${mode === 'manual' ? 'btn-primary' : 'btn-outline'}`}
          >
            <Keyboard className="h-4 w-4" />
            USB-сканер / Код
          </button>
          <button
            onClick={() => setMode('camera')}
            className={`btn flex-1 text-xs ${mode === 'camera' ? 'btn-primary' : 'btn-outline'}`}
          >
            <Camera className="h-4 w-4" />
            Камера (живой QR)
          </button>
        </div>

        {mode === 'camera' ? (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-xl border border-border bg-black/90 aspect-video flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />
              {cameraReady && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-44 w-44 rounded-2xl border-2 border-emerald-400 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
                </div>
              )}
              {!cameraReady && !cameraError && (
                <div className="absolute text-xs font-semibold text-white/80">
                  Включаем камеру…
                </div>
              )}
            </div>
            {cameraError && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                {cameraError}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={submitManual} className="space-y-3">
            <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
              Отсканируйте USB-сканером или введите код бирки / ссылку
              <input
                autoFocus
                className="field font-mono text-sm"
                placeholder="WM-103-1 или ?track=WM-104"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
              />
            </label>
            <button type="submit" className="btn btn-primary w-full text-xs">
              <QrCode className="h-4 w-4" />
              Найти и отметить ковёр
            </button>
          </form>
        )}

        {/* Instant demo test scan pills */}
        <div className="border-t border-border pt-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Быстрый тест-скан (имитация сканера для демонстрации)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {demoTags.map((t) => (
              <button
                key={t.code}
                type="button"
                onClick={() => runDemoScan(t.code)}
                className="rounded-lg border border-border bg-background/80 px-2.5 py-1.5 text-left text-[11px] font-semibold transition hover:border-primary hover:bg-accent"
              >
                <span className="font-mono font-bold text-primary">{t.code}</span>{' '}
                <span className="text-muted-foreground">({t.label})</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
