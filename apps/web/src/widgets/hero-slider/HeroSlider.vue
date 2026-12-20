<template>
  <section
    class="hero-slider"
    aria-label="Hero banner"
    @pointerenter="pointerPause"
    @pointerleave="pointerResume"
    @focusin="focusPause"
    @focusout="focusResume"
  >
    <div class="hero-slider__track">
      <img
        v-for="(slide, i) in slides"
        :key="slide.id"
        class="hero-slider__slide"
        :class="{ 'hero-slider__slide--active': i === currentIndex }"
        :src="slide.image"
        alt=""
        aria-hidden="true"
        :loading="i === 0 ? 'eager' : 'lazy'"
        :fetchpriority="i === 0 ? 'high' : 'auto'"
        decoding="async"
      >
    </div>

    <div class="hero-slider__overlay">
      <h1 class="hero-slider__text">
        Handmade Miniature Gifts &amp; Art Dolls
      </h1>
      <p class="hero-slider__text hero-slider__text--sub">
        Tiny keepsakes in glass bottles, custom figures and one-of-a-kind dolls
      </p>
      <div class="hero-slider__cta">
        <AppButton to="/shop">
          Explore
        </AppButton>
      </div>
    </div>

    <nav
      class="hero-slider__categories"
      aria-label="Featured collections"
    >
      <RouterLink
        v-for="item in featured"
        :key="item.slug"
        :to="`/shop/${item.slug}`"
      >
        {{ item.label }}
      </RouterLink>
    </nav>

    <button
      class="hero-slider__arrow hero-slider__arrow--prev"
      aria-label="Previous slide"
      @click="prev"
    >
      &#8249;
    </button>
    <button
      class="hero-slider__arrow hero-slider__arrow--next"
      aria-label="Next slide"
      @click="next"
    >
      &#8250;
    </button>

    <div class="hero-slider__dots">
      <button
        v-for="(slide, i) in slides"
        :key="slide.id"
        class="hero-slider__dot"
        :class="{ 'hero-slider__dot--active': i === currentIndex }"
        :aria-label="`Go to slide ${i + 1}`"
        :aria-current="i === currentIndex || undefined"
        @click="goTo(i)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useSlider, AppButton } from '@/shared'
import slide1 from '@/assets/slides/slide1.webp'
import slide2 from '@/assets/slides/slide2.webp'
import slide3 from '@/assets/slides/slide3.webp'
import slide4 from '@/assets/slides/slide4.webp'

const AUTOPLAY_INTERVAL_MS = 4000
const featured = [
  { slug: 'mini-bottle-gifts', label: 'Gifts in Mini Bottles' },
  { slug: 'art-dolls', label: 'Art Dolls' },
  { slug: 'valentines-day-gifts', label: 'Valentine’s Day Gifts' },
  { slug: 'cake-toppers', label: 'Wedding Cake Toppers' },
  { slug: 'party-favors-bulk', label: 'Party Favors' },
  { slug: 'dollhouse-miniature', label: 'Dollhouse Miniatures' },
]

const slides = [
  { id: 1, image: slide1 },
  { id: 2, image: slide2 },
  { id: 3, image: slide3 },
  { id: 4, image: slide4 },
]

const { currentIndex, next, prev, goTo, pointerPause, pointerResume, focusPause, focusResume } = useSlider(slides.length, AUTOPLAY_INTERVAL_MS)
</script>

<style scoped lang="scss">
@use '@/assets/styles/breakpoints.module' as *;

.hero-slider {
  position: relative;
  width: 100vw;
  left: 50%;
  transform: translateX(-50%);
  height: calc(100dvh - var(--header-height));
  overflow: hidden;


  &__track {
    position: relative;
    width: 100%;
    height: 100%;
  }

  &__slide {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0;
    transform: scale(1);
    transition:
      opacity 0.9s ease-in-out,
      transform 0.9s ease-in-out;

    &--active {
      opacity: 1;
      transform: scale(1.06);

      @include desktop {
        transform: scale(1.1);
      }
    }
  }

  $overlay-vertical-nudge: 20px;

  &__overlay {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: flex-start;
    padding: calc(2.5rem - $overlay-vertical-nudge) 2.5rem 0;
    gap: 1rem;
    z-index: var(--z-slider-overlay);

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(
        ellipse 110% 70% at top right,
        rgb(0 0 0 / 0.7) 0%,
        rgb(0 0 0 / 0.5) 30%,
        rgb(0 0 0 / 0.25) 60%,
        rgb(0 0 0 / 0) 100%
      );
      pointer-events: none;
      z-index: -1;
    }

    @include desktop {
      &::before {
        background: radial-gradient(
          ellipse 75% 60% at top right,
          rgb(0 0 0 / 0.65) 0%,
          rgb(0 0 0 / 0.45) 40%,
          rgb(0 0 0 / 0.2) 70%,
          rgb(0 0 0 / 0) 100%
        );
      }
    }
  }

  &__cta {
    margin-top: calc($overlay-vertical-nudge / -2);
    --color-text: var(--color-white);
  }

  &__categories {
    position: absolute;
    isolation: isolate;
    inset-inline: 1rem;
    bottom: 3.25rem;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.4rem 1rem;
    z-index: var(--z-slider-controls);

    &::before {
      position: absolute;
      inset: -2rem -1rem -3.25rem;
      z-index: -1;
      background: linear-gradient(
        to bottom,
        rgb(0 0 0 / 0) 0%,
        rgb(0 0 0 / 0.3) 34%,
        rgb(0 0 0 / 0.72) 100%
      );
      content: '';
      pointer-events: none;
    }

    a {
      color: var(--color-white);
      font-size: clamp(0.7rem, 1.15vw, 0.95rem);
      font-weight: 600;
      text-decoration: none;
      text-shadow: 0 1px 5px rgb(0 0 0 / 0.85);
      white-space: nowrap;
      transition: opacity 0.2s ease;

      &:hover,
      &:focus-visible {
        opacity: 0.75;
      }
    }

    @media (max-height: 480px) {
      display: none;
    }
  }

  &__text {
    position: relative;
    z-index: var(--z-slider-overlay);
    font-family: var(--font-brand);
    font-weight: 700;
    max-width: 12em;
    font-size: clamp(2.35rem, 6vw, 5.5rem);
    text-wrap: balance;
    color: var(--color-white);
    text-align: right;
    line-height: 1.1;

    &--sub {
      font: 400 clamp(0.95rem, 1.5vw, 1.2rem)/1.5 var(--font-display);
      max-width: 28rem;
      margin-top: -0.5rem;

      @media (max-height: 480px) {
        display: none;
      }
    }
  }

  &__arrow {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    z-index: var(--z-slider-controls);
    background: none;
    border: none;
    color: var(--color-white);
    font-size: 1.5rem;
    padding: 0.4rem 0.6rem;
    opacity: 0.7;
    transition: opacity 0.2s;

    @include tablet {
      font-size: 2.5rem;
      padding: 0.5rem 1rem;
    }

    &:hover {
      opacity: 1;
    }

    &--prev {
      left: 0.25rem;

      @include tablet {
        left: 1rem;
      }
    }

    &--next {
      right: 0.25rem;

      @include tablet {
        right: 1rem;
      }
    }
  }

  &__dots {
    position: absolute;
    bottom: 1.5rem;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 0.5rem;
    z-index: var(--z-slider-controls);
  }

  &__dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.5);
    border: none;
    transition: background-color 0.2s;

    &--active {
      background: var(--color-white);
    }
  }
}
</style>
