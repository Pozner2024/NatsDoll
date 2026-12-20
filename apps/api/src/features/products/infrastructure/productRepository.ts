import type { PrismaClient, Prisma } from '@prisma/client'
import type { ProductListParams, ProductListItem, CategoryListItem, ProductRepository, ProductSortOrder, ProductDetail, SitemapProductItem, PinterestProductItem, MerchantProductItem, ActiveSaleFilter } from '../types'
import { giftGuides, guideForSlug } from '../giftGuides'

function saleWhere(activeSale: ActiveSaleFilter): Prisma.ProductWhereInput | null {
  if (activeSale.scope === 'ALL') return null
  if (activeSale.scope === 'CATEGORIES') return { categoryId: { in: activeSale.categoryIds } }
  return { id: { in: activeSale.productIds } }
}

const PRODUCT_SELECT = {
  id: true,
  slug: true,
  name: true,
  price: true,
  images: true,
  stock: true,
  categoryId: true,
  messageOptions: true,
} as const

function orderByForSort(sort: ProductSortOrder): Prisma.ProductOrderByWithRelationInput {
  if (sort === 'price-asc') return { price: 'asc' }
  if (sort === 'price-desc') return { price: 'desc' }
  return { createdAt: 'desc' }
}

export function makeProductRepository(prisma: PrismaClient): ProductRepository {
  return {
    async findMany(params: ProductListParams, activeSale: ActiveSaleFilter | null = null) {
      if (params.onSale && !activeSale) return { items: [], total: 0 }

      const guide = params.category && guideForSlug(params.category)
      const where: Prisma.ProductWhereInput = {
        isPublished: true,
        deletedAt: null,
        stock: { gt: 0 },
        ...(guide
          ? { OR: guide.terms.map((term) => ({ name: { contains: term, mode: 'insensitive' as const } })) }
          : params.category ? { category: { slug: params.category } } : {}),
        ...(params.onSale && activeSale ? (saleWhere(activeSale) ?? {}) : {}),
      }

      const [rows, total] = await Promise.all([
        prisma.product.findMany({
          where,
          orderBy: orderByForSort(params.sort),
          select: PRODUCT_SELECT,
          skip: (params.page - 1) * params.limit,
          take: params.limit,
        }),
        prisma.product.count({ where }),
      ])

      const items: ProductListItem[] = rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        price: r.price.toNumber(),
        image: r.images[0] ?? null,
        stock: r.stock,
        categoryId: r.categoryId,
        hasMessage: r.messageOptions.length > 0,
      }))

      return { items, total }
    },
    async listCategories(): Promise<CategoryListItem[]> {
      const categories = await prisma.category.findMany({
        orderBy: { position: 'asc' },
        select: { id: true, slug: true, name: true, description: true },
      })
      const products = await prisma.product.findMany({
        where: { isPublished: true, deletedAt: null, stock: { gt: 0 } },
        select: { name: true },
      })
      const names = products.map(({ name }) => name.toLowerCase())
      const guides = giftGuides
        .filter(({ terms }) => names.some((name) => terms.some((term) => name.includes(term))))
        .map(({ slug, name, description }) => ({ id: 'guide-' + slug, slug, name, description }))
      return [...categories, ...guides]
    },
    async findBySlug(slug: string): Promise<ProductDetail | null> {
      const row = await prisma.product.findFirst({
        where: { slug, isPublished: true, deletedAt: null },
        select: {
          id: true,
          slug: true,
          name: true,
          description: true,
          seoTitle: true,
          seoDescription: true,
          price: true,
          images: true,
          stock: true,
          categoryId: true,
          messageOptions: true,
          category: { select: { name: true, slug: true } },
        },
      })
      if (!row) return null
      if (!row.category) {
        console.warn('Product has no category', { id: row.id, slug: row.slug })
        return null
      }
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description,
        seoTitle: row.seoTitle,
        seoDescription: row.seoDescription,
        price: row.price.toNumber(),
        images: row.images,
        stock: row.stock,
        categoryId: row.categoryId,
        category: row.category.name,
        categorySlug: row.category.slug,
        messageOptions: row.messageOptions,
      }
    },
    async findAllForSitemap(): Promise<SitemapProductItem[]> {
      return prisma.product.findMany({
        where: { isPublished: true, deletedAt: null },
        select: { slug: true, updatedAt: true, images: true },
        orderBy: { updatedAt: 'desc' },
      })
    },

    async findAllForPinterest(): Promise<PinterestProductItem[]> {
      const rows = await prisma.product.findMany({
        where: { isPublished: true, deletedAt: null },
        select: { id: true, slug: true, name: true, description: true, images: true, createdAt: true, category: { select: { slug: true } } },
        orderBy: { createdAt: 'asc' },
      })
      return rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        description: r.description,
        image: r.images[0] ?? null,
        images: r.images,
        categorySlug: r.category.slug,
        createdAt: r.createdAt,
      }))
    },

    async findAllForMerchant(): Promise<MerchantProductItem[]> {
      const rows = await prisma.product.findMany({
        where: { isPublished: true, deletedAt: null },
        select: { id: true, slug: true, name: true, description: true, price: true, images: true, stock: true, categoryId: true, category: { select: { name: true, slug: true } } },
        orderBy: { createdAt: 'asc' },
      })
      return rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        description: r.description,
        price: r.price.toNumber(),
        images: r.images,
        stock: r.stock,
        categoryId: r.categoryId,
        category: r.category.name,
        categorySlug: r.category.slug,
      }))
    },
  }
}
