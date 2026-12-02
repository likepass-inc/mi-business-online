'use client'

import { FormEvent, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import KpiCards from '@/components/dashboard/KpiCards'
import DynamicAdPurchases from '@/components/dashboard/DynamicAdPurchases'
import TrafficChart from '@/components/dashboard/TrafficChart'
import KeywordAnalysis from '@/components/dashboard/KeywordAnalysis'
import ContentPopularityAnalysis from '@/components/dashboard/ContentPopularityAnalysis'
// import ConversionPath from '@/components/dashboard/ConversionPath'
// import ProductChanges from '@/components/dashboard/ProductChanges'
// import ChatWindow from '@/components/chat/ChatWindow'
import PageHeader from '@/components/ui/PageHeader'
import SectionHeader from '@/components/ui/SectionHeader'
import SegmentedControl from '@/components/ui/SegmentedControl'
import Button from '@/components/ui/Button'
import { errorBoxClass } from '@/components/ui/styles'
import {
  dashboardRangeErrorMessage,
  getDashboardPresetRange,
  getTodayJst,
  validateDashboardRange,
} from '@/lib/dateUtils'

type PresetKey = '7' | '30' | '90'
type PeriodKey = PresetKey | 'custom'

const PRESET_OPTIONS: { value: PresetKey; label: string }[] = [
  { value: '7', label: '直近7日' },
  { value: '30', label: '直近30日' },
  { value: '90', label: '直近90日' },
]

function presetKeyForRange(range: { startDate: string; endDate: string }): PeriodKey {
  const match = PRESET_OPTIONS.find((option) => {
    const preset = getDashboardPresetRange(Number(option.value))
    return preset.startDate === range.startDate && preset.endDate === range.endDate
  })
  return match ? match.value : 'custom'
}

export default function Home() {
  const initialRange = getDashboardPresetRange(30)
  const [period, setPeriod] = useState<PeriodKey>('30')
  const [dateRange, setDateRange] = useState(initialRange)
  const [draftStart, setDraftStart] = useState(initialRange.startDate)
  const [draftEnd, setDraftEnd] = useState(initialRange.endDate)
  const [rangeError, setRangeError] = useState<string | null>(null)
  const today = getTodayJst()

  const handlePeriodChange = (key: PresetKey) => {
    const range = getDashboardPresetRange(Number(key))
    setPeriod(key)
    setDateRange(range)
    setDraftStart(range.startDate)
    setDraftEnd(range.endDate)
    setRangeError(null)
  }

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    const error = validateDashboardRange(draftStart, draftEnd, today)
    if (error) {
      setRangeError(dashboardRangeErrorMessage(error))
      return
    }
    const next = { startDate: draftStart, endDate: draftEnd }
    setDateRange(next)
    setPeriod(presetKeyForRange(next))
    setRangeError(null)
  }

  return (
    <AppLayout>
      <div className="grid gap-10">
        <PageHeader
          title="数値分析"
          description="GA4 と Search Console の主要指標です。"
        >
          <SegmentedControl<PeriodKey>
            ariaLabel="集計期間"
            value={period}
            onChange={(key) => {
              if (key === 'custom') return
              handlePeriodChange(key)
            }}
            options={PRESET_OPTIONS}
          />
          <form className="flex flex-wrap items-end gap-3" onSubmit={handleSearch}>
            <label className="grid gap-1 text-sm text-ink">
              開始
              <input
                type="date"
                name="start"
                value={draftStart}
                max={today}
                onChange={(event) => setDraftStart(event.target.value)}
                className="px-3 py-2.5 border border-[#ccc] rounded-admin bg-white text-ink focus:outline-none focus:border-accent"
                required
              />
            </label>
            <label className="grid gap-1 text-sm text-ink">
              終了
              <input
                type="date"
                name="end"
                value={draftEnd}
                max={today}
                onChange={(event) => setDraftEnd(event.target.value)}
                className="px-3 py-2.5 border border-[#ccc] rounded-admin bg-white text-ink focus:outline-none focus:border-accent"
                required
              />
            </label>
            <Button type="submit">検索</Button>
          </form>
          {rangeError ? <p className={`m-0 ${errorBoxClass}`}>{rangeError}</p> : null}
          <p className="m-0 text-sm text-muted">
            期間: {dateRange.startDate} 〜 {dateRange.endDate}
          </p>
        </PageHeader>

        <KpiCards dateRange={dateRange} />

        <section className="grid gap-5">
          <SectionHeader
            title="ダイナミック広告"
            description="Logicad（utm_source=logicad）のクリック経由です。購入件数は GA4 の「購入完了」、売上は購入による収益です。Logicad 管理画面のビュースルーや購入定義とは一致しない場合があります。"
          />
          <DynamicAdPurchases dateRange={dateRange} />
        </section>

        <section className="grid gap-5">
          <SectionHeader
            title="トラフィック推移"
            description="セッションとトランザクションの日次推移です。"
          />
          <TrafficChart dateRange={dateRange} />
        </section>

        <section className="grid gap-5">
          <SectionHeader
            title="キーワード分析"
            description="Search Console のクエリとランディングページです。"
          />
          <KeywordAnalysis dateRange={dateRange} />
        </section>

        <section className="grid gap-5">
          <SectionHeader
            title="コンテンツ人気分析"
            description="記事・商品・一覧ページのクリックと表示回数です。"
          />
          <ContentPopularityAnalysis dateRange={dateRange} />
        </section>

        {/*
        <section className="grid gap-5">
          <SectionHeader
            title="コンバージョン経路"
            description="流入から購入までのステップと離脱です。"
          />
          <ConversionPath dateRange={dateRange} />
        </section>

        <section className="grid gap-5">
          <SectionHeader
            title="新商品・販売終了商品"
            description="直近の登録商品と、販売終了として検出した商品です。"
          />
          <ProductChanges newLimit={10} newDays={30} discontinuedLimit={10} />
        </section>

        <section className="grid gap-5">
          <SectionHeader
            title="AI アナリスト"
            description="期間中の数値について質問できます。"
          />
          <ChatWindow />
        </section>
        */}
      </div>
    </AppLayout>
  )
}
