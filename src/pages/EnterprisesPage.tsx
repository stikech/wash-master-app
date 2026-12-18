import { useState } from 'react'
import { ArrowRight, Building2, Plus } from 'lucide-react'
import { useApp } from '../store/AppContext'

export function EnterprisesPage() {
  const { state, activeEnterpriseId, setActiveEnterpriseId, addEnterprise, navigate } =
    useApp()
  const [name, setName] = useState('')
  const [city, setCity] = useState('Шымкент')
  const [ownerName, setOwnerName] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !ownerName.trim() || !ownerEmail.trim()) return
    addEnterprise({ name, city, ownerName, ownerEmail })
    setName('')
    setOwnerName('')
    setOwnerEmail('')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Предприятия сети</h1>
        <p className="text-sm text-muted-foreground">
          Создавайте отдельные рабочие пространства для филиалов или франчайзи и открывайте любое предприятие для контроля.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {state.enterprises.map((ent) => {
          const isCurrent = ent.id === activeEnterpriseId
          return (
            <div
              key={ent.id}
              className={`panel flex flex-col justify-between gap-4 p-5 ${
                isCurrent ? 'border-primary' : ''
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-primary" />
                    <span className="font-extrabold text-foreground">{ent.name}</span>
                  </div>
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                    {ent.city}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  Владелец: <strong>{ent.ownerName}</strong> ({ent.ownerEmail})
                </div>
              </div>
              <button
                className="btn btn-primary w-full text-xs"
                onClick={() => {
                  setActiveEnterpriseId(ent.id)
                  navigate('dashboard')
                }}
              >
                Открыть дашборд предприятия
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>

      <form onSubmit={handleSubmit} className="panel space-y-4 p-5">
        <h2 className="text-base font-extrabold">Новое предприятие и доступ владельца</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            className="field text-xs"
            placeholder="Название (напр. WASH МАСТЕР — Шымкент)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="field text-xs"
            placeholder="Город"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          />
          <input
            className="field text-xs"
            placeholder="Имя владельца"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            required
          />
          <input
            type="email"
            className="field text-xs"
            placeholder="Email владельца"
            value={ownerEmail}
            onChange={(e) => setOwnerEmail(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary text-xs">
          <Plus className="h-4 w-4" />
          Создать предприятие и доступ
        </button>
      </form>
    </div>
  )
}
