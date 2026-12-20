export type ProductSortOrder = 'newest' | 'price-asc' | 'price-desc'

export type ActiveSaleFilter = {
  scope: 'ALL' | 'CATEGORIES' | 'PRODUCTS'
  categoryIds: string[]
  productIds: string[]
}

export type ProductListItem = {
  id: string
  slug: string
  name: string
  price: number
  salePrice?: number
  salePercent?: number
  image: string | null
  stock: number
  categoryId?: string
  hasMessage?: boolean
}

export type ProductListResponse = {
  items: ProductListItem[]
  total: number
  page: number
  totalPages: number
}

export type ProductListParams = {
  category?: string
  onSale?: boolean
  sort: ProductSortOrder
  page: number
  limit: number
}

export type CategoryListItem = {
  id: string
  slug: string
  name: string
  description: string
}

export type ProductDetail = {
  id: string
  slug: string
  name: string
  description: string
  seoTitle?: string | null
  seoDescription?: string | null
  price: number
  salePrice?: number
  salePercent?: number
  images: string[]
  stock: number
  categoryId?: string
  category: string
  categorySlug: string
  messageOptions: string[]
}

export type GetProduct = (slug: string) => Promise<ProductDetail | null>

export type SitemapProductItem = {
  images: string[]
  slug: string
  updatedAt: Date
}

export type PinterestProductItem = {
  id: string
  slug: string
  name: string
  description: string
  image: string | null
  images: string[]
  categorySlug: string
  createdAt: Date
}

export type MerchantProductItem = {
  id: string
  slug: string
  name: string
  description: string
  price: number
  salePrice?: number
  images: string[]
  stock: number
  categoryId: string
  category: string
  categorySlug: string
}

export interface ProductRepository {
  findMany(params: ProductListParams, activeSale?: ActiveSaleFilter | null): Promise<{ items: ProductListItem[]; total: number }>
  listCategories(): Promise<CategoryListItem[]>
  findBySlug(slug: string): Promise<ProductDetail | null>
  findAllForSitemap(): Promise<SitemapProductItem[]>
  findAllForPinterest(): Promise<PinterestProductItem[]>
  findAllForMerchant(): Promise<MerchantProductItem[]>
}
