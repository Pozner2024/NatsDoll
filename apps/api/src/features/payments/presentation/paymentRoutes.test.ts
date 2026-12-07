import { describe, it, expect, vi } from 'vitest'
import { Hono } from 'hono'
import { makePaymentRouter } from './paymentRoutes'
import { signAccessToken } from '../../../shared/lib'

function makeApp(
  config = vi.fn().mockResolvedValue({ enabled: false, clientId: null, mode: 'SANDBOX', serverFlow: false, external: false }),
  create = vi.fn(),
  capture = vi.fn(),
  claim = vi.fn(),
  webhook = vi.fn().mockResolvedValue({ handled: true }),
  wooCreate = vi.fn().mockResolvedValue({ payUrl: 'https://pay.example.com/x' }),
  wooWebhook = vi.fn().mockResolvedValue({ handled: true }),
) {
  const app = new Hono()
  app.route('/payments', makePaymentRouter(config as never, create as never, capture as never, claim as never, webhook as never, wooCreate as never, wooWebhook as never))
  return { app, config, create, capture, claim, webhook, wooCreate, wooWebhook }
}

describe('payment routes — публичность и auth-гейт', () => {
  it('GET /payments/config — публичный (без auth), отдаёт конфиг', async () => {
    const config = vi.fn().mockResolvedValue({ enabled: true, clientId: 'cid', mode: 'SANDBOX', serverFlow: true, external: false })
    const { app } = makeApp(config)
    const res = await app.request('/payments/config')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ enabled: true, clientId: 'cid', mode: 'SANDBOX', serverFlow: true, external: false })
  })

  it('POST /woo/create-payment без auth → 401, use-case не вызван', async () => {
    const { app, wooCreate } = makeApp()
    const res = await app.request('/payments/woo/create-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'o1' }),
    })
    expect(res.status).toBe(401)
    expect(wooCreate).not.toHaveBeenCalled()
  })

  it('POST /woo/webhook — публичный, передаёт подпись и raw body', async () => {
    const { app, wooWebhook } = makeApp()
    const body = JSON.stringify({ id: 7, status: 'processing' })
    const res = await app.request('/payments/woo/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-wc-webhook-signature': 'sig==' },
      body,
    })
    expect(res.status).toBe(200)
    expect(wooWebhook).toHaveBeenCalledWith(body, 'sig==')
  })

  it('POST /paypal/create-order без auth → 401, use-case не вызван', async () => {
    const { app, create } = makeApp()
    const res = await app.request('/payments/paypal/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'o1' }),
    })
    expect(res.status).toBe(401)
    expect(create).not.toHaveBeenCalled()
  })

  it('POST /paypal/capture без auth → 401', async () => {
    const { app, capture } = makeApp()
    const res = await app.request('/payments/paypal/capture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'o1' }),
    })
    expect(res.status).toBe(401)
    expect(capture).not.toHaveBeenCalled()
  })

  it('POST /paypal/claim без auth → 401', async () => {
    const { app, claim } = makeApp()
    const res = await app.request('/payments/paypal/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'o1', paypalOrderId: 'pp1' }),
    })
    expect(res.status).toBe(401)
    expect(claim).not.toHaveBeenCalled()
  })

  it('POST /paypal/webhook — публичный (без auth), делегирует в handler', async () => {
    const { app, webhook } = makeApp()
    const res = await app.request('/payments/paypal/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'paypal-transmission-id': 'tid' },
      body: JSON.stringify({ event_type: 'PAYMENT.CAPTURE.COMPLETED' }),
    })
    expect(res.status).toBe(200)
    expect(webhook).toHaveBeenCalled()
  })

  it('POST /paypal/webhook — rate-limited (429 после превышения лимита)', async () => {
    const { app } = makeApp()
    const headers = { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.7' }
    const body = JSON.stringify({ event_type: 'PAYMENT.CAPTURE.COMPLETED' })
    let last = 0
    for (let i = 0; i < 61; i++) {
      last = (await app.request('/payments/paypal/webhook', { method: 'POST', headers, body })).status
    }
    expect(last).toBe(429)
  })

  it('POST /paypal/claim с невалидным paypalOrderId (path traversal) → 400, use-case не вызван', async () => {
    const { app, claim } = makeApp()
    const token = await signAccessToken({ sub: 'u1', role: 'CUSTOMER' })
    const res = await app.request('/payments/paypal/claim', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-real-ip': '203.0.113.8',
      },
      body: JSON.stringify({ orderId: 'o1', paypalOrderId: '../other/endpoint' }),
    })
    expect(res.status).toBe(400)
    expect(claim).not.toHaveBeenCalled()
  })
})
