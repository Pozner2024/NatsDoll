<template>
  <section class="collection-section">
    <div class="collection-section__header">
      <span class="collection-section__tag">Collection</span>
      <h2 class="collection-section__name">
        {{ collection.name }}
      </h2>
    </div>

    <div :class="['collection-section__grid', `collection-section__grid--${collection.items.length}`]">
      <button
        v-for="item in collection.items"
        :key="item.id"
        type="button"
        :class="`collection-section__cell collection-section__cell--${item.position}`"
        :aria-label="`Enlarge: ${galleryCaption(item.imageUrl, collection.name, item.position)}`"
        @click="openLightbox(item.imageUrl, item.position)"
      >
        <img
          :src="item.imageUrl"
          :srcset="previewSources(item.imageUrl)"
          sizes="(min-width: 768px) 25vw, 67vw"
          :alt="galleryCaption(item.imageUrl, collection.name, item.position)"
          class="collection-section__img"
          :loading="collection.id === 'collection-1' && item.position === 1 ? 'eager' : 'lazy'"
          decoding="async"
        >
        <div class="collection-section__zoom-hint">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="6.5"
              cy="6.5"
              r="5"
              stroke="white"
              stroke-width="1.5"
            />
            <line
              x1="10.5"
              y1="10.5"
              x2="14.5"
              y2="14.5"
              stroke="white"
              stroke-width="1.5"
              stroke-linecap="round"
            />
            <line
              x1="6.5"
              y1="4"
              x2="6.5"
              y2="9"
              stroke="white"
              stroke-width="1.5"
              stroke-linecap="round"
            />
            <line
              x1="4"
              y1="6.5"
              x2="9"
              y2="6.5"
              stroke="white"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
        </div>
      </button>
    </div>
    <RouterLink
      v-if="collection.featured"
      class="collection-section__shop"
      :to="`/product/${collection.featured.slug}`"
      data-umami-event="gallery-product"
    >
      {{ collection.featured.label }} →
    </RouterLink>
    <RouterLink
      v-if="shopLink"
      class="collection-section__shop"
      :to="shopLink.path"
      data-umami-event="gallery-shop"
    >
      {{ shopLink.label }} →
    </RouterLink>
  </section>

  <Teleport
    v-if="selected"
    to="body"
  >
    <div
      ref="lightboxRef"
      class="collection-lightbox"
      role="dialog"
      aria-modal="true"
      :aria-label="`${collection.name} — enlarged image`"
      tabindex="-1"
      @click="closeLightbox"
    >
      <button
        type="button"
        class="collection-lightbox__close"
        aria-label="Close"
        @click.stop="closeLightbox"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <line
            x1="2"
            y1="2"
            x2="18"
            y2="18"
            stroke="white"
            stroke-width="2"
            stroke-linecap="round"
          />
          <line
            x1="18"
            y1="2"
            x2="2"
            y2="18"
            stroke="white"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
      </button>
      <button
        v-if="hasPrev"
        type="button"
        class="collection-lightbox__nav collection-lightbox__nav--prev"
        aria-label="Previous"
        @click.stop="prev"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <polyline
            points="13,3 6,10 13,17"
            stroke="white"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <img
        :src="selected.url"
        :alt="galleryCaption(selected.url, collection.name, selected.position)"
        class="collection-lightbox__img"
        @click.stop
      >
      <button
        type="button"
        class="collection-lightbox__request"
        @click.stop="requestSimilar"
      >
        {{ isDoll ? 'Request a similar doll' : 'Request a similar piece' }}
      </button>
      <button
        v-if="hasNext"
        type="button"
        class="collection-lightbox__nav collection-lightbox__nav--next"
        aria-label="Next"
        @click.stop="next"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <polyline
            points="7,3 14,10 7,17"
            stroke="white"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'
import { useContactModal } from '@/features/contact-modal'
import { lockScroll, unlockScroll } from '@/shared'
import { galleryCaption, previewSources } from './galleryCaptions'
import type { Collection } from './collectionsApi'

