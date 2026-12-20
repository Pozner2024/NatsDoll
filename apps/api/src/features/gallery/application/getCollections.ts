import type { GalleryRepository, Collection } from '../types'
import { COLLECTIONS_CONFIG } from '../types'

// Editorial picks use stable IDs. Resolve slugs and availability when serving the gallery.
const picks = new Map([
  ['collection-1', { id: 'cmpjh9wjp00c3w0os1fstagxh', label: 'View the green-haired mermaid' }],
  ['collection-2', { id: 'cmpjh2l9p004hw0osj883hv5p', label: 'View the miniature sushi board' }],
  ['collection-3', { id: 'cmpjh9swp00bzw0osmlnvvtm8', label: 'Meet the Tooth Fairy' }],
  ['collection-4', { id: 'cmpjhb84z00dfw0osed87wvpw', label: 'View a raspberry in a bottle' }],
  ['collection-5', { id: 'cmpjgxp620007w0osriqb2dw9', label: 'View the miniature pizza' }],
  ['collection-6', { id: 'cmpjhaiui00crw0osjs11gsay', label: 'View the glow-in-the-dark ghost' }],
])

export function makeGetCollections(repo: GalleryRepository) {
  return async function getCollections(): Promise<Collection[]> {
    const [products, sections] = await Promise.all([
      repo.getFeaturedProducts([...picks.values()].map(({ id }) => id)),
      Promise.all(COLLECTIONS_CONFIG.map(({ section }) => repo.getCollectionItems(section))),
    ])
    return COLLECTIONS_CONFIG.map(({ id, name }, index) => {
      const pick = picks.get(id)
      const product = products.find((p) => p.id === pick?.id)
      const featured = product && pick ? { slug: product.slug, label: pick.label } : undefined
      return { id, name, items: sections[index], featured }
    })
  }
}
