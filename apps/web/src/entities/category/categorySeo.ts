type ShopCopy = { heading: string; title: string; description: string }

const copy = new Map<string, ShopCopy>([
  ['valentines-day-gifts', {
    heading: 'Personalized Valentine’s Day Gifts',
    title: 'Valentine’s Day Gifts in Mini Bottles',
    description: 'Choose a tiny avocado, a penguin or two peas in a pod. Pick a playful message or write your own love note for the label.',
  }],
  ['cake-toppers', {
    heading: 'Custom Wedding Cake Toppers',
    title: 'Custom Wedding Cake Toppers in Polymer Clay',
    description: 'Order a hand-sculpted bride and groom for your wedding cake. Personalize the hair, outfits and small details to match the two of you.',
  }],
  ['party-favors-bulk', {
    heading: 'Personalized Party Favors in Bulk',
    title: 'Personalized Party Favors & Place Card Holders',
    description: 'Shop miniature bottle favors and clay place card holders for weddings, showers and birthdays. Ask about custom colors and quantities.',
  }],
  ['art-dolls', {
    heading: 'One-of-a-Kind Handmade Art Dolls',
    title: 'Handmade Art Dolls for Collectors',
    description: 'Discover one-of-a-kind dolls, from mermaids to fairies. Each face is sculpted by hand, and every doll has a story of its own.',
  }],
  ['birthday-gifts', {
    heading: 'Personalized Birthday Gifts in Mini Bottles',
    title: 'Funny Birthday Gifts in Mini Bottles',
    description: 'Send a tiny handmade crab, pickle or cupcake in a glass bottle. Add a name, an age or an inside joke to the birthday label.',
  }],
  ['christmas-gifts', {
    heading: 'Handmade Christmas Gifts & Stocking Stuffers',
    title: 'Handmade Christmas Gifts in Mini Bottles',
    description: 'Find a tiny snowman, a miniature owl or a pair of Christmas tangerines in a glass bottle. Tuck one into a stocking or give it to a friend.',
  }],
  ['motivational-gifts', {
    heading: 'Little Gifts of Encouragement',
    title: 'Encouragement Gifts in Mini Bottles',
    description: 'Send a small reminder that someone is rooting for them. Choose a handmade clay figurine with an encouraging message for a friend or coworker.',
  }],
  ['halloween-gifts', {
    heading: 'Handmade Halloween Party Favors',
    title: 'Non-Candy Halloween Favors & Miniature Gifts',
    description: 'Try a glow-in-the-dark ghost, a tiny witch hat or a clay spider in a bottle. Find handmade alternatives to candy for your Halloween party.',
  }],
  ['graduation-gifts', {
    heading: 'Personalized Graduation Gifts',
    title: 'Miniature Graduation Gifts for Students',
    description: 'Celebrate a new graduate with a tiny smart cookie or a snail that snailed it. Choose a handmade keepsake for high school or college graduation.',
  }],
  ['dollhouse-miniature', {
    heading: 'Dollhouse Miniatures & Miniature Food',
    title: 'Dollhouse Food & Miniatures in 1:12 and 1:6 Scale',
    description: 'Set a tiny table with handmade sushi, pizza, fruit and vegetables. Browse polymer clay food for dollhouses and check each piece for scale.',
  }],
  ['mini-bottle-gifts', {
    heading: 'Personalized Gifts in Mini Bottles',
    title: 'Tiny Handmade Gifts in Glass Bottles',
    description: 'Find a tiny clay figurine in a glass bottle, choose a message and send a little keepsake for a birthday, anniversary or everyday thank you.',
  }],
  ['gifts-for-coworkers', {
    heading: 'Funny Gifts for Coworkers',
    title: 'Funny Coworker Gifts & Mini Desk Keepsakes',
    description: 'From a little coffee bean to a tiny Ctrl key, find a handmade gift to brighten a coworker’s desk or celebrate a new job.',
  }],
  ['gifts-for-friends', {
    heading: 'Small Gifts for Friends',
    title: 'Small Friendship Gifts & Handmade Keepsakes',
    description: 'Pick a miniature that brings back an inside joke. Browse tiny gifts for best friends, thoughtful thank yous and just-because surprises.',
  }],
  ['wedding-favors', {
    heading: 'Personalized Wedding Favors',
    title: 'Handmade Wedding Favors for Guests',
    description: 'Thank your guests with miniature keepsakes. Explore wedding favors with personalized labels and little place card holders made by hand.',
  }],
  ['teacher-appreciation-gifts', {
    heading: 'Teacher Appreciation Gifts',
    title: 'Handmade Teacher Appreciation Gifts',
    description: 'Say thank you with a miniature succulent, musical note or watermelon. Discover thoughtful handmade gifts for teachers and mentors.',
  }],
  ['long-distance-gifts', {
    heading: 'Long Distance Relationship Gifts',
    title: 'Long Distance Gifts for Partners & Friends',
    description: 'Send a hug in a bottle or a tiny coffee bean to say you miss them. Explore small gifts for a partner or friend who lives far away.',
  }],
  ['on-sale', {
    heading: 'Gifts on Sale',
    title: 'Handmade Gifts on Sale',
    description: 'Browse current offers on handmade NatsDoll gifts, clay miniatures and one-of-a-kind art dolls.',
  }],
])

export function categorySeo(slug: string | undefined, name?: string | null): ShopCopy {
  const match = slug && copy.get(slug)
  if (match) return match
  if (name) return {
    heading: name,
    title: name,
    description: `Explore handmade ${name.toLowerCase()} by Natallia Pazniak at NatsDoll.`,
  }
  return {
    heading: 'THE SHOP',
    title: 'Shop Handmade Gifts & Polymer Clay Miniatures',
    description: 'Browse handmade polymer clay dolls, birthday gifts, Christmas ornaments and personalized keepsakes. Worldwide shipping.',
  }
}
