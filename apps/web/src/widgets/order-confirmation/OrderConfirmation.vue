<template>
  <div class="order-confirmation">
    <div
      v-if="loading"
      class="order-confirmation__loading"
    >
      Loading…
    </div>

    <div
      v-else-if="error"
      class="order-confirmation__error"
    >
      {{ error }}
    </div>

    <template v-else-if="order">
      <div class="order-confirmation__header">
        <h1 class="order-confirmation__title">
          Order placed!
        </h1>
        <p class="order-confirmation__subtitle">
          {{ subtitle }}
        </p>
        <p class="order-confirmation__id">
          Order #{{ order.orderNumber }}
        </p>
        <p
          v-if="order.isGuestAccount"
          class="order-confirmation__guest-note"
        >
          We've created an account for you to track this order — no password was set.
          To sign in later, use "Forgot password" on the sign-in form with this email.
        </p>
      </div>

      <div class="order-confirmation__layout">
        <section class="order-confirmation__items">
          <h2 class="order-confirmation__section-title">
            Items
          </h2>
          <ul class="order-confirmation__list">
            <li
              v-for="item in order.items"
              :key="item.id"
              class="order-confirmation__item"
            >
              <img
                v-if="item.productImage"
                :src="item.productImage"
                :alt="item.productName"
                class="order-confirmation__item-image"
              >
              <div class="order-confirmation__item-info">
                <RouterLink
                  :to="`/product/${item.productSlug}`"
                  class="order-confirmation__item-name"
                >
                  {{ item.productName }}
                </RouterLink>
                <p
                  v-if="item.message"
                  class="order-confirmation__item-message"
                >
                  "{{ item.message }}"
                </p>
              </div>
              <div class="order-confirmation__item-price-group">
                <span
                  v-if="item.originalPrice"
                  class="order-confirmation__item-subtotal-original"
                >{{ formatPrice(item.originalPrice * item.quantity) }}</span>
                <span class="order-confirmation__item-subtotal">{{ formatPrice(item.subtotal) }}</span>
              </div>
            </li>
          </ul>
        </section>

        <aside class="order-confirmation__summary">
          <h2 class="order-confirmation__section-title">
            Summary
          </h2>
          <p class="order-confirmation__summary-row">
            <span>Status</span>
            <span class="order-confirmation__status">{{ order.status }}</span>
          </p>
          <p class="order-confirmation__summary-row">
            <span>Subtotal</span>
            <span>{{ formatPrice(order.totalAmount - order.shippingCost) }}</span>
          </p>
          <p class="order-confirmation__summary-row">
            <span>Shipping</span>
            <span>{{ formatPrice(order.shippingCost) }}</span>
          </p>
          <p class="order-confirmation__summary-row order-confirmation__summary-row--total">
            <span>Total</span>
            <span>{{ formatPrice(order.totalAmount) }}</span>
          </p>

          <h2 class="order-confirmation__section-title order-confirmation__section-title--mt">
            Shipping to
          </h2>
          <address class="order-confirmation__address">
            <span>{{ order.shippingAddress.fullName }}</span>
            <span>{{ order.shippingAddress.line1 }}</span>
            <span v-if="order.shippingAddress.line2">{{ order.shippingAddress.line2 }}</span>
            <span>{{ order.shippingAddress.city }}, {{ order.shippingAddress.postalCode }}</span>
            <span>{{ order.shippingAddress.country }}</span>
          </address>
        </aside>
      </div>

      <section
        v-if="order.status === 'PENDING'"
        class="order-confirmation__payment"
      >
        <h2 class="order-confirmation__section-title">
          Payment
        </h2>
        <p
          v-if="claimed"
          class="order-confirmation__payment-pending"
        >
          Payment received and is being verified. We'll confirm it shortly.
        </p>
        <p
          v-else-if="returnedFromPayment"
          class="order-confirmation__payment-pending"
        >
          <template v-if="pollExhausted">
            Payment received — confirmation is taking longer than usual. We'll update your order shortly, check My orders later.
          </template>
          <template v-else>
            <span
              class="order-confirmation__spinner"
              aria-hidden="true"
            />
            Confirming your payment…
          </template>
        </p>
        <WooPayButton
          v-else-if="externalMode"
          :order-id="order.id"
        />
        <PaypalPayment
          v-else
          :order-id="order.id"
          :order-number="order.orderNumber"
          :amount-usd="order.totalAmount"
          @paid="onPaid"
          @claimed="onClaimed"
        />
      </section>

      <div class="order-confirmation__actions">
        <AppButton
          :to="{ name: 'account-purchases' }"
          class="order-confirmation__action"
        >
          My orders
        </AppButton>
        <AppButton
          to="/shop"
          class="order-confirmation__action"
        >
          Continue shopping
        </AppButton>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { trackShopEvent, AppButton, formatPrice } from '@/shared'
import { useOrderStore } from '@/entities/order'
import { PaypalPayment, fetchPaymentConfig, type PaymentConfig } from '@/features/paypal-payment'
import { WooPayButton } from '@/features/woo-payment'

const POLL_INTERVAL_MS = 3000
const POLL_MAX_ATTEMPTS = 40

const props = defineProps<{ orderId: string }>()

const route = useRoute()
const orderStore = useOrderStore()
const order = computed(() => orderStore.currentOrder)
const loading = computed(() => orderStore.loading)
const error = computed(() => orderStore.error)
// Источник истины — персистентный order.paymentClaimed (иначе при заходе на ещё
// PENDING заказ без ?claimed=1 — из «My orders» или после reload — снова покажется
// кнопка оплаты и пройдёт повторное списание). Query и локальный ref дают лишь
// мгновенную обратную связь до перезагрузки заказа.
const locallyClaimed = ref(route.query.claimed === '1')
const claimed = computed(() => locallyClaimed.value || order.value?.paymentClaimed === true)

