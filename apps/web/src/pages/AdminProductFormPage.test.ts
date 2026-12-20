import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { authFetch } from '@/shared'
import AdminProductFormPage from './AdminProductFormPage.vue'

vi.mock('@/shared', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/shared')>(),
  authFetch: vi.fn(),
}))

vi.mock('vue-router', () => ({
  RouterLink: { template: '<a><slot /></a>' },
  useRoute: () => ({ params: { id: 'p1' } }),
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/widgets/admin-panel', () => ({
  useAdminCategories: () => ({ categories: [{ id: 'c1', name: 'Dolls' }], load: vi.fn() }),
  AdminImageUploader: { template: '<div />' },
}))

describe('AdminProductFormPage', () => {
  it('previews and saves SEO overrides independently of the original listing', async () => {
    const product = {
      name: 'Tiny Bear', description: '<p>Handmade bear</p>', slug: 'tiny-bear',
      price: 18, stock: 2, categoryId: 'c1', images: [], messageOptions: [], isPublished: true,
      seoTitle: 'Original title', seoDescription: null,
    }
    vi.mocked(authFetch)
      .mockResolvedValueOnce(Response.json(product))
      .mockResolvedValueOnce(Response.json({ ok: true }))
    const wrapper = mount(AdminProductFormPage, { global: { stubs: { RichTextEditor: true } } })
    await flushPromises()
    const preview = wrapper.get('.product-form-page__preview')
    expect(preview.text()).toContain('Original title')
    expect(preview.text()).toContain('Handmade bear')
    await wrapper.get('fieldset input').setValue('')
    await wrapper.get('fieldset textarea').setValue('A small gift')
    expect(preview.text()).toContain('Tiny Bear — NatsDoll')
    expect(preview.text()).toContain('A small gift')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(authFetch).toHaveBeenLastCalledWith('/admin/products/p1', {
      method: 'PUT', json: { ...product, seoTitle: '', seoDescription: 'A small gift' },
    })
  })
})
