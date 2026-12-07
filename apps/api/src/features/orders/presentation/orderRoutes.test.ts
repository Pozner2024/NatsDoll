import { describe, it, expect, vi } from 'vitest'
import { Hono } from 'hono'
import { makeOrderRouter } from './orderRoutes'
import { COOKIE_NAME } from '../../../shared/lib'
import type { CreateOrder, GetMyOrders, GetOrder, CancelOwnOrder } from '../types'

const mockAddress = {
  fullName: 'Natasha', line1: '123 St', city: 'NY', country: 'US', postalCode: '10001',
}

const mockOrderDetail = {
  id: 'order-1', userId: 'u1', status: 'PENDING', totalAmount: 10,
  shippingAddress: mockAddress, createdAt: '2026-05-21T00:00:00.000Z', paymentClaimed: false, isGuestAccount: false, items: [],
}

function makeApp(
  createOrder: CreateOrder,
  getMyOrders: GetMyOrders,
  getOrder: GetOrder,
  cancelOwnOrder: CancelOwnOrder = vi.fn(),
) {
  const app = new Hono()
  app.use('*', async (c, next) => {
    c.set('auth', { userId: 'u1', role: 'CUSTOMER' })
    await next()
  })
  app.route('/', makeOrderRouter(createOrder, getMyOrders, getOrder, vi.fn() as never, cancelOwnOrder))
  return app
}

describe('POST /orders', () => {
  it('returns 200 with order detail on valid input', async () => {
    const createOrder = vi.fn().mockResolvedValue(mockOrderDetail)
    const app = makeApp(createOrder, vi.fn(), vi.fn())
    const res = await app.request('/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shippingAddress: mockAddress }),
    })
    expect(res.status).toBe(201)
    const body = await res.json() as typeof mockOrderDetail
    expect(body.id).toBe('order-1')
    expect(createOrder).toHaveBeenCalledWith('u1', mockAddress)
  })

  it('returns 400 when shippingAddress is missing fullName', async () => {
    const app = makeApp(vi.fn(), vi.fn(), vi.fn())
    const res = await app.request('/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shippingAddress: { line1: '123', city: 'NY', country: 'US', postalCode: '10001' } }),
    })
    expect(res.status).toBe(400)
  })
})

describe('GET /orders', () => {
  it('returns list of order summaries', async () => {
    const summary = [{ id: 'o1', status: 'PENDING', totalAmount: 10, itemCount: 1,
      createdAt: '2026-05-21T00:00:00.000Z', firstItemImage: null }]
    const getMyOrders = vi.fn().mockResolvedValue(summary)
    const app = makeApp(vi.fn(), getMyOrders, vi.fn())
    const res = await app.request('/orders')
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual(summary)
    expect(getMyOrders).toHaveBeenCalledWith('u1')
  })
})

describe('GET /orders/:id', () => {
  it('returns order detail', async () => {
    const getOrder = vi.fn().mockResolvedValue(mockOrderDetail)
    const app = makeApp(vi.fn(), vi.fn(), getOrder)
    const res = await app.request('/orders/order-1')
    expect(res.status).toBe(200)
    const body = await res.json() as typeof mockOrderDetail
    expect(body.id).toBe('order-1')
    expect(getOrder).toHaveBeenCalledWith('u1', 'order-1')
  })
})

describe('POST /orders/:id/cancel', () => {
  it('вызывает cancelOwnOrder с userId и orderId', async () => {
    const cancelOwnOrder = vi.fn().mockResolvedValue(undefined)
    const app = makeApp(vi.fn(), vi.fn(), vi.fn(), cancelOwnOrder)
    const res = await app.request('/orders/order-1/cancel', { method: 'POST' })
    expect(res.status).toBe(200)
    expect(cancelOwnOrder).toHaveBeenCalledWith('u1', 'order-1')
  })
})

describe('POST /orders/guest', () => {
  it('публичный, создаёт заказ и ставит refresh-cookie', async () => {
    const guest = vi.fn().mockResolvedValue({
      order: { id: 'o1', orderNumber: 7 },
      tokens: { accessToken: 'AT', refreshToken: 'RT', user: {} },
    })
    const app = new Hono()
    app.route('/', makeOrderRouter(vi.fn() as never, vi.fn() as never, vi.fn() as never, guest as never, vi.fn() as never))
    const res = await app.request('/orders/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'a@b.com',
        shippingAddress: { fullName: 'A', line1: '1', city: 'NY', country: 'US', postalCode: '10001' },
        items: [{ productId: 'p1', quantity: 1 }],
      }),
    })
    expect(res.status).toBe(201)
    expect(res.headers.get('set-cookie')).toContain(COOKIE_NAME)
    expect(guest).toHaveBeenCalled()
  })

  it('отклоняет quantity > 99 с 400', async () => {
    const guest = vi.fn()
    const app = new Hono()
    app.route('/', makeOrderRouter(vi.fn() as never, vi.fn() as never, vi.fn() as never, guest as never, vi.fn() as never))
    const res = await app.request('/orders/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.21' },
      body: JSON.stringify({
        email: 'a@b.com',
        shippingAddress: { fullName: 'A', line1: '1', city: 'NY', country: 'US', postalCode: '10001' },
        items: [{ productId: 'p1', quantity: 100 }],
      }),
    })
    expect(res.status).toBe(400)
    expect(guest).not.toHaveBeenCalled()
  })

  it('отклоняет массив items длиной > 50 с 400', async () => {
    const guest = vi.fn()
    const app = new Hono()
    app.route('/', makeOrderRouter(vi.fn() as never, vi.fn() as never, vi.fn() as never, guest as never, vi.fn() as never))
    const items = Array.from({ length: 51 }, (_, i) => ({ productId: `p${i}`, quantity: 1 }))
    const res = await app.request('/orders/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.22' },
      body: JSON.stringify({
        email: 'a@b.com',
        shippingAddress: { fullName: 'A', line1: '1', city: 'NY', country: 'US', postalCode: '10001' },
        items,
      }),
    })
    expect(res.status).toBe(400)
    expect(guest).not.toHaveBeenCalled()
  })
})