const paymentConfig = ref<PaymentConfig | null>(null)
const externalMode = computed(() => paymentConfig.value?.external === true)
const returnedFromPayment = route.query.paid === '1'
const pollExhausted = ref(false)
let pollTimer: ReturnType<typeof setInterval> | null = null
let pollAttempts = 0

const subtitle = computed(() => {
  if (order.value?.status !== 'PENDING') return "Thank you for your order. It's already on its way to you."
  if (returnedFromPayment || claimed.value) return 'Payment is being processed…'
  return 'Almost there — complete your payment below.'
})

function stopPolling(): void {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function startPolling(): void {
  if (pollTimer) return
  pollTimer = setInterval(async () => {
    pollAttempts += 1
    await orderStore.loadOrder(props.orderId)
    if (order.value?.status !== 'PENDING') {
      stopPolling()
      return
    }
    if (pollAttempts >= POLL_MAX_ATTEMPTS) {
      pollExhausted.value = true
      stopPolling()
    }
  }, POLL_INTERVAL_MS)
}

// Only count a server-confirmed payment for this order, never a return URL alone.
watch(order, (value) => {
  if (value?.id !== props.orderId || value.status !== 'PAID') return
  const key = `purchase-tracked:${value.id}`
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    // Storage can be disabled.
  }
  trackShopEvent('purchase')
})

onUnmounted(stopPolling)

onMounted(async () => {
  await orderStore.loadOrder(props.orderId)
  try {
    paymentConfig.value = await fetchPaymentConfig()
  } catch {
    paymentConfig.value = null
  }
  if (returnedFromPayment && order.value?.status === 'PENDING') startPolling()
})

async function onPaid() {
  await orderStore.loadOrder(props.orderId)
}

function onClaimed() {
  locallyClaimed.value = true
}
</script>

<style scoped lang="scss">
@use '@/assets/styles/breakpoints.module' as *;

.order-confirmation {
  padding: 1.5rem 1rem 3rem;
  max-width: 1100px;
  margin: 0 auto;

  @include tablet {
    padding: 2rem;
  }

  &__loading,
  &__error {
    text-align: center;
    padding: 3rem;
    color: var(--color-text-muted);
  }

  &__header {
    text-align: center;
    margin-bottom: 2rem;
  }

  &__title {
    font-size: 1.75rem;
    font-weight: 600;
    color: var(--color-text);
    margin-bottom: 0.5rem;
  }

  &__subtitle {
    color: var(--color-text-muted);
    margin-bottom: 0.25rem;
  }

  &__id {
    font-size: var(--fs-sm);
    color: var(--color-text-muted);
  }

  &__guest-note {
    max-width: 480px;
    margin: 0.75rem auto 0;
    font-size: var(--fs-sm);
    color: var(--color-text-muted);
  }

  &__layout {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;

    @include tablet {
      flex-direction: row;
      align-items: flex-start;
    }
  }

  &__items {
    flex: 1;
  }

  &__section-title {
    font-size: 1rem;
    font-weight: 600;
    margin-bottom: 0.75rem;

    &--mt {
      margin-top: 1.25rem;
    }
  }

  &__list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  &__item {
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
  }

  &__item-image {
    width: 60px;
    height: 60px;
    object-fit: cover;
    border-radius: 4px;
    flex-shrink: 0;
  }

  &__item-info {
    flex: 1;
    min-width: 0;
  }

  &__item-name {
    font-weight: 500;
    color: var(--color-text);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  &__item-message {
    font-size: var(--fs-sm);
    color: var(--color-text-muted);
    font-style: italic;
    margin: 0.2rem 0 0;
  }

  &__item-price-group {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    flex-shrink: 0;
    gap: 1px;
  }

  &__item-subtotal-original {
    font-size: var(--fs-xs);
    color: var(--color-text-muted);
    text-decoration: line-through;
  }

  &__item-subtotal {
    font-weight: 600;
    flex-shrink: 0;
  }

  &__summary {
    background: rgb(var(--btn-gradient-light) / 0.4);
    padding: 1rem;
    border-radius: 6px;

    @include tablet {
      width: 280px;
      flex-shrink: 0;
    }
  }

  &__summary-row {
    display: flex;
    justify-content: space-between;
    padding: 0.4rem 0;
    color: var(--color-text-muted);
    margin: 0;

    &--total {
      font-weight: 700;
      color: var(--color-text);
      border-top: 1px solid var(--color-border);
      margin-top: 0.5rem;
      padding-top: 0.75rem;
    }
  }

  &__status {
    font-weight: 500;
    color: var(--color-text);
    text-transform: lowercase;
  }

  &__address {
    font-style: normal;
    font-size: var(--fs-sm);
    color: var(--color-text-muted);
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    line-height: 1.5;
  }

  &__payment {
    margin-top: 1.5rem;
    padding: 1rem;
    border: 1px solid var(--color-border);
    border-radius: 6px;
  }

  &__payment-pending {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--color-text-muted);
    margin: 0;
  }

  &__spinner {
    width: 1rem;
    height: 1rem;
    border: 2px solid var(--color-border);
    border-top-color: var(--color-text-muted);
    border-radius: 50%;
    flex-shrink: 0;
    animation: order-confirmation-spin 0.8s linear infinite;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-top: 2rem;
  }

  &__action {
    --btn-font-size: var(--fs-sm);
  }
}

@keyframes order-confirmation-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
