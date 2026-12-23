/** iPhone/iPad Safari, not opened from the Home Screen: the case where Safari clears site data after 7 idle days. */
export function atRiskOfEviction(nav: Navigator = navigator, standaloneQuery?: boolean): boolean {
  const ios =
    /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)
  const standalone =
    standaloneQuery ??
    ((nav as Navigator & { standalone?: boolean }).standalone === true ||
      (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches))
  return ios && !standalone
}
