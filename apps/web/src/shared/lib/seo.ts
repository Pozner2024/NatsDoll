export const DEFAULT_OG_IMAGE = 'https://storage.yandexcloud.net/natsdoll/gallery1/p1.webp'

const META_DESCRIPTION_MAX = 160

export function productSeoTitle(name: string, override?: string | null): string {
  const title = override?.trim() || (name.trim() ? name.trim() + ' — NatsDoll' : 'NatsDoll')
  return title.replace(/\s+/g, ' ')
}

export function metaDescription(source: string, override?: string | null): string {
  if (override?.trim()) return override.trim().replace(/\s+/g, ' ')
  const text = source.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  if (text.length <= META_DESCRIPTION_MAX) return text
  const cut = text.slice(0, META_DESCRIPTION_MAX - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : cut.length)}…`
}

export function breadcrumbScript(links: Array<{ name: string; url: string }>) {
  return {
    key: 'breadcrumbs',
    type: 'application/ld+json',
    textContent: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: links.map(({ name, url }, index) => ({
        '@type': 'ListItem', position: index + 1, name, item: url,
      })),
    }).replace(/</g, '\\u003c'),
  }
}
