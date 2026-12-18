import { Sparkles } from 'lucide-react'

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <Sparkles className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-sm font-extrabold tracking-tight text-foreground">
            WASH МАСТЕР
          </div>
          <div className="text-[11px] font-medium text-muted-foreground">
            Прачечная ковров · CRM & Цех
          </div>
        </div>
      )}
    </div>
  )
}
