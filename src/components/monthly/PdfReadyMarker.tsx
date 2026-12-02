'use client'

import { useEffect } from 'react'

const CHART_WAIT_MS = 8000

export default function PdfReadyMarker() {
  useEffect(() => {
    let cancelled = false

    async function markReady() {
      if (document.fonts?.ready) {
        await document.fonts.ready
      }

      const deadline = Date.now() + CHART_WAIT_MS
      while (!cancelled && Date.now() < deadline) {
        const expectCharts = document.querySelector('[data-has-charts="true"]')
        const surfaces = Array.from(document.querySelectorAll('.recharts-surface'))
        const pending = surfaces.some((el) => el.getBoundingClientRect().width < 8)
        if (!expectCharts || (surfaces.length > 0 && !pending)) break
        await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)))
      }

      if (!cancelled) {
        document.documentElement.setAttribute('data-pdf-ready', 'true')
      }
    }

    void markReady()
    return () => {
      cancelled = true
    }
  }, [])

  return null
}
