export default defineEventHandler((event) => {
  if (event.method !== 'GET' && event.method !== 'HEAD') return
  const { pathname, search } = getRequestURL(event)
  if (/^\/(?:shop(?:\/[a-z0-9-]+)?|product\/[a-z0-9-]+|gallery)\/+$/i.test(pathname)) {
    return sendRedirect(event, pathname.replace(/\/+$/, '') + search, 308)
  }
})
