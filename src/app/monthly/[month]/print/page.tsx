import { notFound } from 'next/navigation'
import PdfReadyMarker from '@/components/monthly/PdfReadyMarker'
import MonthlySectionCharts from '@/components/monthly/MonthlySectionCharts'
import MarkdownDocument from '@/components/ui/MarkdownDocument'
import { getMonthlyCharts, getMonthlyReport, getMonthlySection, isValidMonthKey } from '@/lib/monthlyReports'
import './print.css'

interface PageProps {
  params: { month: string }
}

export default function MonthlyReportPrintPage({ params }: PageProps) {
  if (!isValidMonthKey(params.month)) notFound()
  const report = getMonthlyReport(params.month)
  if (!report) notFound()

  const charts = getMonthlyCharts(params.month)
  const { meta, sections } = report
  const sources = meta.sources?.join('、') || 'Google Search Console、GA4'
  const yoy =
    meta.yoyPeriodStart && meta.yoyPeriodEnd
      ? `前年同期 ${meta.yoyPeriodStart}〜${meta.yoyPeriodEnd}。`
      : ''

  return (
    <article className="monthly-print" data-has-charts={charts ? 'true' : 'false'}>
      <header className="monthly-print-header">
        <h1>{meta.label} 月次レポート</h1>
        <p>
          分析期間 {meta.periodStart}〜{meta.periodEnd}。{yoy}
        </p>
        <p>データソースは {sources} です。</p>
      </header>

      {sections.map((section) => {
        const content = getMonthlySection(params.month, section.id)
        if (!content) return null
        return (
          <section key={section.id} className="monthly-print-section">
            <h2>{section.title}</h2>
            <p className="monthly-print-lead">{section.description}</p>
            <MonthlySectionCharts sectionId={section.id} charts={charts} />
            <MarkdownDocument markdown={content.markdown} />
          </section>
        )
      })}

      <PdfReadyMarker />
    </article>
  )
}
