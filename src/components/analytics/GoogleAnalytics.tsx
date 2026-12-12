import { useEffect } from 'react'

const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim()

/** Loads GA4 only when a real measurement ID is configured. */
export default function GoogleAnalytics() {
  useEffect(() => {
    if (!measurementId || !/^G-[A-Z0-9]+$/i.test(measurementId)) return
    const existing = document.querySelector(`script[data-ga="${measurementId}"]`)
    if (existing) return

    const loader = document.createElement('script')
    loader.async = true
    loader.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
    loader.dataset.ga = measurementId
    document.head.appendChild(loader)

    const config = document.createElement('script')
    config.dataset.ga = measurementId
    config.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(measurementId)});`
    document.head.appendChild(config)
  }, [])

  return null
}
