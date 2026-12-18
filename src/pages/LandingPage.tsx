import {
  ArrowRight,
  Banknote,
  Building2,
  Calculator,
  Camera,
  CheckCircle2,
  Download,
  MessageCircle,
  Package,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
  UserCheck,
} from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { useApp } from '../store/AppContext'
import type { Role } from '../types'

const DEMO_ROLES: {
  role: Role
  title: string
  subtitle: string
  highlight: string
  icon: typeof ShieldCheck
}[] = [
  {
    role: 'admin',
    title: 'Владелец прачечной',
    subtitle: 'Дашборд, касса водителей (Нал/Kaspi), сдельная зарплата, CRM клиентов, прайс и аудит.',
    highlight: 'Главный экран для покупателя',
    icon: UserCheck,
  },
  {
    role: 'driver',
    title: 'Водитель',
    subtitle: 'Только свои рейсы, 2ГИС, WhatsApp, фото дефектов, прайс доп. объектов. Без удаления заказов.',
    highlight: 'Анти-воровство',
    icon: Truck,
  },
  {
    role: 'washer',
    title: 'Стирщик',
    subtitle: 'Только ковры в цеху без телефонов и выручки. Замеры м², доп. услуги по прайсу и QR-бирки.',
    highlight: 'Изолированный цех',
    icon: Sparkles,
  },
  {
    role: 'packer',
    title: 'Упаковщик',
    subtitle: 'Сверка замеров, авторасчёт, QR-бирки и аудит любых ручных правок цены.',
    highlight: 'Контроль расчёта',
    icon: Package,
  },
  {
    role: 'super_admin',
    title: 'Супер-админ (Сеть)',
    subtitle: 'Управление несколькими филиалами / предприятиями и выдача доступов владельцам.',
    highlight: 'Франшиза и сеть',
    icon: Building2,
  },
]

const BENEFITS = [
  {
    icon: Banknote,
    title: 'Контроль наличных и Kaspi',
    desc: 'Сверка кассы по каждому водителю за смену и запрет удаления заказов — деньги не теряются.',
  },
  {
    icon: Calculator,
    title: 'Авторасчёт сдельной зарплаты',
    desc: 'Система сама считает зарплату стирщику (за м²), водителю (за рейсы) и упаковщику (за ковры).',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp и 2ГИС в 1 клик',
    desc: 'Готовые сообщения клиенту о заборе, сумме к оплате и напоминания о повторной чистке через 6 мес.',
  },
  {
    icon: Camera,
    title: 'Фото дефектов и QR-бирки',
    desc: 'Фиксация пятен до стирки снимает споры с клиентом, а QR-бирки исключают перепутанные ковры.',
  },
]

export function LandingPage() {
  const { navigate, loginAsRole, openClientTracker, pendingTagCode } = useApp()

  return (
    <div className="min-h-screen bg-transparent text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-white/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <BrandMark />
          <div className="flex items-center gap-2.5">
            <button
              className="btn btn-outline text-xs sm:text-sm"
              onClick={() => navigate('auth')}
            >
              Войти по email
            </button>
            <button
              className="btn btn-primary text-xs sm:text-sm"
              onClick={() => loginAsRole('admin')}
            >
              Демо Владельца
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero */}
        <section className="panel relative overflow-hidden p-7 sm:p-11">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-accent px-3.5 py-1.5 text-xs font-bold text-accent-foreground">
              <ShieldCheck className="h-4 w-4" />
              Готовая CRM и учёт цеха для прачечной ковров
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Спокойный порядок в цеху, контроль Kaspi и наличных без потерь
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              От заявки и забора ковров до замеров в цеху, QR-бирок, упаковки,
              WhatsApp-уведомлений и расчёта зарплат. Строгое разграничение прав
              защищает клиентскую базу и выручку от ошибок и воровства.
            </p>
            {pendingTagCode && (
              <div className="rounded-xl border border-primary/40 bg-accent/80 px-4 py-3 text-xs font-bold text-accent-foreground">
                Отсканирована QR-бирка <span className="font-mono">{pendingTagCode}</span> — выберите роль ниже, чтобы сразу открыть этот ковёр.
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                className="btn btn-primary px-5 py-3 text-sm sm:text-base"
                onClick={() => loginAsRole('admin')}
              >
                Открыть демо как Владелец
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                className="btn btn-outline px-5 py-3 text-sm sm:text-base"
                onClick={() => openClientTracker(104)}
              >
                <QrCode className="h-4 w-4 text-primary" />
                QR-трекер клиента (№104)
              </button>
              <a
                href="https://github.com/stikech/wash-master-app"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline px-5 py-3 text-sm sm:text-base"
              >
                <Smartphone className="h-4 w-4 text-primary" />
                Скачать для Android
                <Download className="h-4 w-4 text-muted-foreground" />
              </a>
              <a
                href="#demo-roles"
                className="btn btn-outline px-4 py-3 text-sm sm:text-base"
              >
                Все 5 ролей
              </a>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Без удаления заказов водителем
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Фиксированный прайс доп. услуг
              </span>
              <span className="inline-flex items-center gap-1.5">
                <QrCode className="h-4 w-4 text-primary" />
                Печать QR-бирок и экспорт CSV
              </span>
            </div>
          </div>
        </section>

        {/* Commercial benefits */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Почему владельцы прачечных внедряют WASH МАСТЕР
            </h2>
            <p className="text-sm text-muted-foreground">
              Инструменты, которые окупаются с первой недели работы цеха.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((b) => (
              <div key={b.title} className="panel space-y-2.5 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <b.icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground">{b.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {b.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 1-Click Interactive Demo by Role */}
        <section id="demo-roles" className="space-y-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Интерактивное демо в 1 клик — проверьте каждую роль
            </h2>
            <p className="text-sm text-muted-foreground">
              Нажмите на любую роль, чтобы сразу зайти в предзаполненную рабочую систему без регистрации.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEMO_ROLES.map((item) => (
              <button
                key={item.role}
                onClick={() => loginAsRole(item.role)}
                className="panel group flex flex-col justify-between gap-4 p-5 text-left transition hover:border-primary/60 hover:shadow-md"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground group-hover:bg-primary group-hover:text-primary-foreground">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground">
                      {item.highlight}
                    </span>
                  </div>
                  <div className="text-base font-extrabold text-foreground">
                    {item.title}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.subtitle}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                  Открыть интерфейс роли
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border/80 py-6 text-center text-xs text-muted-foreground">
        WASH МАСТЕР · платформа управления прачечной ковров
      </footer>
    </div>
  )
}