const props = defineProps<{
  collection: Collection
}>()

const contact = useContactModal()
const links: Record<string, { path: string; label: string }> = {
  Mermaids: { path: '/shop/art-dolls', label: 'Shop handmade art dolls' },
  Sushi: { path: '/shop/dollhouse-miniature', label: 'Shop miniature food' },
  'Art Dolls': { path: '/shop/art-dolls', label: 'See available dolls' },
  Berries: { path: '/shop/mini-bottle-gifts', label: 'Shop gifts in mini bottles' },
  Food: { path: '/shop/dollhouse-miniature', label: 'Shop dollhouse miniatures' },
  Halloween: { path: '/shop/halloween-gifts', label: 'Shop Halloween gifts' },
}
const shopLink = computed(() => links[props.collection.name])
const isDoll = computed(() => ['Art Dolls', 'Mermaids'].includes(props.collection.name))

const selected = ref<{ url: string, position: number } | null>(null)
const lightboxRef = ref<HTMLElement | null>(null)
let previousFocus: HTMLElement | null = null

const currentIndex = computed(() =>
  selected.value
    ? props.collection.items.findIndex(i => i.position === selected.value!.position)
    : -1
)

const hasPrev = computed(() => currentIndex.value > 0)
const hasNext = computed(() => currentIndex.value < props.collection.items.length - 1)

function openLightbox(url: string, position: number) {
  selected.value = { url, position }
}

function closeLightbox() {
  selected.value = null
}

async function requestSimilar() {
  const photo = selected.value
  if (!photo) return
  closeLightbox()
  await nextTick()
  contact.requestCustomPiece({
    collection: props.collection.name,
    position: photo.position,
    imageUrl: photo.url,
  })
}

function refocusIfLost() {
  void nextTick(() => {
    if (!lightboxRef.value) return
    if (!lightboxRef.value.contains(document.activeElement)) lightboxRef.value.focus()
  })
}

function prev() {
  if (!hasPrev.value) return
  const item = props.collection.items[currentIndex.value - 1]
  selected.value = { url: item.imageUrl, position: item.position }
  refocusIfLost()
}

function next() {
  if (!hasNext.value) return
  const item = props.collection.items[currentIndex.value + 1]
  selected.value = { url: item.imageUrl, position: item.position }
  refocusIfLost()
}

function getFocusable(): HTMLElement[] {
  if (!lightboxRef.value) return []
  return Array.from(lightboxRef.value.querySelectorAll<HTMLElement>('button'))
}

function trapTab(e: KeyboardEvent) {
  const items = getFocusable()
  if (items.length === 0) {
    e.preventDefault()
    lightboxRef.value?.focus()
    return
  }
  const first = items[0]
  const last = items[items.length - 1]
  const active = document.activeElement as HTMLElement | null
  if (e.shiftKey && (active === first || active === lightboxRef.value)) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && active === last) {
    e.preventDefault()
    first.focus()
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') closeLightbox()
  if (e.key === 'ArrowLeft') prev()
  if (e.key === 'ArrowRight') next()
  if (e.key === 'Tab') trapTab(e)
}

watch(selected, (cur, old) => {
  if (cur && !old) {
    previousFocus = document.activeElement as HTMLElement | null
    lockScroll()
    window.addEventListener('keydown', onKeydown)
    void nextTick(() => {
      (getFocusable()[0] ?? lightboxRef.value)?.focus()
    })
  } else if (!cur && old) {
    unlockScroll()
    window.removeEventListener('keydown', onKeydown)
    previousFocus?.focus?.()
    previousFocus = null
  }
})

onBeforeUnmount(() => {
  if (selected.value) {
    unlockScroll()
    window.removeEventListener('keydown', onKeydown)
  }
})
</script>

<style scoped lang="scss">
@use '@/assets/styles/breakpoints.module' as *;

