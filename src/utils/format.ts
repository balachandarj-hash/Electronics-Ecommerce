import type { OrderStatus } from '../types/store'

export function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDateShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function getDiscountPercent(price: number, originalPrice?: number): number {
  if (!originalPrice || originalPrice <= price) return 0
  return Math.round(((originalPrice - price) / originalPrice) * 100)
}

export function getEstimatedDeliveryDate(speed: 'standard' | 'voltfast' | 'nextday'): string {
  const days = speed === 'nextday' ? 1 : speed === 'voltfast' ? 2 : 5
  const target = new Date()
  target.setDate(target.getDate() + days)
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(target)
}

export const ORDER_FLOW_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
]

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Refunded',
]

export function getNextOrderStatus(status: OrderStatus): OrderStatus | null {
  const idx = ORDER_FLOW_STEPS.indexOf(status)
  if (idx === -1 || idx >= ORDER_FLOW_STEPS.length - 1) return null
  return ORDER_FLOW_STEPS[idx + 1]
}

export function getStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Pending':
      return 'status-pill status-pending'
    case 'Confirmed':
      return 'status-pill status-confirmed'
    case 'Packed':
      return 'status-pill status-packed'
    case 'Shipped':
      return 'status-pill status-shipped'
    case 'Out for Delivery':
      return 'status-pill status-transit'
    case 'Delivered':
      return 'status-pill status-delivered'
    case 'Cancelled':
      return 'status-pill status-cancelled'
    case 'Refunded':
      return 'status-pill status-refunded'
    default:
      return 'status-pill'
  }
}

export function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T
  }
  if (obj !== null && typeof obj === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v)
      }
    }
    return out as T
  }
  return obj
}
