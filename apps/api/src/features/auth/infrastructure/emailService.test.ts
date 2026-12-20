import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeEmailService } from './emailService'

const send = vi.hoisted(() => vi.fn().mockResolvedValue({ data: { id: 'test' }, error: null }))
vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))

describe('contact notification', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    send.mockClear()
  })

  it('links the gallery original, keeps the plain text URL and replies to the buyer', async () => {
    vi.stubEnv('RESEND_API_KEY', 'test')
    const photo = 'https://storage.yandexcloud.net/natsdoll/dolls/d3.webp'
    const message = `Custom order request — Art Dolls, photo 3\n${photo}\n\nBlue & green <please>`
    await makeEmailService().sendContactNotification('artist@example.org', 'Alice', 'alice@example.org', message)
    const mail = send.mock.calls[0][0]
    expect(mail.replyTo).toBe('alice@example.org')
    expect(mail.html).toContain(`<a href="${photo}">View selected photo</a>`)
    expect(mail.html).toContain('Blue &amp; green &lt;please&gt;')
    expect(mail.text).toContain(message)
  })

  it('does not turn a customer-provided external URL or markup into a gallery link', async () => {
    vi.stubEnv('RESEND_API_KEY', 'test')
    const message = 'https://storage.yandexcloud.net/other/dolls/d3.webp\n<a href="https://example.org">test</a>'
    await makeEmailService().sendContactNotification('artist@example.org', 'Alice', 'alice@example.org', message)
    expect(send.mock.calls[0][0].html).not.toContain('<a ')
  })
})
