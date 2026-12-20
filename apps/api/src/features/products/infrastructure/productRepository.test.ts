import { describe, it, expect, vi } from 'vitest'
import { makeProductRepository } from './productRepository'

function makePrismaMock() {
  return {
    product: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn(), findFirst: vi.fn() },
    category: { findMany: vi.fn() },
  } as unknown as Parameters<typeof makeProductRepository>[0]
}

describe('productRepository.listCategories', () => {
  it('returns categories ordered by position', async () => {
    const prisma = makePrismaMock()
    const fake = [
      { id: '1', slug: 'animals', name: 'Animals', description: 'Handmade animal figurines.' },
      { id: '2', slug: 'sweet', name: 'Sweet', description: '' },
    ]
    vi.mocked(prisma.category.findMany).mockResolvedValue(fake as never)

    const repo = makeProductRepository(prisma)
    const result = await repo.listCategories()

    expect(prisma.category.findMany).toHaveBeenCalledWith({
      orderBy: { position: 'asc' },
      select: { id: true, slug: true, name: true, description: true },
    })
    expect(result).toEqual(fake)
  })

  it('exposes only matching gift guides, allowing overlapping themes', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.category.findMany).mockResolvedValue([])
    vi.mocked(prisma.product.findMany).mockResolvedValueOnce([{ name: 'Teacher gift in a Bottle' }] as never)
    const repo = makeProductRepository(prisma)
    expect((await repo.listCategories()).map((c) => c.slug)).toEqual([
      'mini-bottle-gifts', 'teacher-appreciation-gifts',
    ])
    await repo.findMany({ category: 'teacher-appreciation-gifts', sort: 'newest', page: 1, limit: 12 })
    expect(prisma.product.count).toHaveBeenCalledWith({ where: {
      deletedAt: null, isPublished: true, stock: { gt: 0 },
      OR: [{ name: { contains: 'teacher', mode: 'insensitive' } }],
    } })
  })

  it('returns empty array when no categories exist', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.category.findMany).mockResolvedValue([])

    const repo = makeProductRepository(prisma)
    const result = await repo.listCategories()

    expect(result).toEqual([])
  })
})