.collection-section {
  width: 100%;

  &__header {
    padding: 12px 20px;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  &__shop {
    display: inline-block;
    margin: 1rem 20px 2rem;
    color: var(--color-text);
    text-underline-offset: 0.3em;
    font-size: var(--fs-sm);
  }

  &__tag {
    font-family: var(--font-display);
    font-size: var(--fs-xs);
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--color-accent);
    opacity: 0.75;
  }

  &__name {
    font-family: var(--font-brand);
    font-size: var(--fs-section-heading);
    font-weight: 700;
    line-height: 1.15;
    color: var(--color-text);
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;

    &--14 {
      grid-template-rows: repeat(10, 1fr);
      aspect-ratio: 3 / 10;
      grid-template-areas:
        "m1  m1  m2"
        "m1  m1  m3"
        "m4  m5  m3"
        "m4  m6  m6"
        "m7  m6  m6"
        "m8  m8  m9"
        "m8  m8  m10"
        "m11 m12 m10"
        "m11 m13 m13"
        "m14 m13 m13";

      @include tablet {
        grid-template-columns: repeat(20, 1fr);
        grid-template-rows: repeat(3, 1fr);
        aspect-ratio: 5 / 3;
        grid-template-areas:
          "m1  m1  m1  m1  m2  m2  m2  m2  m3  m3  m3  m3  m4  m4  m4  m4  m5  m5  m5  m5 "
          "m6  m6  m6  m6  m6  m7  m7  m7  m7  m7  m8  m8  m8  m8  m8  m9  m9  m9  m9  m9 "
          "m10 m10 m10 m10 m11 m11 m11 m11 m12 m12 m12 m12 m13 m13 m13 m13 m14 m14 m14 m14";
      }
    }

    &--7 {
      grid-template-rows: repeat(5, 1fr);
      aspect-ratio: 3 / 5;
      grid-template-areas:
        "m1  m1  m2"
        "m1  m1  m3"
        "m4  m5  m3"
        "m4  m6  m6"
        "m7  m6  m6";

      @include tablet {
        grid-template-columns: repeat(12, 1fr);
        grid-template-rows: repeat(2, 1fr);
        aspect-ratio: 2 / 1;
        grid-template-areas:
          "m1 m1 m1 m2 m2 m2 m3 m3 m3 m4 m4 m4"
          "m5 m5 m5 m5 m6 m6 m6 m6 m7 m7 m7 m7";
      }
    }
  }

  &__cell {
    overflow: hidden;
    background: var(--color-border);
    position: relative;
    border: none;
    padding: 0;
    font: inherit;
    color: inherit;

    @for $i from 1 through 14 {
      &--#{$i} { grid-area: m#{$i}; }
    }

    &:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: -2px;
    }

    @media (hover: hover) {
      &:hover .collection-section__zoom-hint {
        opacity: 1;
      }
    }
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  &__zoom-hint {
    position: absolute;
    bottom: 6px;
    right: 6px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgb(0 0 0 / 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.2s ease;
    pointer-events: none;
  }
}

.collection-lightbox {
  position: fixed;
  inset: 0;
  z-index: var(--z-lightbox);
  background: rgb(0 0 0 / 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 64px 1rem 88px;

  &__request {
    position: absolute;
    bottom: max(20px, env(safe-area-inset-bottom));
    padding: 0.8rem 1.4rem;
    background: var(--color-white);
    color: var(--color-text);
    font: 700 var(--fs-sm) var(--font-display);
    border: 0;
    border-radius: 2px;

    &:hover {
      text-decoration: underline;
      text-underline-offset: 0.25em;
    }
  }

  &__close {
    position: absolute;
    top: 16px;
    right: 16px;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.12);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s ease;

    &:active {
      background: rgb(255 255 255 / 0.25);
    }

    @media (hover: hover) {
      &:hover {
        background: rgb(255 255 255 / 0.25);
      }
    }
  }

  &__nav {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.12);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s ease;

    &--prev { left: 16px; }
    &--next { right: 16px; }

    &:active {
      background: rgb(255 255 255 / 0.25);
    }

    @media (hover: hover) {
      &:hover {
        background: rgb(255 255 255 / 0.25);
      }
    }
  }

  &__img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    display: block;
  }
}
</style>
