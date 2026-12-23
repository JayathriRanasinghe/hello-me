// Applies the saved theme and light/dark mode before the first paint, so the page never flashes the
// wrong colours. A separate file (not inline) so the Content-Security-Policy can forbid inline scripts.
// Keep in step with src/settings/appearance.ts.
;(function () {
  try {
    var a = JSON.parse(localStorage.getItem('hello-me:appearance') || '{}')
    var dark = a.mode === 'dark' || (a.mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.dataset.theme = typeof a.theme === 'string' ? a.theme : 'sage'
    document.documentElement.dataset.mode = dark ? 'dark' : 'light'
  } catch {
    // Storage blocked: the app applies the defaults when it starts.
  }
})()