describe('productRepository.findMany', () => {
  it('filters by isPublished and deletedAt and applies pagination', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([
      { id: 'p1', slug: 'p-1', name: 'P1', price: { toNumber: () => 10 } as never, images: ['img1'], stock: 1, messageOptions: [] } as never,
    ])
    vi.mocked(prisma.product.count).mockResolvedValue(1)

    const repo = makeProductRepository(prisma)
    const result = await repo.findMany({ sort: 'newest', page: 1, limit: 12 })

    const calledWith = vi.mocked(prisma.product.findMany).mock.calls[0]![0]!
    expect(calledWith.where).toMatchObject({ isPublished: true, deletedAt: null })
    expect(calledWith.skip).toBe(0)
    expect(calledWith.take).toBe(12)
    expect(calledWith.orderBy).toEqual({ createdAt: 'desc' })
    expect(result.total).toBe(1)
    expect(result.items).toEqual([
      { id: 'p1', slug: 'p-1', name: 'P1', price: 10, image: 'img1', stock: 1, hasMessage: false },
    ])
  })

  it('filters by category slug when provided', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([])
    vi.mocked(prisma.product.count).mockResolvedValue(0)

    const repo = makeProductRepository(prisma)
    await repo.findMany({ category: 'animals', sort: 'newest', page: 1, limit: 12 })

    const calledWith = vi.mocked(prisma.product.findMany).mock.calls[0]![0]!
    expect(calledWith.where).toMatchObject({
      isPublished: true,
      deletedAt: null,
      category: { slug: 'animals' },
    })
  })

  it('returns empty result when onSale requested but no active sale', async () => {
    const prisma = makePrismaMock()
    const repo = makeProductRepository(prisma)
    const result = await repo.findMany({ onSale: true, sort: 'newest', page: 1, limit: 12 }, null)

    expect(result).toEqual({ items: [], total: 0 })
    expect(prisma.product.findMany).not.toHaveBeenCalled()
  })

  it('filters by sale categoryIds when onSale requested with CATEGORIES scope', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([])
    vi.mocked(prisma.product.count).mockResolvedValue(0)

    const repo = makeProductRepository(prisma)
    await repo.findMany(
      { onSale: true, sort: 'newest', page: 1, limit: 12 },
      { scope: 'CATEGORIES', categoryIds: ['cat1'], productIds: [] },
    )

    const calledWith = vi.mocked(prisma.product.findMany).mock.calls[0]![0]!
    expect(calledWith.where).toMatchObject({ categoryId: { in: ['cat1'] } })
  })

  it('does not add extra filter when onSale requested with ALL scope', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([])
    vi.mocked(prisma.product.count).mockResolvedValue(0)

    const repo = makeProductRepository(prisma)
    await repo.findMany(
      { onSale: true, sort: 'newest', page: 1, limit: 12 },
      { scope: 'ALL', categoryIds: [], productIds: [] },
    )

    const calledWith = vi.mocked(prisma.product.findMany).mock.calls[0]![0]!
    expect(calledWith.where).toMatchObject({ isPublished: true, deletedAt: null })
  })

  it('orders by price asc when sort=price-asc', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([])
    vi.mocked(prisma.product.count).mockResolvedValue(0)

    const repo = makeProductRepository(prisma)
    await repo.findMany({ sort: 'price-asc', page: 1, limit: 12 })

    const calledWith = vi.mocked(prisma.product.findMany).mock.calls[0]![0]!
    expect(calledWith.orderBy).toEqual({ price: 'asc' })
  })

  it('orders by price desc when sort=price-desc', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([])
    vi.mocked(prisma.product.count).mockResolvedValue(0)

    const repo = makeProductRepository(prisma)
    await repo.findMany({ sort: 'price-desc', page: 1, limit: 12 })

    const calledWith = vi.mocked(prisma.product.findMany).mock.calls[0]![0]!
    expect(calledWith.orderBy).toEqual({ price: 'desc' })
  })

  it('computes skip from page and limit', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([])
    vi.mocked(prisma.product.count).mockResolvedValue(0)

    const repo = makeProductRepository(prisma)
    await repo.findMany({ sort: 'newest', page: 3, limit: 12 })

    const calledWith = vi.mocked(prisma.product.findMany).mock.calls[0]![0]!
    expect(calledWith.skip).toBe(24)
    expect(calledWith.take).toBe(12)
  })

  it('returns null image when images array is empty', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([
      { id: 'p1', slug: 'p-1', name: 'P1', price: { toNumber: () => 10 } as never, images: [], stock: 1, messageOptions: [] } as never,
    ])
    vi.mocked(prisma.product.count).mockResolvedValue(1)

    const repo = makeProductRepository(prisma)
    const result = await repo.findMany({ sort: 'newest', page: 1, limit: 12 })

    expect(result.items[0]!.image).toBeNull()
  })

  it('sets hasMessage=true when the product has messageOptions', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([
      { id: 'p1', slug: 'p-1', name: 'P1', price: { toNumber: () => 10 } as never, images: ['img1'], stock: 1, messageOptions: ['Happy birthday!'] } as never,
    ])
    vi.mocked(prisma.product.count).mockResolvedValue(1)

    const repo = makeProductRepository(prisma)
    const result = await repo.findMany({ sort: 'newest', page: 1, limit: 12 })

    expect(result.items[0]!.hasMessage).toBe(true)
  })
})

describe('productRepository.findBySlug', () => {
  it('returns product detail with empty messageOptions by default', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findFirst).mockResolvedValue({
      id: 'p1',
      slug: 'cat-figurine',
      name: 'Cat Figurine',
      description: 'A handmade cat',
      seoTitle: 'Tiny Cat',
      seoDescription: 'Handmade from clay.',
      price: { toNumber: () => 25 } as never,
      images: ['img1.jpg'],
      stock: 3,
      messageOptions: [],
      category: { name: 'Animals', slug: 'animals' },
    } as never)

    const repo = makeProductRepository(prisma)
    const result = await repo.findBySlug('cat-figurine')

    const calledWith = vi.mocked(prisma.product.findFirst).mock.calls[0]![0]!
    expect(calledWith.select).toMatchObject({
      seoTitle: true,
      seoDescription: true,
      messageOptions: true,
      category: { select: { name: true, slug: true } },
    })
    expect(result).toEqual({
      id: 'p1',
      slug: 'cat-figurine',
      name: 'Cat Figurine',
      description: 'A handmade cat',
      seoTitle: 'Tiny Cat',
      seoDescription: 'Handmade from clay.',
      price: 25,
      images: ['img1.jpg'],
      stock: 3,
      category: 'Animals',
      categorySlug: 'animals',
      messageOptions: [],
    })
  })

  it('returns product detail with messageOptions when product has them', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findFirst).mockResolvedValue({
      id: 'p2',
      slug: 'birthday-cake',
      name: 'Birthday Cake',
      description: 'Sweet handmade cake',
      price: { toNumber: () => 40 } as never,
      images: ['cake.jpg'],
      stock: 5,
      messageOptions: ['Happy birthday!', 'With love'],
      category: { name: 'Sweet', slug: 'sweet' },
    } as never)

    const repo = makeProductRepository(prisma)
    const result = await repo.findBySlug('birthday-cake')

    expect(result).toEqual({
      id: 'p2',
      slug: 'birthday-cake',
      name: 'Birthday Cake',
      description: 'Sweet handmade cake',
      price: 40,
      images: ['cake.jpg'],
      stock: 5,
      category: 'Sweet',
      categorySlug: 'sweet',
      messageOptions: ['Happy birthday!', 'With love'],
    })
  })

  it('returns null when product not found', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findFirst).mockResolvedValue(null)

    const repo = makeProductRepository(prisma)
    const result = await repo.findBySlug('missing')

    expect(result).toBeNull()
  })

  it('returns null when product has no category', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findFirst).mockResolvedValue({
      id: 'p3',
      slug: 'orphan',
      name: 'Orphan',
      description: 'No category',
      price: { toNumber: () => 10 } as never,
      images: [],
      stock: 1,
      messageOptions: [],
      category: null,
    } as never)

    const repo = makeProductRepository(prisma)
    const result = await repo.findBySlug('orphan')

    expect(result).toBeNull()
  })
})

