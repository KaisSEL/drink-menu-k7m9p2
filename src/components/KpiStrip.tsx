import { AlertTriangle, CheckCircle2, Coins, Scale, TrendingUp } from 'lucide-react';
import type { BreakEvenResult, MenuMetrics, WeightedAveragesResult } from '../lib/calculations';

interface KpiStripProps {
  activeMetricsList: MenuMetrics[];
  totalMenuCount: number;
  weighted: WeightedAveragesResult;
  breakEven: BreakEvenResult;
  estimatedCount: number;
  includeHiddenCosts: boolean;
  onJumpToEstimated: () => void;
}

export function KpiStrip({
  activeMetricsList,
  totalMenuCount,
  weighted,
  breakEven,
  estimatedCount,
  includeHiddenCosts,
  onJumpToEstimated,
}: KpiStripProps) {
  const activeCount = activeMetricsList.length;
  const pausedCount = Math.max(0, totalMenuCount - activeCount);
  const profitableCount = activeMetricsList.filter((m) => m.activeNetProfit > 0).length;
  const losingCount = activeCount - profitableCount;

  const avgBaselineProfit = weighted.avgBaselineProfit;
  const avgRealProfit = weighted.avgRealProfit;
  const activeAvgProfit = weighted.avgActiveProfit;

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
      {/* Card 1: Menu Status */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">เมนูที่เปิดขายจริง</span>
          <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2 tabular-nums">
          <span className="text-2xl font-bold text-slate-900">
            {activeCount}
            <span className="text-base font-medium text-slate-400"> / {totalMenuCount}</span>
          </span>
          <span className="text-xs text-slate-500">เมนู (16 &amp; 20 oz)</span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
          {activeCount === 0 ? (
            <span className="font-semibold text-amber-700">
              ยังไม่ได้เปิดขาย — กดเปิดสวิตช์ที่ตาราง
            </span>
          ) : (
            <>
              <span className="font-medium text-emerald-700">กำไร {profitableCount} เมนู</span>
              {pausedCount > 0 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  พักไว้ {pausedCount}
                </span>
              )}
              {losingCount > 0 && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-700">
                  ขาดทุน {losingCount}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Card 2: Average Net Profit */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            กำไรสุทธิเฉลี่ย/แก้ว ({includeHiddenCosts ? 'รวมต้นทุนแฝง' : 'ฐานเดิม'})
          </span>
          <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
            <TrendingUp className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
          <span
            className={`text-2xl font-bold ${
              activeAvgProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {activeAvgProfit >= 0 ? '+' : ''}
            {activeAvgProfit.toFixed(2)} ฿
          </span>
          <span className="text-xs text-slate-400">/ แก้ว</span>
        </div>
        <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
          ฐานเดิม +{avgBaselineProfit.toFixed(2)} ฿ · หลังหักแฝง{' '}
          <span className={avgRealProfit >= 0 ? 'text-slate-700' : 'text-rose-600 font-semibold'}>
            {avgRealProfit >= 0 ? '+' : ''}
            {avgRealProfit.toFixed(2)} ฿
          </span>
        </p>
      </div>

      {/* Card 3: Break-even */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">จุดคุ้มทุนอุปกรณ์เริ่มต้น</span>
          <span className="rounded-lg bg-indigo-50 p-1.5 text-indigo-600">
            <Scale className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2 tabular-nums">
          {breakEven.isProfitable ? (
            <>
              <span className="text-2xl font-bold text-slate-900">
                {breakEven.breakEvenCups.toLocaleString()}
              </span>
              <span className="text-xs text-slate-500">
                แก้ว (~{breakEven.breakEvenDays} วัน)
              </span>
            </>
          ) : (
            <span className="text-lg font-bold text-rose-600">ขาดทุน — ไม่คุ้มทุน</span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
          งบลงทุนรวม ฿{breakEven.totalCapex.toLocaleString()}
        </p>
      </div>

      {/* Card 4: Estimated Items Alert */}
      <button
        type="button"
        onClick={onJumpToEstimated}
        className={`rounded-2xl border p-4 text-left shadow-xs transition ${
          estimatedCount > 0
            ? 'border-amber-200 bg-amber-50/70 hover:bg-amber-50'
            : 'border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700">สถานะราคาซื้อจริง</span>
          <span
            className={`rounded-lg p-1.5 ${
              estimatedCount > 0
                ? 'bg-amber-100 text-amber-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {estimatedCount > 0 ? (
              <AlertTriangle className="h-4 w-4" />
            ) : (
              <Coins className="h-4 w-4" />
            )}
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2 tabular-nums">
          <span
            className={`text-2xl font-bold ${
              estimatedCount > 0 ? 'text-amber-800' : 'text-emerald-800'
            }`}
          >
            {estimatedCount}
          </span>
          <span className="text-xs text-slate-600">
            {estimatedCount > 0 ? 'รายการยังเป็นค่าประมาณการ' : 'ยืนยันราคาจริงครบแล้ว!'}
          </span>
        </div>
        <p className="mt-1.5 text-xs font-medium text-amber-800 underline decoration-amber-300 underline-offset-2">
          {estimatedCount > 0
            ? 'คลิกเพื่อไปกรอกราคาจริง →'
            : 'คลิกเพื่อดูรายการวัตถุดิบและแพ็กเกจ →'}
        </p>
      </button>
    </section>
  );
}
