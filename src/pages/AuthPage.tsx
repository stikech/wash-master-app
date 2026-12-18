import { useState } from 'react'
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { useApp } from '../store/AppContext'
import { ROLE_LABELS } from '../utils/helpers'

export function AuthPage() {
  const { navigate, loginByEmail, loginAsRole, state } = useApp()
  const [email, setEmail] = useState('owner@washmaster.kz')
  const [password, setPassword] = useState('123456')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    loginByEmail(email)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-transparent p-4">
      <div className="w-full max-w-md space-y-5">
        <button
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          onClick={() => navigate('landing')}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          На главную
        </button>

        <div className="panel p-6 sm:p-8">
          <div className="mb-6 space-y-3">
            <BrandMark />
            <div>
              <h1 className="text-xl font-extrabold text-foreground">
                Вход в систему
              </h1>
              <p className="text-xs text-muted-foreground">
                Доступ выдаётся владельцем предприятия или супер-админом. Публичная регистрация отключена.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
              Email сотрудника
              <input
                type="email"
                className="field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
              Пароль
              <input
                type="password"
                className="field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="btn btn-primary w-full">
              <Lock className="h-4 w-4" />
              Войти
            </button>
          </form>

          <div className="mt-6 border-t border-border pt-5">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Быстрый вход для демонстрации
            </div>
            <div className="grid grid-cols-2 gap-2">
              {state.staff.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => loginAsRole(s.role)}
                  className="rounded-lg border border-border bg-background/60 px-3 py-2 text-left text-xs transition hover:border-primary/60 hover:bg-accent/50"
                >
                  <div className="font-bold text-foreground">{ROLE_LABELS[s.role]}</div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {s.email}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
