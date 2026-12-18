import { useMemo, useState } from 'react'
import { Plus, ShieldCheck, Tag } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { formatKzt } from '../utils/helpers'

export function TariffsPage() {
  const {
    state,
    activeEnterpriseId,
    addTariff,
    updateTariff,
    addCatalogItem,
    updateCatalogItem,
  } = useApp()

  const tariffs = useMemo(
    () => state.tariffs.filter((t) => t.enterpriseId === activeEnterpriseId),
    [state.tariffs, activeEnterpriseId]
  )
  const services = useMemo(
    () =>
      state.catalog.filter(
        (c) => c.enterpriseId === activeEnterpriseId && c.kind === 'service'
      ),
    [state.catalog, activeEnterpriseId]
  )
  const extraObjects = useMemo(
    () =>
      state.catalog.filter(
        (c) => c.enterpriseId === activeEnterpriseId && c.kind === 'extra_object'
      ),
    [state.catalog, activeEnterpriseId]
  )

  const [tName, setTName] = useState('')
  const [tPrice, setTPrice] = useState(1400)
  const [sName, setSName] = useState('')
  const [sPrice, setSPrice] = useState(1500)
  const [eName, setEName] = useState('')
  const [ePrice, setEPrice] = useState(2500)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Тарифы и фиксированный прайс
        </h1>
        <p className="text-sm text-muted-foreground">
          Водители и стирщики выбирают позиции только из этого прайса — никто не назначает цены «из головы».
        </p>
      </div>

      {/* Tariffs per sqm */}
      <section className="panel p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Tag className="h-5 w-5 text-primary" />
          <h2 className="text-base font-extrabold">Тарифы за м²</h2>
        </div>

        <div className="space-y-2.5">
          {tariffs.map((t) => (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-sm"
            >
              <div>
                <div className="font-bold">{t.name}</div>
                <div className="font-mono text-xs text-primary">
                  {formatKzt(t.pricePerSqm)} / м²
                </div>
              </div>
              <button
                className="btn btn-outline min-h-8 px-3 py-1 text-xs"
                onClick={() => updateTariff(t.id, t.name, t.pricePerSqm, !t.active)}
              >
                {t.active ? 'Активен (откл.)' : 'Отключён (вкл.)'}
              </button>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!tName.trim()) return
            addTariff(tName, tPrice)
            setTName('')
          }}
          className="grid gap-3 border-t border-border pt-4 sm:grid-cols-3"
        >
          <input
            className="field text-xs"
            placeholder="Название тарифа (напр. Премиум)"
            value={tName}
            onChange={(e) => setTName(e.target.value)}
            required
          />
          <input
            type="number"
            min={100}
            step={50}
            className="field text-xs"
            value={tPrice}
            onChange={(e) => setTPrice(Number(e.target.value) || 0)}
            required
          />
          <button type="submit" className="btn btn-primary text-xs">
            <Plus className="h-4 w-4" />
            Добавить тариф
          </button>
        </form>
      </section>

      {/* Fixed Extra Services & Extra Objects */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-extrabold">Прайс доп. услуг (для стирщика)</h2>
              <p className="text-xs text-muted-foreground">
                Выведение пятен, удаление запаха, оверлок.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {services.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-bold">{s.name}</div>
                  <div className="font-mono text-primary">{formatKzt(s.price)}</div>
                </div>
                <button
                  className="btn btn-outline min-h-8 px-2.5 py-1 text-[11px]"
                  onClick={() => updateCatalogItem(s.id, s.name, s.price, !s.active)}
                >
                  {s.active ? 'Активна' : 'Откл.'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!sName.trim()) return
              addCatalogItem('service', sName, sPrice)
              setSName('')
            }}
            className="grid gap-2 border-t border-border pt-3 sm:grid-cols-3"
          >
            <input
              className="field text-xs sm:col-span-2"
              placeholder="Название доп. услуги"
              value={sName}
              onChange={(e) => setSName(e.target.value)}
              required
            />
            <input
              type="number"
              min={100}
              step={100}
              className="field text-xs"
              value={sPrice}
              onChange={(e) => setSPrice(Number(e.target.value) || 0)}
              required
            />
            <button type="submit" className="btn btn-primary text-xs sm:col-span-3">
              <Plus className="h-4 w-4" />
              Добавить услугу в прайс
            </button>
          </form>
        </section>

        <section className="panel p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-extrabold">
                Прайс доп. объектов (водитель и цех)
              </h2>
              <p className="text-xs text-muted-foreground">
                Пледы, дорожки, подушки — фиксированная стоимость.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {extraObjects.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-bold">{item.name}</div>
                  <div className="font-mono text-primary">{formatKzt(item.price)}</div>
                </div>
                <button
                  className="btn btn-outline min-h-8 px-2.5 py-1 text-[11px]"
                  onClick={() =>
                    updateCatalogItem(item.id, item.name, item.price, !item.active)
                  }
                >
                  {item.active ? 'Активен' : 'Откл.'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!eName.trim()) return
              addCatalogItem('extra_object', eName, ePrice)
              setEName('')
            }}
            className="grid gap-2 border-t border-border pt-3 sm:grid-cols-3"
          >
            <input
              className="field text-xs sm:col-span-2"
              placeholder="Название доп. объекта"
              value={eName}
              onChange={(e) => setEName(e.target.value)}
              required
            />
            <input
              type="number"
              min={100}
              step={100}
              className="field text-xs"
              value={ePrice}
              onChange={(e) => setEPrice(Number(e.target.value) || 0)}
              required
            />
            <button type="submit" className="btn btn-primary text-xs sm:col-span-3">
              <Plus className="h-4 w-4" />
              Добавить объект в прайс
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