describe('productRepository.findAllForSitemap', () => {
  it('returns slug and updatedAt for published non-deleted products', async () => {
    const prisma = makePrismaMock()
    const updatedAt = new Date('2026-06-01T10:00:00Z')
    vi.mocked(prisma.product.findMany).mockResolvedValue([
      { slug: 'aurora-doll', updatedAt } as never,
    ])

    const repo = makeProductRepository(prisma)
    const result = await repo.findAllForSitemap()

    expect(prisma.product.findMany).toHaveBeenCalledWith({
      where: { isPublished: true, deletedAt: null },
      select: { slug: true, updatedAt: true, images: true },
      orderBy: { updatedAt: 'desc' },
    })
    expect(result).toEqual([{ slug: 'aurora-doll', updatedAt }])
  })
})

describe('productRepository.findAllForPinterest', () => {
  it('returns published products with first image and category slug, oldest first', async () => {
    const prisma = makePrismaMock()
    const createdAt = new Date('2026-06-01T10:00:00Z')
    vi.mocked(prisma.product.findMany).mockResolvedValue([
      {
        id: 'p1',
        slug: 'aurora-doll',
        name: 'Aurora Doll',
        description: 'Handmade doll',
        images: ['https://example.com/1.webp', 'https://example.com/2.webp'],
        createdAt,
        category: { slug: 'art-dolls' },
      } as never,
      {
        id: 'p2',
        slug: 'no-photo',
        name: 'No Photo',
        description: '',
        images: [],
        createdAt,
        category: { slug: 'art-dolls' },
      } as never,
    ])

    const repo = makeProductRepository(prisma)
    const result = await repo.findAllForPinterest()

    expect(prisma.product.findMany).toHaveBeenCalledWith({
      where: { isPublished: true, deletedAt: null },
      select: { id: true, slug: true, name: true, description: true, images: true, createdAt: true, category: { select: { slug: true } } },
      orderBy: { createdAt: 'asc' },
    })
    expect(result).toEqual([
      {
        id: 'p1',
        slug: 'aurora-doll',
        name: 'Aurora Doll',
        description: 'Handmade doll',
        image: 'https://example.com/1.webp',
        images: ['https://example.com/1.webp', 'https://example.com/2.webp'],
        categorySlug: 'art-dolls',
        createdAt,
      },
      {
        id: 'p2',
        slug: 'no-photo',
        name: 'No Photo',
        description: '',
        image: null,
        images: [],
        categorySlug: 'art-dolls',
        createdAt,
      },
    ])
  })
})

describe('productRepository.findAllForMerchant', () => {
  it('returns published products with price as number and category name', async () => {
    const prisma = makePrismaMock()
    vi.mocked(prisma.product.findMany).mockResolvedValue([
      {
        id: 'p1',
        slug: 'aurora-doll',
        name: 'Aurora Doll',
        description: 'Handmade doll',
        price: { toNumber: () => 12.8 },
        images: ['https://example.com/1.webp', 'https://example.com/2.webp'],
        stock: 3,
        categoryId: 'c1',
        category: { name: 'Art Dolls', slug: 'art-dolls' },
      } as never,
    ])

    const repo = makeProductRepository(prisma)
    const result = await repo.findAllForMerchant()

    expect(prisma.product.findMany).toHaveBeenCalledWith({
      where: { isPublished: true, deletedAt: null },
      select: { id: true, slug: true, name: true, description: true, price: true, images: true, stock: true, categoryId: true, category: { select: { name: true, slug: true } } },
      orderBy: { createdAt: 'asc' },
    })
    expect(result).toEqual([
      {
        id: 'p1',
        slug: 'aurora-doll',
        name: 'Aurora Doll',
        description: 'Handmade doll',
        price: 12.8,
        images: ['https://example.com/1.webp', 'https://example.com/2.webp'],
        stock: 3,
        categoryId: 'c1',
        category: 'Art Dolls',
        categorySlug: 'art-dolls',
      },
    ])
  })
})
