import { guideForSlug } from '../../products/giftGuides'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod/v3'
import { zValidator } from '../../../shared/lib'
import { requireAdmin } from '../../../shared/middleware'
import type {
  GetDashboard, MarkAllMessagesRead,
  ListAdminProducts, CreateProduct, UpdateProduct, DeleteProduct, TogglePublish, MoveProductCategory,
  ListCategoriesWithCount, CreateCategory, UpdateCategory, DeleteCategory, UpdateCategoryDescription,
  GetAdminProduct,
  ListConversations, GetConversation, ReplyToUser, MarkConversationRead,
  ListAdminOrders, GetAdminOrder, UpdateAdminOrder,
  GetAnalytics,
  CreateSale, UpdateSale, DeleteSale, ListSales, GetActiveSale, CountProductsInSale,
  UploadProductImage,
  CleanupOrphanImages,
  ListAdminContactMessages,
} from '../types'

const productListQuerySchema = z.object({
  search: z.string().optional(),
  categoryId: z.string().optional(),
  status: z.enum(['published', 'draft']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(12),
})

const imageUrlSchema = z
  .string()
  .url()
  .refine((u) => u.startsWith('https://'), 'Image must be an https URL')

const slugSchema = z.string().min(1).regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, digits and hyphens')

const seoText = (limit: number) => z.string().trim().max(limit)
  .transform((value) => value || null).nullish()

const productBodySchema = z.object({
  name: z.string().min(1).max(200),
  // Imported listings have slugs up to 140 characters. Keep their URLs on edit.
  slug: slugSchema.max(200),
  description: z.string().max(20000),
  seoTitle: seoText(200),
  seoDescription: seoText(500),
  price: z.number().positive(),
  stock: z.number().int().min(0),
  categoryId: z.string().min(1),
  images: z.array(imageUrlSchema).max(10),
  messageOptions: z.array(z.string().max(200)).max(10),
  isPublished: z.boolean(),
})

const categoryBodySchema = z.object({
  name: z.string().min(1).max(200),
  slug: slugSchema.max(120).refine((slug) => !guideForSlug(slug) && slug !== 'on-sale', 'Reserved shop URL'),
})

const CATEGORY_DESCRIPTION_MAX_LENGTH = 5000

const categoryDescriptionBodySchema = z.object({
  description: z.string().max(CATEGORY_DESCRIPTION_MAX_LENGTH),
})

const moveCategoryBodySchema = z.object({
  categoryId: z.string().min(1),
})

const orderListQuerySchema = z.object({
  status: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

const orderUpdateBodySchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']),
  trackingNumber: z.string().max(100).nullable().optional(),
  adminNote: z.string().max(2000).nullable().optional(),
})

const analyticsQuerySchema = z.object({
  period: z.enum(['today', 'yesterday', '7d', '30d', '90d', '365d']).default('7d'),
})

const replyBodySchema = z.object({
  userId: z.string().min(1),
  text: z.string().min(1).max(2000),
  orderId: z.string().optional(),
})

const saleBodySchema = z.object({
  name: z.string().min(1).max(100),
  discount: z.number().int().min(1).max(99),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  scope: z.enum(['ALL', 'CATEGORIES', 'PRODUCTS']),
  categoryIds: z.array(z.string()).default([]),
  productIds: z.array(z.string()).default([]),
}).refine((d) => new Date(d.endsAt) > new Date(d.startsAt), {
  message: 'endsAt must be after startsAt',
  path: ['endsAt'],
})

const contactMessageListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

const previewCountQuerySchema = z.object({
  scope: z.enum(['ALL', 'CATEGORIES', 'PRODUCTS']),
  categoryIds: z.string().optional(),
  productIds: z.string().optional(),
})

// 25 МБ на файл (как в клиенте) + запас на multipart-обвязку (boundary, заголовки части),
// чтобы файл ровно на лимите не отлетал с 413.
const MAX_UPLOAD_BODY_BYTES = 25 * 1024 * 1024 + 64 * 1024

export function makeAdminRouter(
  getDashboard: GetDashboard,
  markAllMessagesRead: MarkAllMessagesRead,
  listAdminProducts: ListAdminProducts,
  createProduct: CreateProduct,
  updateProduct: UpdateProduct,
  deleteProduct: DeleteProduct,
  togglePublish: TogglePublish,
  moveProductCategory: MoveProductCategory,
  listCategoriesWithCount: ListCategoriesWithCount,
  createCategory: CreateCategory,
  updateCategory: UpdateCategory,
  deleteCategory: DeleteCategory,
  getAdminProduct: GetAdminProduct,
  listConversations: ListConversations,
  getConversation: GetConversation,
  replyToUser: ReplyToUser,
  markConversationRead: MarkConversationRead,
  listAdminOrders: ListAdminOrders,
  getAdminOrder: GetAdminOrder,
  updateAdminOrder: UpdateAdminOrder,
  getAnalytics: GetAnalytics,
  createSale: CreateSale,
  updateSale: UpdateSale,
  deleteSale: DeleteSale,
  listSales: ListSales,
  getActiveSale: GetActiveSale,
  countProductsInSale: CountProductsInSale,
  uploadProductImage: UploadProductImage,
  listAdminContactMessages: ListAdminContactMessages,
  cleanupOrphanImages: CleanupOrphanImages,
  updateCategoryDescription: UpdateCategoryDescription,
) {
  const router = new Hono()

  router.use('*', requireAdmin)

  router.get('/dashboard', async (c) => {
    const data = await getDashboard()
    return c.json(data)
  })

  router.patch('/messages/mark-all-read', async (c) => {
    await markAllMessagesRead()
    return c.json({ ok: true })
  })

  router.get('/messages/conversations', async (c) => {
    const data = await listConversations()
    return c.json(data)
  })

  router.get('/messages/conversations/:userId', async (c) => {
    const userId = c.req.param('userId')
    const data = await getConversation(userId)
    if (!data) return c.json({ error: 'Not found' }, 404)
    return c.json(data)
  })

  router.post('/messages/reply', zValidator('json', replyBodySchema, (result, c) => {
    if (!result.success) return c.json({ error: 'Validation failed' }, 422)
  }), async (c) => {
    const { userId, text, orderId } = c.req.valid('json')
    await replyToUser({ userId, text, orderId })
    return c.json({ ok: true }, 201)
  })

  router.patch('/messages/conversations/:userId/mark-read', async (c) => {
    const userId = c.req.param('userId')
    await markConversationRead(userId)
    return c.json({ ok: true })
  })

  router.get('/products', zValidator('query', productListQuerySchema), async (c) => {
    const params = c.req.valid('query')
    const result = await listAdminProducts(params)
    return c.json(result)
  })

  router.post('/products', zValidator('json', productBodySchema, (result, c) => {
    if (!result.success) return c.json({ error: 'Validation failed' }, 422)
  }), async (c) => {
    const input = c.req.valid('json')
    const result = await createProduct(input)
    return c.json(result, 201)
  })

  router.post('/products/images', bodyLimit({
    maxSize: MAX_UPLOAD_BODY_BYTES,
    onError: (c) => c.json({ error: 'File too large' }, 413),
  }), async (c) => {
    const body = await c.req.parseBody()
    const file = body['file']
    if (!(file instanceof File)) return c.json({ error: 'No file provided' }, 422)
    const bytes = new Uint8Array(await file.arrayBuffer())
    const result = await uploadProductImage({ bytes, contentType: file.type })
    return c.json(result, 201)
  })

  router.post('/products/images/cleanup', async (c) => {
    const result = await cleanupOrphanImages()
    return c.json(result)
  })

  router.put('/products/:id', zValidator('json', productBodySchema), async (c) => {
    const id = c.req.param('id')
    const input = c.req.valid('json')
    await updateProduct(id, input)
    return c.json({ ok: true })
  })

  router.delete('/products/:id', async (c) => {
    const id = c.req.param('id')
    await deleteProduct(id)
    return c.json({ ok: true })
  })

  router.patch('/products/:id/toggle-publish', async (c) => {
    const id = c.req.param('id')
    const result = await togglePublish(id)
    return c.json(result)
  })

  router.patch('/products/:id/category', zValidator('json', moveCategoryBodySchema), async (c) => {
    const id = c.req.param('id')
    const { categoryId } = c.req.valid('json')
    await moveProductCategory(id, categoryId)
    return c.json({ ok: true })
  })

  router.get('/products/:id', async (c) => {
    const id = c.req.param('id')
    const product = await getAdminProduct(id)
    if (!product) return c.json({ error: 'Not found' }, 404)
    return c.json(product)
  })

  router.get('/categories', async (c) => {
    const result = await listCategoriesWithCount()
    return c.json(result)
  })

  router.post('/categories', zValidator('json', categoryBodySchema), async (c) => {
    const { name, slug } = c.req.valid('json')
    const result = await createCategory(name, slug)
    return c.json(result, 201)
  })

  router.put('/categories/:id', zValidator('json', categoryBodySchema), async (c) => {
    const id = c.req.param('id')
    const { name, slug } = c.req.valid('json')
    await updateCategory(id, name, slug)
    return c.json({ ok: true })
  })

  router.put('/categories/:id/description', zValidator('json', categoryDescriptionBodySchema), async (c) => {
    const id = c.req.param('id')
    const { description } = c.req.valid('json')
    await updateCategoryDescription(id, description)
    return c.json({ ok: true })
  })

  router.delete('/categories/:id', async (c) => {
    const id = c.req.param('id')
    await deleteCategory(id)
    return c.json({ ok: true })
  })

  router.get('/orders', zValidator('query', orderListQuerySchema), async (c) => {
    const params = c.req.valid('query')
    const result = await listAdminOrders(params)
    return c.json(result)
  })

  router.get('/orders/:id', async (c) => {
    const id = c.req.param('id')
    const order = await getAdminOrder(id)
    if (!order) return c.json({ error: 'Not found' }, 404)
    return c.json(order)
  })

  router.patch('/orders/:id', zValidator('json', orderUpdateBodySchema, (result, c) => {
    if (!result.success) return c.json({ error: 'Validation failed' }, 422)
  }), async (c) => {
    const id = c.req.param('id')
    const { status, trackingNumber, adminNote } = c.req.valid('json')
    await updateAdminOrder(id, { status, trackingNumber, adminNote })
    return c.json({ ok: true })
  })

  router.get('/analytics', zValidator('query', analyticsQuerySchema), async (c) => {
    const { period } = c.req.valid('query')
    const data = await getAnalytics(period)
    return c.json(data)
  })

  router.get('/sales', async (c) => {
    const data = await listSales()
    return c.json(data)
  })

  router.get('/sales/active', async (c) => {
    const data = await getActiveSale()
    return c.json(data)
  })

  router.get('/sales/preview-count', zValidator('query', previewCountQuerySchema, (result, c) => {
    if (!result.success) return c.json({ error: 'Validation failed' }, 422)
  }), async (c) => {
    const { scope, categoryIds, productIds } = c.req.valid('query')
    const count = await countProductsInSale({
      scope,
      categoryIds: categoryIds ? categoryIds.split(',').filter(Boolean) : [],
      productIds: productIds ? productIds.split(',').filter(Boolean) : [],
    })
    return c.json({ count })
  })

  router.post('/sales', zValidator('json', saleBodySchema, (result, c) => {
    if (!result.success) return c.json({ error: 'Validation failed' }, 422)
  }), async (c) => {
    const input = c.req.valid('json')
    const result = await createSale(input)
    return c.json(result, 201)
  })

  router.put('/sales/:id', zValidator('json', saleBodySchema, (result, c) => {
    if (!result.success) return c.json({ error: 'Validation failed' }, 422)
  }), async (c) => {
    const id = c.req.param('id')
    const input = c.req.valid('json')
    await updateSale(id, input)
    return c.json({ ok: true })
  })

  router.delete('/sales/:id', async (c) => {
    const id = c.req.param('id')
    await deleteSale(id)
    return c.json({ ok: true })
  })

  router.get('/contact-messages', zValidator('query', contactMessageListQuerySchema), async (c) => {
    const params = c.req.valid('query')
    const result = await listAdminContactMessages(params)
    return c.json(result)
  })

  return router
}
