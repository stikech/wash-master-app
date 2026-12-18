export type Role = 'super_admin' | 'admin' | 'driver' | 'washer' | 'packer'

export type OrderStatus =
  | 'new'
  | 'at_washer'
  | 'at_packer'
  | 'ready'
  | 'delivered'
  | 'closed'
  | 'cancelled'

export type PaymentMethod = 'Наличные' | 'Kaspi перевод' | 'Карта' | 'Оплачено заранее'

export interface Enterprise {
  id: string
  name: string
  city: string
  ownerName: string
  ownerEmail: string
  createdAt: string
  active: boolean
  salaryRates: {
    washerPerSqm: number
    driverPerTrip: number
    packerPerCarpet: number
  }
}

export interface StaffMember {
  id: string
  enterpriseId: string
  name: string
  email: string
  role: Role
  active: boolean
}

export interface Tariff {
  id: string
  enterpriseId: string
  name: string
  pricePerSqm: number
  active: boolean
}

export interface CatalogItem {
  id: string
  enterpriseId: string
  kind: 'service' | 'extra_object'
  name: string
  price: number
  active: boolean
}

export interface Client {
  id: string
  enterpriseId: string
  name: string
  phone: string
  address: string
  lastOrderDate: string
  ordersCount: number
  totalSpent: number
  notes?: string
}

export interface CarpetService {
  id: string
  catalogItemId: string
  name: string
  price: number
  addedByRole: Role
  addedByName: string
}

export interface Carpet {
  id: string
  label: string
  isExtra: boolean
  extraCatalogId?: string
  widthM?: number
  lengthM?: number
  areaSqm?: number
  washerId?: string
  washerName?: string
  status: 'pending' | 'in_progress' | 'washed'
  basePrice: number
  finalPrice: number
  priceAdjustedManually?: boolean
  priceAdjustmentReason?: string
  services: CarpetService[]
  defectPhotos: { id: string; url: string; note: string; stage: 'pickup' | 'wash'; createdAt: string }[]
  packerVerifiedAt?: string
  driverLoadedAt?: string
}

export interface AuditEntry {
  id: string
  at: string
  actorName: string
  actorRole: Role
  action: string
  details?: string
}

export interface Order {
  id: string
  enterpriseId: string
  orderNo: number
  clientName: string
  clientPhone: string
  address: string
  scheduledDate: string
  selfPickup: boolean
  tariffId: string
  status: OrderStatus
  comment?: string
  driverId?: string
  packerId?: string
  paymentMethod?: PaymentMethod
  cashHandedOver?: boolean
  cancelReason?: string
  rescheduleReason?: string
  createdAt: string
  acceptedAt?: string
  atWasherAt?: string
  packedAt?: string
  readyAt?: string
  deliveredAt?: string
  closedAt?: string
  carpets: Carpet[]
  audit: AuditEntry[]
}

export type AppPage =
  | 'landing'
  | 'auth'
  | 'track'
  | 'enterprises'
  | 'dashboard'
  | 'new-order'
  | 'self-pickup'
  | 'orders'
  | 'clients'
  | 'tariffs'
  | 'driver'
  | 'washer'
  | 'packer'
