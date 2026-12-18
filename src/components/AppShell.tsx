import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  PlusCircle,
  RotateCcw,
  ScanLine,
  Sparkles,
  Tag,
  Truck,
  Users,
  WalletCards,
} from 'lucide-react'
import { BrandMark } from './BrandMark'
import { useApp } from '../store/AppContext'
import type { AppPage, Role } from '../types'
import { ROLE_LABELS } from '../utils/helpers'

interface NavItem {
  page: AppPage
  label: string
  icon: typeof LayoutDashboard
}

const MANAGEMENT_NAV: NavItem[] = [
  { page: 'dashboard', label: 'Дашборд и касса', icon: LayoutDashboard },
  { page: 'new-order', label: 'Новый заказ', icon: PlusCircle },
  { page: 'self-pickup', label: 'Самовывоз', icon: WalletCards },
  { page: 'orders', label: 'Все заказы', icon: ClipboardList },
  { page: 'clients', label: 'Клиенты (CRM)', icon: Users },
  { page: 'tariffs', label: 'Тарифы и прайс', icon: Tag },
]

const WORKSHOP_NAV: NavItem[] = [
  { page: 'driver', label: 'Рейсы', icon: Truck },
  { page: 'washer', label: 'Ковры', icon: Sparkles },
  { page: 'packer', label: 'Упаковка', icon: Package },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    activeEnterprise,
    state,
    setActiveEnterpriseId,
    page,
    navigate,
    loginAsRole,
    logout,
    resetDemoData,
    setScannerOpen,
  } = useApp()

  if (!currentUser) return <>{children}</>

  const role = currentUser.role
  const isManager = role === 'admin' || role === 'super_admin'

  const workerNav: NavItem[] =
    role === 'driver'
      ? [{ page: 'driver', label: 'Мои рейсы и смена', icon: Truck }]
      : role === 'washer'
        ? [{ page: 'washer', label: 'Ковры в работе', icon: Sparkles }]
        : [{ page: 'packer', label: 'Упаковка', icon: Package }]

  const demoSwitchRoles: Role[] = ['admin', 'driver', 'washer', 'packer', 'super_admin']

  return (
    <div className="min-h-screen bg-transparent text-foreground lg:flex">
      {/* Sidebar */}
      <aside className="no-print flex flex-col border-b border-sidebar-border/80 bg-sidebar/88 backdrop-blur-md lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-4">
          <button onClick={() => navigate('landing')} className="text-left">
            <BrandMark />
          </button>
        </div>

        {/* Enterprise switcher for super_admin, badge for others */}
        <div className="border-b border-sidebar-border px-4 py-3">
          {role === 'super_admin' ? (
            <label className="block space-y-1 text-[11px] font-semibold text-muted-foreground">
              Активный филиал
              <select
                className="field min-h-9 py-1.5 text-xs font-semibold"
                value={activeEnterprise.id}
                onChange={(e) => setActiveEnterpriseId(e.target.value)}
              >
                {state.enterprises.map((ent) => (
                  <option key={ent.id} value={ent.id}>
                    {ent.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="rounded-lg bg-background/80 px-3 py-2 text-xs">
              <div className="font-bold text-foreground">{activeEnterprise.name}</div>
              <div className="text-[11px] text-muted-foreground">
                {ROLE_LABELS[role]} · {currentUser.name}
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {role === 'super_admin' && (
            <div className="space-y-1">
              <div className="px-2.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Сеть
              </div>
              <button
                onClick={() => navigate('enterprises')}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  page === 'enterprises'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-foreground hover:bg-muted'
                }`}
              >
                <Building2 className="h-4 w-4" />
                Предприятия
              </button>
            </div>
          )}

          {isManager ? (
            <>
              <div className="space-y-1">
                <div className="px-2.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  Управление
                </div>
                {MANAGEMENT_NAV.map((item) => (
                  <button
                    key={item.page}
                    onClick={() => navigate(item.page)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      page === item.page
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1 border-t border-sidebar-border pt-4">
                <div className="px-2.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  Режим цеха (подмена)
                </div>
                {WORKSHOP_NAV.map((item) => (
                  <button
                    key={item.page}
                    onClick={() => navigate(item.page)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      page === item.page
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-1">
              <div className="px-2.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Рабочая зона
              </div>
              {workerNav.map((item) => (
                <button
                  key={item.page}
                  onClick={() => navigate(item.page)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    page === item.page
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground hover:bg-muted'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </button>
              ))}
              <div className="mt-3 rounded-xl border border-border bg-background/70 p-3 text-[11px] leading-relaxed text-muted-foreground">
                Доступ к общей базе клиентов, выручке и удалению заказов ограничен политикой безопасности.
              </div>
            </div>
          )}
        </nav>

        <div className="border-t border-sidebar-border p-3 space-y-2">
          <button
            onClick={resetDemoData}
            className="btn btn-outline w-full min-h-9 py-1.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Сбросить демо
          </button>
          <button
            onClick={logout}
            className="btn btn-outline w-full min-h-9 py-1.5 text-xs text-muted-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
            Выйти
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Demo Role Switcher + QR Scanner Topbar */}
        <div className="no-print border-b border-border bg-card/85 px-4 py-2.5 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setScannerOpen(true)}
                className="btn btn-primary min-h-8 px-3 py-1 text-xs"
              >
                <ScanLine className="h-3.5 w-3.5" />
                QR-сканер
              </button>
              <span className="hidden text-xs font-semibold text-muted-foreground sm:inline">
                Роль:
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {demoSwitchRoles.map((r) => (
                <button
                  key={r}
                  onClick={() => loginAsRole(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    r === role
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground hover:bg-muted'
                  }`}
                >
                  {ROLE_LABELS[r]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
