import { describe, it, expect } from 'vitest'
import { metaDescription, productSeoTitle, DEFAULT_OG_IMAGE } from './seo'

describe('metaDescription', () => {
  it('strips html tags and collapses whitespace', () => {
    expect(metaDescription('<p>Hello <strong>world</strong></p>\n\nSecond  line')).toBe(
      'Hello world Second line',
    )
  })

  it('preserves custom descriptions and falls back when cleared', () => {
    const custom = 'Handmade gift. '.repeat(12).trim()
    expect(metaDescription('Original', custom)).toBe(custom)
    expect(metaDescription('<p>Original</p>', '  ')).toBe('Original')
    expect(metaDescription('<p>Original</p>', null)).toBe('Original')
  })

  it('returns short text as is', () => {
    expect(metaDescription('A handmade cat')).toBe('A handmade cat')
  })

  it('truncates long text at word boundary with ellipsis', () => {
    const long = 'word '.repeat(60).trim()
    const result = metaDescription(long)
    expect(result.length).toBeLessThanOrEqual(160)
    expect(result.endsWith('…')).toBe(true)
    expect(result).not.toContain('wor…')
  })

  it('returns empty string for empty input', () => {
    expect(metaDescription('')).toBe('')
  })
})

describe('productSeoTitle', () => {
  it('короткое имя отдаёт целиком с брендом', () => {
    expect(productSeoTitle('Four Leaf Clover Gift')).toBe('Four Leaf Clover Gift — NatsDoll')
  })

  it('keeps the complete product name when no override is set', () => {
    const name = 'Mermaid Magic in a Bottle! Make a Splash with our Mermaid Tail in a Bottle!'
    expect(productSeoTitle(name, null)).toBe(name + ' — NatsDoll')
    expect(productSeoTitle(name, '   ')).toBe(name + ' — NatsDoll')
  })

  it('uses the entire custom title without adding another brand suffix', () => {
    const title = 'Personalized Mermaid Tail in a Bottle – Birthday Gift — NatsDoll'
    expect(productSeoTitle('Mermaid', title)).toBe(title)
    expect(productSeoTitle('Mermaid', '  A tiny gift  ')).toBe('A tiny gift')
  })

  it('схлопывает лишние пробелы', () => {
    expect(productSeoTitle('  Tiny   Cat  ')).toBe('Tiny Cat — NatsDoll')
  })
})

describe('DEFAULT_OG_IMAGE', () => {
  it('is an absolute url', () => {
    expect(DEFAULT_OG_IMAGE).toMatch(/^https:\/\//)
  })
})
