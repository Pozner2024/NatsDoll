<template>
  <GalleryPage />
</template>

<script setup lang="ts">
import { useSeoMeta, useHead, useRuntimeConfig } from 'nuxt/app'
import GalleryPage from '@/pages/GalleryPage.vue'
import { DEFAULT_OG_IMAGE } from '@/shared'

definePageMeta({ name: 'gallery' })

const siteUrl = useRuntimeConfig().public.siteUrl
const title = 'Handmade Art Dolls & Miniatures Gallery — NatsDoll'
const description =
  'Explore handmade polymer clay dolls, mermaids and miniatures by Natallia Pazniak. Choose a photo to ask about a similar piece made just for you.'

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogImage: DEFAULT_OG_IMAGE,
  ogUrl: `${siteUrl}/gallery`,
  ogType: 'website',
  twitterCard: 'summary_large_image',
})
useHead({ link: [{ rel: 'canonical', href: `${siteUrl}/gallery` }] })
</script>
