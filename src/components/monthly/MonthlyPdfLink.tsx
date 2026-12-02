import { linkClass } from '@/components/ui/styles'

export default function MonthlyPdfLink({ monthKey }: { monthKey: string }) {
  return (
    <a href={`/api/monthly/${monthKey}/pdf`} className={`text-sm ${linkClass}`}>
      PDFをダウンロード
    </a>
  )
}
