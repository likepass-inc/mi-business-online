import { NextRequest, NextResponse } from 'next/server'
import { getMonthlyReport, isValidMonthKey } from '@/lib/monthlyReports'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const PDF_VIEWPORT = { width: 1046, height: 794 }

function loopbackOrigin(request: NextRequest): string {
  const port = process.env.PORT
  if (port) return `http://127.0.0.1:${port}`
  const host = request.headers.get('host') || '127.0.0.1:3000'
  const requestPort = host.includes(':') ? host.split(':').pop() : '3000'
  return `http://127.0.0.1:${requestPort || '3000'}`
}

function contentDisposition(monthKey: string): string {
  const ascii = `monthly-report-${monthKey}.pdf`
  const utf8 = encodeURIComponent(`月次レポート_${monthKey}.pdf`)
  return `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`
}

function cookiesForOrigin(header: string, origin: string) {
  return header.split(';').flatMap((part) => {
    const trimmed = part.trim()
    const eq = trimmed.indexOf('=')
    if (eq <= 0) return []
    const name = trimmed.slice(0, eq).trim()
    const value = trimmed.slice(eq + 1).trim()
    if (!name || !value) return []
    return [{ name, value, url: origin }]
  })
}

export async function GET(
  request: NextRequest,
  { params }: { params: { month: string } }
) {
  const month = params.month
  if (!isValidMonthKey(month) || !getMonthlyReport(month)) {
    return NextResponse.json({ error: 'レポートが見つかりません' }, { status: 404 })
  }

  const origin = loopbackOrigin(request)
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  })

  try {
    const context = await browser.newContext({ viewport: PDF_VIEWPORT })
    const cookies = cookiesForOrigin(request.headers.get('cookie') || '', origin)
    if (cookies.length > 0) {
      await context.addCookies(cookies)
    }

    const page = await context.newPage()
    await page.emulateMedia({ media: 'print' })
    const response = await page.goto(`${origin}/monthly/${month}/print`, {
      waitUntil: 'load',
      timeout: 45_000,
    })
    if (!response || response.status() >= 400) {
      return NextResponse.json({ error: 'PDFの作成に失敗しました' }, { status: 500 })
    }

    await page.waitForFunction(
      () => document.documentElement.getAttribute('data-pdf-ready') === 'true',
      { timeout: 20_000 }
    )

    const pdf = await page.pdf({
      format: 'A4',
      landscape: true,
      printBackground: true,
      preferCSSPageSize: true,
    })

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': contentDisposition(month),
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error(
      'monthly pdf failed',
      error instanceof Error ? error.message : String(error)
    )
    return NextResponse.json({ error: 'PDFの作成に失敗しました' }, { status: 500 })
  } finally {
    await browser.close()
  }
}
