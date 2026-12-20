import { describe, expect, it } from 'vitest'
import { galleryCaption, previewSources } from './galleryCaptions'

describe('gallery image variants', () => {
  it('uses the original file identity even after reordering', () => {
    const url = 'https://storage.yandexcloud.net/natsdoll/mermaids/m1.webp?v=2'
    expect(galleryCaption(url, 'Mermaids', 3)).toContain('daffodil')
    expect(previewSources(url)).toContain('400-m1.webp 400w')
  })

  it('leaves new photos and other sources alone', () => {
    const url = 'https://example.com/mermaids/m1.webp'
    expect(previewSources(url)).toBeUndefined()
    expect(galleryCaption(url, 'Mermaids', 7)).toBe('Mermaids — photo 7')
  })
})
