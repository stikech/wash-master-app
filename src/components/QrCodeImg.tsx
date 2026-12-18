import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export function QrCodeImg({
  value,
  size = 96,
  className = '',
}: {
  value: string
  size?: number
  className?: string
}) {
  const [src, setSrc] = useState<string>('')

  useEffect(() => {
    let active = true
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#182420', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setSrc(url)
      })
      .catch(() => {
        if (active) setSrc('')
      })
    return () => {
      active = false
    }
  }, [value, size])

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`animate-pulse rounded-lg bg-muted ${className}`}
      />
    )
  }

  return (
    <img
      src={src}
      alt={`QR ${value}`}
      width={size}
      height={size}
      className={`rounded-lg border border-border bg-white p-1 ${className}`}
    />
  )
}
