import { getStorageItem, setStorageItem } from './storage'

const GUEST_ORDERS_KEY = 'modern-home-guest-orders'

export interface GuestOrderAccess {
  orderId: string
  accessToken: string
  reference: string
}

export function rememberGuestOrder(entry: GuestOrderAccess): void {
  const current = listGuestOrders().filter((item) => item.orderId !== entry.orderId)
  setStorageItem(GUEST_ORDERS_KEY, [entry, ...current].slice(0, 20))
}

export function listGuestOrders(): GuestOrderAccess[] {
  const raw = getStorageItem<unknown[]>(GUEST_ORDERS_KEY, [])
  return raw.filter(
    (item): item is GuestOrderAccess =>
      !!item &&
      typeof item === 'object' &&
      typeof (item as GuestOrderAccess).orderId === 'string' &&
      typeof (item as GuestOrderAccess).accessToken === 'string' &&
      typeof (item as GuestOrderAccess).reference === 'string',
  )
}

export function getGuestOrderAccess(orderId: string): GuestOrderAccess | null {
  return listGuestOrders().find((item) => item.orderId === orderId) ?? null
}

export function forgetGuestOrder(orderId: string): void {
  const next = listGuestOrders().filter((item) => item.orderId !== orderId)
  setStorageItem(GUEST_ORDERS_KEY, next)
}

/** Keep only ids that still exist; drop deleted/invalid cached guest orders. */
export function keepGuestOrders(orderIds: Iterable<string>): void {
  const keep = new Set(orderIds)
  setStorageItem(
    GUEST_ORDERS_KEY,
    listGuestOrders().filter((item) => keep.has(item.orderId)),
  )
}
