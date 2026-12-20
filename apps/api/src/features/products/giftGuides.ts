// These storefront views group listings without changing their primary category or price rules.
export const giftGuides = [
  {
    slug: 'mini-bottle-gifts',
    name: 'Gifts in Mini Bottles',
    terms: ['bottle'],
    description: 'Choose a miniature to tuck inside a glass bottle, from a tiny bee to a pair of peas. Look for the message options on each piece to choose a label or write your own note.',
  },
  {
    slug: 'gifts-for-coworkers',
    name: 'Gifts for Coworkers',
    terms: ['coworker', 'co-worker', 'colleague', 'office'],
    description: 'A coffee bean for your coffee break companion or a tiny Ctrl key for the person who fixes everything. Find a small desk gift for a work anniversary, a new job or a Monday that needs a laugh.',
  },
  {
    slug: 'gifts-for-friends',
    name: 'Gifts for Friends',
    terms: ['friendship', 'best friend', 'for friends', 'my friend', 'a friend'],
    description: 'Send a tiny thank you to a friend who always shows up. Pick a figurine that reminds you of an inside joke and check the label options to make it personal.',
  },
  {
    slug: 'wedding-favors',
    name: 'Wedding Favors',
    terms: ['wedding favors', 'wedding favours', 'wedding favor ', 'wedding favour '],
    description: 'Choose miniature keepsakes for your wedding guests. For a custom label, tell me your names and wedding date. Please get in touch about quantities and timing before placing a large order.',
  },
  {
    slug: 'teacher-appreciation-gifts',
    name: 'Teacher Gifts',
    terms: ['teacher'],
    description: 'Thank a favorite teacher with a tiny succulent, a musical note or a miniature watermelon that says “Thanks a Melon”. Pick a piece that brings back a moment from the school year.',
  },
  {
    slug: 'long-distance-gifts',
    name: 'Long Distance Gifts',
    terms: ['long distance', 'missing you', 'miss you', 'hug in a bottle', 'thinking of you'],
    description: 'Mail a little reminder of home to someone far away. Send a ladybug hug or a coffee bean that says “I’ve Bean Missing You” to a partner or friend.',
  },
]

export function guideForSlug(slug: string) {
  return giftGuides.find((guide) => guide.slug === slug)
}
