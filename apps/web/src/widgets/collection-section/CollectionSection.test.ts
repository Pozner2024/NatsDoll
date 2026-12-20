import { expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { useContactModal } from '@/features/contact-modal'
import CollectionSection from './CollectionSection.vue'

it('opens a request for the current original after browsing gallery previews', async () => {
  const pinia = createPinia()
  const items = [1, 2].map(position => ({
    id: String(position),
    imageUrl: `https://storage.yandexcloud.net/natsdoll/mermaids/m${position}.webp`,
    position,
  }))
  const wrapper = mount(CollectionSection, {
    props: { collection: { id: 'collection-1', name: 'Mermaids', items } },
    global: { plugins: [pinia], stubs: { RouterLink: true, Teleport: true } },
  })
  try {
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    await wrapper.get('.collection-section__cell').trigger('click')
    await wrapper.get('[aria-label="Next"]').trigger('click')
    await wrapper.get('.collection-lightbox__request').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    const contact = useContactModal(pinia)
    expect(contact.isOpen).toBe(true)
    expect(contact.galleryRequest).toEqual({
      collection: 'Mermaids', position: 2, imageUrl: items[1].imageUrl,
    })
  } finally {
    wrapper.unmount()
  }
})
