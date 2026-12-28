import { Fragment } from 'react';
import {
  CheckCircle2,
  Circle,
  Download,
  FileSpreadsheet,
  Printer,
  Rocket,
  TrendingUp,
} from 'lucide-react';
import { MENU_CATEGORY_META, MENU_CATEGORY_ORDER } from '../data/categories';
import { LAUNCH_CHECKLIST_ITEMS } from '../data/presets';
import type { Launch30DayResult, MenuMetrics } from '../lib/calculations';
import { buildMenuCsv, downloadCsv } from '../lib/exporters';
import type { ComboSet, StoreSettings } from '../types/costing';

interface LaunchExportTabProps {
  metricsList: MenuMetrics[];
  combos: ComboSet[];
  settings: StoreSettings;
  includeHiddenCosts: boolean;
  launchProjection: Launch30DayResult;
  checklist: Record<string, boolean>;
  onToggleChecklist: (id: string) => void;
  onExportJson: () => void;
  onNotify: (msg: string) => void;
}

export function LaunchExportTab({
  metricsList,
  combos,
  settings,
  includeHiddenCosts,
  launchProjection,
  checklist,
  onToggleChecklist,
  onExportJson,
  onNotify,
}: LaunchExportTabProps) {
  const completedCount = LAUNCH_CHECKLIST_ITEMS.filter((item) => checklist[item.id]).length;
  const progressPct = Math.round((completedCount / LAUNCH_CHECKLIST_ITEMS.length) * 100);

  const handleDownloadCsv = () => {
    const csv = buildMenuCsv(metricsList, combos, settings, includeHiddenCosts);
    downloadCsv(csv, `grabfood-menu-cost-${new Date().toISOString().slice(0, 10)}.csv`);
    onNotify('ดาวน์โหลดไฟล์ CSV (Excel ภาษาไทย) เรียบร้อยแล้ว');
  };

  return (
    <div className="space-y-6">
      {/* Export & Print Action Center */}
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-indigo-50/40 p-5 shadow-xs print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-emerald-600 p-2.5 text-white">
              <Rocket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                แผนเปิดร้าน 30 วันแรก · เช็กลิสต์เตรียมเปิด · ส่งออกไฟล์ทำงาน
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                จำลองกระแสเงินสดช่วงเปิดตัว (หักเครดิตแอดฟรี ฿{launchProjection.totalCreditUsed.toFixed(0)} ก่อน)
                พร้อมส่งออกไฟล์ Excel/CSV และพิมพ์ใบสูตรชงหน้าบาร์ 20 oz
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              <FileSpreadsheet className="h-4 w-4" />
              ดาวน์โหลด Excel / CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              พิมพ์ใบสูตรชงหน้าบาร์ (PDF)
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              สำรอง JSON
            </button>
          </div>
        </div>
      </section>

      {/* 30-Day Launch Projection */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-emerald-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              ประมาณการยอดขายและกำไรสุทธิ 30 วันแรก (อิงค่าตั้ง GrabAds + Sales Mix ปัจจุบัน)
            </h3>
            <p className="text-xs text-slate-500">
              จำลองการเติบโตแบบค่อยเป็นค่อยไป: สัปดาห์ที่ 1 ออเดอร์เริ่มจากแอด + ใช้เครดิตฟรี แล้วลูกค้าซ้ำค่อยๆ โตในสัปดาห์ 2–4
            </p>
          </div>
        </div>

        {/* 4 Summary KPIs */}
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 tabular-nums">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <div className="text-[11px] text-slate-500">ยอดขายรวม 30 วัน</div>
            <div className="mt-1 text-xl font-bold text-slate-900">
              ฿{Math.round(launchProjection.totalRevenue).toLocaleString()}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500">
              {launchProjection.totalOrders.toLocaleString()} บิล · ~
              {Math.round(launchProjection.totalCups).toLocaleString()} แก้ว
            </div>
          </div>

          <div className="rounded-xl bg-amber-50/70 p-3.5">
            <div className="text-[11px] text-amber-800">ค่าแอดจ่ายจริง (หักเครดิตฟรี)</div>
            <div className="mt-1 text-xl font-bold text-amber-800">
              ฿{Math.round(launchProjection.totalCashAdSpend).toLocaleString()}
            </div>
            <div className="mt-0.5 text-[10px] text-amber-700">
              ใช้เครดิตฟรี ฿{Math.round(launchProjection.totalCreditUsed).toLocaleString()} (จากยอดแอดรวม ฿
              {Math.round(launchProjection.totalGrossAdSpend).toLocaleString()})
            </div>
          </div>

          <div
            className={`rounded-xl p-3.5 ${
              launchProjection.totalNetProfit >= 0 ? 'bg-emerald-50/80' : 'bg-rose-50'
            }`}
          >
            <div className="text-[11px] text-slate-600">กำไรสุทธิเงินสด 30 วัน</div>
            <div
              className={`mt-1 text-xl font-bold ${
                launchProjection.totalNetProfit >= 0 ? 'text-emerald-800' : 'text-rose-700'
              }`}
            >
              {launchProjection.totalNetProfit >= 0 ? '+' : ''}฿
              {Math.round(launchProjection.totalNetProfit).toLocaleString()}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500">
              หลังหัก GP, ต้นทุนแก้ว และค่าแอดเงินสด
            </div>
          </div>

          <div className="rounded-xl bg-indigo-50/70 p-3.5">
            <div className="text-[11px] text-indigo-800">ความคืบหน้าคืนทุนอุปกรณ์</div>
            <div className="mt-1 text-xl font-bold text-indigo-800">
              {Math.min(999, Math.round(launchProjection.recoveredCapexPct))}%
            </div>
            <div className="mt-0.5 text-[10px] text-indigo-700">
              {launchProjection.breaksEvenWithin30Days
                ? '✓ คืนทุนอุปกรณ์ได้ภายใน 30 วัน!'
                : `งบลงทุน ฿${launchProjection.totalCapex.toLocaleString()}`}
            </div>
          </div>
        </div>

        {/* Weekly Breakdown Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2.5">ช่วงเวลา</th>
                <th className="px-3 py-2.5 text-center">แอด/วัน</th>
                <th className="px-3 py-2.5 text-center">ประจำ/วัน</th>
                <th className="px-3 py-2.5 text-right">ยอดขาย (฿)</th>
                <th className="px-3 py-2.5 text-right">เครดิตฟรีใช้ (฿)</th>
                <th className="px-3 py-2.5 text-right">จ่ายแอดจริง (฿)</th>
                <th className="px-3 py-2.5 text-right">กำไรสุทธิ (฿)</th>
                <th className="px-3 py-2.5 text-right">กำไรสะสม (฿)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {launchProjection.weeks.map((w) => (
                <tr key={w.weekNumber} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-semibold text-slate-900">
                    {w.label}{' '}
                    <span className="font-normal text-slate-400">({w.days} วัน)</span>
                  </td>
                  <td className="px-3 py-2.5 text-center text-slate-700">{w.adOrdersPerDay}</td>
                  <td className="px-3 py-2.5 text-center text-emerald-700 font-medium">
                    {w.organicOrdersPerDay}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-700">
                    {Math.round(w.revenue).toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right text-indigo-700">
                    {w.creditUsed > 0 ? `-${Math.round(w.creditUsed).toLocaleString()}` : '0'}
                  </td>
                  <td className="px-3 py-2.5 text-right text-amber-700">
                    {Math.round(w.cashAdSpend).toLocaleString()}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-bold ${
                      w.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {w.netProfit >= 0 ? '+' : ''}
                    {Math.round(w.netProfit).toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                    {w.cumulativeNetProfit >= 0 ? '+' : ''}
                    {Math.round(w.cumulativeNetProfit).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pre-Launch Interactive Checklist */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              เช็กลิสต์ก่อนกดเปิดร้านและยิงแอดบน GrabMerchant
            </h3>
            <p className="text-xs text-slate-500">
              ติ๊กติดตามความคืบหน้าได้ทันที (บันทึกอัตโนมัติในเบราว์เซอร์)
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 tabular-nums">
            เสร็จแล้ว {completedCount}/{LAUNCH_CHECKLIST_ITEMS.length} ({progressPct}%)
          </span>
        </div>

        <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="space-y-2">
          {LAUNCH_CHECKLIST_ITEMS.map((item) => {
            const done = Boolean(checklist[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleChecklist(item.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                  done
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                )}
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-bold ${
                        done ? 'text-emerald-900 line-through' : 'text-slate-900'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {item.phase}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Print-Only Kitchen Bar Recipe & Menu Sheet */}
      <section className="hidden print:block">
        <h1 className="text-lg font-bold text-slate-900">
          ใบสูตรชงหน้าบาร์ (แก้ว 16 &amp; 20 oz) และราคาขาย GrabFood
        </h1>
        <p className="mb-3 text-xs text-slate-600">
          GP {settings.gpPercent}% + VAT {settings.vatOnGpPercent}% · สร้างจาก GrabFood Drink Cost Studio
        </p>
        <table className="w-full border-collapse border border-slate-300 text-left text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1.5">เมนู (ขนาดแก้ว)</th>
              <th className="border border-slate-300 px-2 py-1.5">สูตรชงมาตรฐาน</th>
              <th className="border border-slate-300 px-2 py-1.5 text-right">ราคา Grab</th>
              <th className="border border-slate-300 px-2 py-1.5 text-right">ต้นทุนรวม</th>
              <th className="border border-slate-300 px-2 py-1.5 text-right">กำไรจริง</th>
            </tr>
          </thead>
          <tbody>
            {MENU_CATEGORY_ORDER.map((cat) => {
              const items = metricsList.filter(
                (m) => m.menu.active !== false && m.menu.category === cat
              );
              if (items.length === 0) return null;
              const meta = MENU_CATEGORY_META[cat];
              return (
                <Fragment key={`print-cat-${cat}`}>
                  <tr className="bg-slate-200 font-bold">
                    <td colSpan={5} className="border border-slate-300 px-2 py-1 text-slate-900">
                      {meta.emoji} {meta.label} ({items.length} เมนู)
                    </td>
                  </tr>
                  {items.map((m) => (
                    <tr key={m.menu.id}>
                      <td className="border border-slate-300 px-2 py-1.5 font-semibold">
                        <span className="mr-1 inline-block rounded border border-slate-400 px-1 text-[10px] font-bold">
                          {(m.menu.cupSize ?? '20oz') === '16oz' ? '16 oz' : '20 oz'}
                        </span>
                        {m.menu.name}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5">
                        <div>
                          {[
                            m.menu.waterNote ?? '',
                            ...m.lineCosts.map(
                              (lc) =>
                                `${lc.ingredientName} ${lc.line.amount}${
                                  lc.line.unit === 'tbsp'
                                    ? 'ชต.'
                                    : lc.line.unit === 'ml'
                                      ? 'ml'
                                      : lc.line.unit === 'piece'
                                        ? 'ตัก'
                                        : 'g'
                                }`
                            ),
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </div>
                        {m.menu.brewSteps && (
                          <div className="mt-0.5 text-[10px] text-slate-600">
                            วิธีชง: {m.menu.brewSteps}
                          </div>
                        )}
                        {(m.menu.addOns ?? []).some((a) => a.enabled) && (
                          <div className="mt-0.5 text-[10px] text-slate-500">
                            เสริม:{' '}
                            {(m.menu.addOns ?? [])
                              .filter((a) => a.enabled)
                              .map((a) => `${a.name} (+${a.extraPrice}฿)`)
                              .join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-bold">
                        {m.menu.sellingPrice} ฿
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right">
                        {m.realTotalCost.toFixed(2)} ฿
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-bold">
                        {m.realNetProfit >= 0 ? '+' : ''}
                        {m.realNetProfit.toFixed(2)} ฿
                      </td>
                    </tr>
                  ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
