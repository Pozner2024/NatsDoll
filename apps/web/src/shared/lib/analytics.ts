type ShopEvent = 'gallery-request' | 'gallery-message-sent' | 'add-to-cart' | 'begin-checkout' | 'purchase'

declare global {
  interface Window {
    umami?: { track: (event: ShopEvent) => Promise<unknown> | void }
  }
}

// Never send customer or order details. Analytics must not interfere with checkout.
export function trackShopEvent(event: ShopEvent) {
  if (typeof window === 'undefined' || !window.umami) return
  try {
    void window.umami.track(event)?.catch(() => {})
  } catch {
    // A blocked tracking script must not affect shopping.
  }
}
