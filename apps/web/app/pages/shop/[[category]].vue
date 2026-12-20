<template>
  <ShopPage />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useSeoMeta, useHead, useRuntimeConfig } from 'nuxt/app'
import ShopPage from '@/pages/ShopPage.vue'
import { categorySeo, useCategoryStore } from '@/entities/category'
import { breadcrumbScript, DEFAULT_OG_IMAGE } from '@/shared'

definePageMeta({ name: 'shop' })

const siteUrl = useRuntimeConfig().public.siteUrl
const route = useRoute()
const categoryStore = useCategoryStore()

const slug = computed(() => typeof route.params.category === 'string' ? route.params.category : undefined)
const copy = computed(() => categorySeo(
  slug.value, categoryStore.categories.find((c) => c.slug === slug.value)?.name,
))
const title = computed(() =>
  `${copy.value.title}${page.value ? ' – Page ' + page.value : ''} — NatsDoll`,
)
const description = computed(() => copy.value.description)
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value > 1 ? value : null
})
const canonical = computed(() =>
  page.value ? `${siteUrl}${route.path}?page=${page.value}` : `${siteUrl}${route.path}`,
)

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogImage: DEFAULT_OG_IMAGE,
  ogUrl: canonical,
  ogType: 'website',
  twitterCard: 'summary_large_image',
})
useHead(() => ({
  link: [{ rel: 'canonical', href: canonical.value }],
  script: slug.value ? [breadcrumbScript([
    { name: 'The Shop', url: `${siteUrl}/shop` },
    { name: copy.value.heading, url: `${siteUrl}/shop/${slug.value}` },
  ])] : [],
}))
</script>
