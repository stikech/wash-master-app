import { AppShell } from './components/AppShell'
import { QrScannerModal } from './components/QrScannerModal'
import { ToastContainer } from './components/ToastContainer'
import { AuthPage } from './pages/AuthPage'
import { ClientTrackerPage } from './pages/ClientTrackerPage'
import { ClientsPage } from './pages/ClientsPage'
import { DashboardPage } from './pages/DashboardPage'
import { DriverPage } from './pages/DriverPage'
import { EnterprisesPage } from './pages/EnterprisesPage'
import { LandingPage } from './pages/LandingPage'
import { OrderFormPage } from './pages/OrderFormPage'
import { OrdersPage } from './pages/OrdersPage'
import { PackerPage } from './pages/PackerPage'
import { TariffsPage } from './pages/TariffsPage'
import { WasherPage } from './pages/WasherPage'
import { AppProvider, useApp } from './store/AppContext'

function RouterView() {
  const { page } = useApp()

  if (page === 'landing') return <LandingPage />
  if (page === 'auth') return <AuthPage />
  if (page === 'track') return <ClientTrackerPage />

  return (
    <AppShell>
      {page === 'enterprises' && <EnterprisesPage />}
      {page === 'dashboard' && <DashboardPage />}
      {page === 'new-order' && <OrderFormPage selfPickup={false} />}
      {page === 'self-pickup' && <OrderFormPage selfPickup={true} />}
      {page === 'orders' && <OrdersPage />}
      {page === 'clients' && <ClientsPage />}
      {page === 'tariffs' && <TariffsPage />}
      {page === 'driver' && <DriverPage />}
      {page === 'washer' && <WasherPage />}
      {page === 'packer' && <PackerPage />}
    </AppShell>
  )
}

export default function App() {
  return (
    <AppProvider>
      <RouterView />
      <QrScannerModal />
      <ToastContainer />
    </AppProvider>
  )
}
