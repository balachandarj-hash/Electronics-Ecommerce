export type CategoryId =
  | 'laptops'
  | 'smartphones'
  | 'audio'
  | 'monitors'
  | 'components'
  | 'wearables'
  | 'smart-home'
  | 'tablets-cameras'

export interface CategoryMeta {
  id: CategoryId
  name: string
  shortName: string
  tagline: string
  image: string
}

export interface ProductVariant {
  id: string
  label: string
  skuSuffix: string
  priceDelta: number
  colorHex?: string
  stock: number
}

export interface Review {
  id: string
  productId: string
  userId: string
  userName: string
  rating: number
  title: string
  body: string
  verifiedPurchase: boolean
  helpfulCount: number
  createdAt: string
}

export interface ProductQuestion {
  id: string
  productId: string
  userName: string
  question: string
  answer?: string
  answeredBy?: string
  createdAt: string
}

export interface Product {
  id: string
  sku: string
  name: string
  brand: string
  category: CategoryId
  price: number
  originalPrice?: number
  rating: number
  reviewCount: number
  stock: number
  image: string
  gallery: string[]
  badge?: 'Best Seller' | 'VoltEdge Choice' | 'Lightning Deal' | 'New Arrival' | 'Top Rated'
  voltFast: boolean
  warranty: string
  shortDescription: string
  highlights: string[]
  specs: Record<string, string>
  variants: ProductVariant[]
  isDeal?: boolean
  dealEndsAt?: string
  dealClaimedPercent?: number
  featured?: boolean
  createdAt: string
}

export interface CartItem {
  productId: string
  variantId?: string
  variantLabel?: string
  quantity: number
  protectionPlan?: boolean
}

export interface Address {
  id: string
  label: string
  fullName: string
  phone: string
  street: string
  apt?: string
  city: string
  state: string
  zipCode: string
  country: string
  isDefault?: boolean
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Refunded'

export interface OrderTimelineEvent {
  status: OrderStatus
  timestamp: string
  note: string
  actor?: string
}

export interface OrderItem {
  productId: string
  sku: string
  name: string
  image: string
  variantLabel?: string
  unitPrice: number
  quantity: number
  protectionPlan?: boolean
  protectionPrice?: number
}

export type DeliverySpeed = 'standard' | 'voltfast' | 'nextday'
export type PaymentMethod = 'card' | 'wallet' | 'cod'

export interface Order {
  id: string
  userId: string
  customerName: string
  customerEmail: string
  items: OrderItem[]
  subtotal: number
  protectionTotal: number
  discountTotal: number
  couponCode?: string
  shippingCost: number
  taxTotal: number
  total: number
  status: OrderStatus
  deliverySpeed: DeliverySpeed
  paymentMethod: PaymentMethod
  paymentLast4?: string
  shippingAddress: Address
  carrier?: string
  trackingNumber?: string
  estimatedDelivery: string
  adminNotes?: string
  returnRequested?: boolean
  returnReason?: string
  timeline: OrderTimelineEvent[]
  createdAt: string
  updatedAt: string
}

export interface Coupon {
  id: string
  code: string
  description: string
  discountType: 'percent' | 'fixed' | 'shipping'
  value: number
  minOrderAmount: number
  active: boolean
  usageCount: number
  maxUses?: number
  expiresAt?: string
}

export type UserRole = 'customer' | 'admin'

export interface UserProfile {
  uid: string
  email: string
  displayName: string
  role: UserRole
  phone?: string
  addresses: Address[]
  wishlist: string[]
  createdAt: string
  isDemo?: boolean
  passwordHash?: string
}

export interface FirebaseWebConfig {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
}

export interface ToastMessage {
  id: string
  type: 'success' | 'info' | 'warning' | 'error'
  title: string
  description?: string
}
