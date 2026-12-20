<template>
  <div class="gallery-page">
    <div class="gallery-page__header">
      <h1 class="gallery-page__title">
        THE GALLERY
      </h1>
    </div>

    <section class="gallery-page__request">
      <div>
        <h2>Fell in love with a doll?</h2>
        <p>
          I can make a similar doll with your choice of colors and outfit. Open a photo to send
          it with your idea. I’ll reply with a price and a timeline.
        </p>
      </div>
      <AppButton
        type="button"
        @click="contact.requestCustomPiece()"
      >
        Request a custom doll
      </AppButton>
    </section>

    <template v-if="isLoading">
      <CollectionSectionSkeleton
        v-for="i in 3"
        :key="i"
      />
    </template>

    <div
      v-else-if="hasError"
      class="gallery-page__error"
    >
      Failed to load collections
    </div>

    <template v-else>
      <CollectionSection
        v-for="collection in collections"
        :key="collection.id"
        :collection="collection"
      />
    </template>

    <ArtistSection />
    <hr class="gallery-page__divider">
    <FaqSection />
  </div>
</template>

<script setup lang="ts">
import { CollectionSection, CollectionSectionSkeleton, useCollectionSection } from '@/widgets/collection-section'
import { ArtistSection } from '@/widgets/artist-section'
import { FaqSection } from '@/widgets/faq-section'
import { AppButton } from '@/shared'
import { useContactModal } from '@/features/contact-modal'

const contact = useContactModal()
const { collections, isLoading, hasError } = useCollectionSection()
</script>

<style scoped lang="scss">
.gallery-page {
  display: flex;
  flex-direction: column;
  align-items: center;

  &__header {
    width: 100%;
    padding: 28px 20px 0;
  }

  &__title {
    font-family: var(--font-brand);
    font-size: clamp(2rem, 4vw, 3.5rem);
    font-weight: 700;
    line-height: 0.9;
    color: var(--color-text);
    text-align: right;
  }

  &__request {
    width: min(100% - 40px, 1120px);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 1.25rem 2rem;
    margin: 1.75rem auto;
    padding: 1.5rem 0;
    border-block: 1px solid var(--color-border);
    --btn-font-size: var(--fs-sm);

    div {
      flex: 1 1 30rem;
      max-width: 42rem;
    }

    h2 {
      font: 700 clamp(2.1rem, 4vw, 3rem)/1.1 var(--font-brand);
      color: var(--color-text);
    }

    p {
      margin-top: 0.6rem;
      line-height: 1.65;
      color: var(--color-text-muted);
    }
  }

  &__error {
    padding: 2rem 1.5rem;
    font-family: var(--font-brand);
    color: var(--color-error);
  }

  &__divider {
    width: calc(100% - 3rem);
    border: none;
    border-top: 1px solid var(--color-border);
    margin: 0;
  }
}
</style>
