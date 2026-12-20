import { defineStore } from 'pinia'
import { ref, readonly } from 'vue'
import { trackShopEvent } from '@/shared'
import { sendContactMessage } from './contactApi'

type GalleryRequest = { collection: string; position: number; imageUrl: string } | { collection?: undefined }

type SubmitStatus = 'idle' | 'loading' | 'success' | 'error'

const SUCCESS_CLOSE_DELAY_MS = 2000

export const useContactModal = defineStore('contact-modal', () => {
  const galleryRequest = ref<GalleryRequest | null>(null)
  const isOpen = ref(false)
  const submitStatus = ref<SubmitStatus>('idle')
  const errorMessage = ref('')
  let session = 0
  let closeTimerId: ReturnType<typeof setTimeout> | null = null

  function clearCloseTimer() {
    if (closeTimerId !== null) {
      clearTimeout(closeTimerId)
      closeTimerId = null
    }
  }

  function open() {
    session++
    clearCloseTimer()
    galleryRequest.value = null
    isOpen.value = true
    submitStatus.value = 'idle'
    errorMessage.value = ''
  }

  function requestCustomPiece(reference: GalleryRequest = {}) {
    open()
    galleryRequest.value = reference
    trackShopEvent('gallery-request')
  }

  function close() {
    session++
    clearCloseTimer()
    isOpen.value = false
    galleryRequest.value = null
    submitStatus.value = 'idle'
    errorMessage.value = ''
  }

  async function submit(data: { name: string; email: string; message: string }) {
    if (submitStatus.value === 'loading') return
    const submittingSession = session
    submitStatus.value = 'loading'
    errorMessage.value = ''
    try {
      const request = galleryRequest.value
      const reference = request?.collection
        ? `Custom order request — ${request.collection}, photo ${request.position}\n${request.imageUrl}`
        : 'Custom order request from the gallery'
      await sendContactMessage(request ? { ...data, message: `${reference}\n\n${data.message}` } : data)
      if (request) trackShopEvent('gallery-message-sent')
      if (submittingSession !== session) return
      submitStatus.value = 'success'
      closeTimerId = setTimeout(close, SUCCESS_CLOSE_DELAY_MS)
    } catch (err) {
      if (submittingSession !== session) return
      errorMessage.value = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      submitStatus.value = 'error'
    }
  }

  return {
    isOpen: readonly(isOpen),
    submitStatus: readonly(submitStatus),
    errorMessage: readonly(errorMessage),
    galleryRequest: readonly(galleryRequest),
    requestCustomPiece,
    open,
    close,
    submit,
  }
})
