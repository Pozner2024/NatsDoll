<template>
  <div class="home-page">
    <HeroSlider />
    <nav
      class="home-page__links"
      aria-label="Featured collections"
    >
      <RouterLink
        v-for="item in featured"
        :key="item.slug"
        :to="`/shop/${item.slug}`"
      >
        {{ item.label }} <span aria-hidden="true">→</span>
      </RouterLink>
    </nav>
    <GalleryGrid />
    <ArtistSection />
    <hr class="home-page__divider">
    <ReviewsSlider />
    <hr class="home-page__divider">
    <FaqSection />
  </div>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { HeroSlider } from '@/widgets/hero-slider'
import { GalleryGrid } from '@/widgets/gallery-grid'
import { ArtistSection } from '@/widgets/artist-section'
import { ReviewsSlider } from '@/widgets/reviews-slider'
import { FaqSection } from '@/widgets/faq-section'

const featured = [
  { slug: 'mini-bottle-gifts', label: 'Gifts in Mini Bottles' },
  { slug: 'art-dolls', label: 'Art Dolls' },
  { slug: 'valentines-day-gifts', label: 'Valentine’s Day Gifts' },
  { slug: 'cake-toppers', label: 'Wedding Cake Toppers' },
  { slug: 'party-favors-bulk', label: 'Party Favors' },
  { slug: 'dollhouse-miniature', label: 'Dollhouse Miniatures' },
]
</script>

<style scoped lang="scss">
.home-page {
  display: flex;
  flex-direction: column;
  align-items: center;

  &__links {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
    max-width: 1152px;
    gap: 0 2rem;
    padding: 1.5rem;

    a {
      display: flex;
      justify-content: space-between;
      color: var(--color-text);
      text-decoration: none;
      padding: 0.9rem 0;
      border-bottom: 1px solid var(--color-border);

      &:hover {
        color: var(--color-accent);
      }
    }
  }

  &__divider {
    width: calc(100% - 3rem);
    border: none;
    border-top: 1px solid var(--color-border);
    margin: 0;
  }
}
</style>
