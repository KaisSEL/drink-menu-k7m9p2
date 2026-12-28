import {
  AlertTriangle,
  Droplets,
  Plus,
  Scale,
  Trash2,
  UserCheck,
  Wrench,
} from 'lucide-react';
import type { EquipmentItem, HiddenCostConfig } from '../types/costing';
import {
  getLaborPerCup,
  getUtilitiesPerCup,
  type BreakEvenResult,
} from '../lib/calculations';
import type { QuickAddMode } from './QuickAddModal';

interface HiddenCapexTabProps {
  hiddenCosts: HiddenCostConfig;
  equipment: EquipmentItem[];
  breakEven: BreakEvenResult;
  avgRawIngredientCost: number;
  onUpdateHiddenCosts: (patch: Partial<HiddenCostConfig>) => void;
  onUpdateEquipment: (id: string, patch: Partial<EquipmentItem>) => void;
  onDeleteEquipment: (id: string) => void;
  onOpenQuickAdd: (mode: QuickAddMode) => void;
}

export function HiddenCapexTab({
  hiddenCosts,
  equipment,
  breakEven,
  avgRawIngredientCost,
  onUpdateHiddenCosts,
  onUpdateEquipment,
  onDeleteEquipment,
  onOpenQuickAdd,
}: HiddenCapexTabProps) {
  const utilitiesPerCup = getUtilitiesPerCup(hiddenCosts);
  const laborPerCup = getLaborPerCup(hiddenCosts);
  const avgWastePerCup = avgRawIngredientCost * (hiddenCosts.wastePercent / 100);
  const totalHiddenAvg = avgWastePerCup + utilitiesPerCup + laborPerCup;

  // SVG Break-even Chart math
  const pts = breakEven.chartPoints;
  const maxDay = Math.max(1, pts[pts.length - 1]?.day ?? 30);
  const maxVal = Math.max(
    1000,
    breakEven.totalCapex * 1.25,
    ...pts.map((p) => Math.max(0, p.cumulativeProfit))
  );
  const minVal = Math.min(0, ...pts.map((p) => p.cumulativeProfit));
  const valRange = Math.max(1, maxVal - minVal);

  const svgW = 540;
  const svgH = 210;
  const padL = 56;
  const padR = 18;
  const padT = 18;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const xOf = (day: number) => padL + (day / maxDay) * plotW;
  const yOf = (val: number) => padT + ((maxVal - val) / valRange) * plotH;

  const profitPath = pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.day).toFixed(1)} ${yOf(p.cumulativeProfit).toFixed(1)}`)
    .join(' ');
  const capexY = yOf(breakEven.totalCapex);
  const zeroY = yOf(0);
  const crossX =
    breakEven.isProfitable && breakEven.breakEvenDays <= maxDay
      ? xOf(breakEven.breakEvenDays)
      : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: Hidden Costs */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                ต้นทุนแฝงต่อแก้ว (Hidden Costs)
              </h2>
              <p className="text-xs text-slate-500">
                เผื่อของเสีย (Waste), ค่าน้ำ-ค่าไฟ และค่าแรงต่อแก้ว
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-indigo-700">
              <input
                type="checkbox"
                checked={hiddenCosts.includeHiddenCosts}
                onChange={(e) =>
                  onUpdateHiddenCosts({ includeHiddenCosts: e.target.checked })
                }
                className="h-4 w-4 accent-indigo-600"
              />
              เปิดคำนวณในกำไรจริง
            </label>
          </div>

          {/* Expected Volume */}
          <div className="mb-4 rounded-xl bg-slate-50 p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">ยอดขายคาดการณ์ต่อวัน</span>
              <span className="font-bold text-emerald-700 tabular-nums">
                {hiddenCosts.expectedCupsPerDay} แก้ว/วัน (
                {(hiddenCosts.expectedCupsPerDay * hiddenCosts.openDaysPerMonth).toLocaleString()}{' '}
                แก้ว/เดือน)
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={150}
              step={5}
              value={hiddenCosts.expectedCupsPerDay}
              onChange={(e) =>
                onUpdateHiddenCosts({ expectedCupsPerDay: Number(e.target.value) })
              }
              className="w-full accent-emerald-600"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
              <span>จำนวนวันเปิดร้านต่อเดือน</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={hiddenCosts.openDaysPerMonth}
                  onChange={(e) =>
                    onUpdateHiddenCosts({
                      openDaysPerMonth: Math.max(1, Math.min(31, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-center font-semibold tabular-nums"
                />
                <span>วัน</span>
              </div>
            </div>
          </div>

          {/* Waste % */}
          <div className="mb-4 rounded-xl border border-amber-100 bg-amber-50/40 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">เผื่อ Waste (หก/ชงเสีย/น้ำแข็งละลาย)</span>
              <span className="font-bold text-amber-800 tabular-nums">
                {hiddenCosts.wastePercent}% (~{avgWastePerCup.toFixed(2)} ฿/แก้ว)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              step={1}
              value={hiddenCosts.wastePercent}
              onChange={(e) =>
                onUpdateHiddenCosts({ wastePercent: Number(e.target.value) })
              }
              className="mt-2 w-full accent-amber-500"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-400">
              <span>0%</span>
              <span>แนะนำ 5–10%</span>
              <span>15%</span>
            </div>
          </div>

          {/* Utilities */}
          <div className="mb-4 rounded-xl border border-slate-200 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Droplets className="h-3.5 w-3.5 text-sky-600" />
                ค่าน้ำ + ค่าไฟ + ค่าใช้จ่ายคงที่
              </span>
              <span className="text-xs font-bold text-sky-700 tabular-nums">
                {utilitiesPerCup.toFixed(2)} ฿/แก้ว
              </span>
            </div>
            <div className="mb-2.5 flex gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => onUpdateHiddenCosts({ utilitiesMode: 'monthly' })}
                className={`flex-1 rounded-lg py-1 font-medium ${
                  hiddenCosts.utilitiesMode === 'monthly'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                คิดจากบิลรายเดือน
              </button>
              <button
                type="button"
                onClick={() => onUpdateHiddenCosts({ utilitiesMode: 'per_cup' })}
                className={`flex-1 rounded-lg py-1 font-medium ${
                  hiddenCosts.utilitiesMode === 'per_cup'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                กำหนดต่อแก้วตรงๆ
              </button>
            </div>

            {hiddenCosts.utilitiesMode === 'monthly' ? (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label>
                  <span className="text-[11px] text-slate-500">ค่าน้ำ/เดือน</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={hiddenCosts.monthlyWater}
                    onChange={(e) =>
                      onUpdateHiddenCosts({ monthlyWater: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 tabular-nums"
                  />
                </label>
                <label>
                  <span className="text-[11px] text-slate-500">ค่าไฟ/เดือน</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={hiddenCosts.monthlyElectric}
                    onChange={(e) =>
                      onUpdateHiddenCosts({
                        monthlyElectric: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 tabular-nums"
                  />
                </label>
                <label>
                  <span className="text-[11px] text-slate-500">อื่นๆ/เดือน</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={hiddenCosts.monthlyOtherFixed}
                    onChange={(e) =>
                      onUpdateHiddenCosts({
                        monthlyOtherFixed: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 tabular-nums"
                  />
                </label>
              </div>
            ) : (
              <label className="block text-xs">
                <span className="text-[11px] text-slate-500">ค่าน้ำ-ค่าไฟต่อแก้ว (฿)</span>
                <input
                  type="number"
                  min={0}
                  step={0.25}
                  value={hiddenCosts.utilitiesPerCupDirect}
                  onChange={(e) =>
                    onUpdateHiddenCosts({
                      utilitiesPerCupDirect: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </label>
            )}
          </div>

          {/* Labor */}
          <div className="rounded-xl border border-slate-200 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={hiddenCosts.includeLabor}
                  onChange={(e) => onUpdateHiddenCosts({ includeLabor: e.target.checked })}
                  className="h-4 w-4 accent-emerald-600"
                />
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                คิดค่าแรง (ตัวเอง / พนักงาน)
              </label>
              <span className="text-xs font-bold text-emerald-700 tabular-nums">
                {laborPerCup.toFixed(2)} ฿/แก้ว
              </span>
            </div>

            {hiddenCosts.includeLabor ? (
              <>
                <div className="mb-2 flex gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onUpdateHiddenCosts({ laborMode: 'daily' })}
                    className={`flex-1 rounded-lg py-1 font-medium ${
                      hiddenCosts.laborMode === 'daily'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    เหมาต่อวัน (หารจำนวนแก้ว)
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateHiddenCosts({ laborMode: 'per_cup' })}
                    className={`flex-1 rounded-lg py-1 font-medium ${
                      hiddenCosts.laborMode === 'per_cup'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    กำหนดต่อแก้ว
                  </button>
                </div>
                {hiddenCosts.laborMode === 'daily' ? (
                  <label className="block text-xs">
                    <span className="text-[11px] text-slate-500">ค่าแรงต่อวัน (฿/วัน)</span>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={hiddenCosts.dailyLabor}
                      onChange={(e) =>
                        onUpdateHiddenCosts({ dailyLabor: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                    />
                  </label>
                ) : (
                  <label className="block text-xs">
                    <span className="text-[11px] text-slate-500">ค่าแรงต่อแก้ว (฿/แก้ว)</span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={hiddenCosts.laborPerCupDirect}
                      onChange={(e) =>
                        onUpdateHiddenCosts({
                          laborPerCupDirect: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                    />
                  </label>
                )}
              </>
            ) : (
              <p className="text-[11px] text-slate-500">
                ปิดอยู่ (เหมาะกับช่วงเปิดร้านทำเองที่บ้าน — ติ๊กเปิดเพื่อลองคิดเงินเดือนให้ตัวเอง)
              </p>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-indigo-50 px-4 py-3 text-xs">
            <span className="font-semibold text-indigo-900">รวมต้นทุนแฝงเฉลี่ยต่อแก้ว</span>
            <span className="text-base font-bold text-indigo-700 tabular-nums">
              +{totalHiddenAvg.toFixed(2)} ฿/แก้ว
            </span>
          </div>
        </div>
      </div>

      {/* Right Column: Equipment CAPEX & Break-even */}
      <div className="space-y-4 lg:col-span-7">
        {/* Break-even KPI + SVG Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  จุดคุ้มทุนอุปกรณ์ลงทุนเริ่มต้น (Break-Even)
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  คำนวณจากกำไรสุทธิเฉลี่ยทุกเมนู{' '}
                  <strong>
                    {breakEven.avgNetProfitPerCup >= 0 ? '+' : ''}
                    {breakEven.avgNetProfitPerCup.toFixed(2)} ฿/แก้ว
                  </strong>{' '}
                  × {hiddenCosts.expectedCupsPerDay} แก้ว/วัน
                </p>
              </div>
            </div>
          </div>

          {!breakEven.isProfitable ? (
            <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">กำไรสุทธิเฉลี่ยติดลบ — ไม่สามารถคืนทุนได้!</p>
                <p className="mt-0.5">
                  ลองปรับเพิ่มราคาขาย ลดต้นทุนแฝง หรือเพิ่มยอดขายคาดการณ์ต่อวันเพื่อให้ค่าคงที่ต่อแก้วลดลง
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[11px] text-slate-500">เงินลงทุนรวม (CAPEX)</div>
                <div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                  ฿{breakEven.totalCapex.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-center">
                <div className="text-[11px] text-emerald-700">ต้องขายทั้งหมด</div>
                <div className="mt-1 text-lg font-bold text-emerald-800 tabular-nums">
                  {breakEven.breakEvenCups.toLocaleString()} แก้ว
                </div>
              </div>
              <div className="rounded-xl bg-indigo-50 p-3 text-center">
                <div className="text-[11px] text-indigo-700">ระยะเวลาคืนทุน</div>
                <div className="mt-1 text-lg font-bold text-indigo-800 tabular-nums">
                  {breakEven.breakEvenDays} วัน
                  <span className="block text-[10px] font-medium text-indigo-600">
                    ({breakEven.breakEvenMonths.toFixed(1)} เดือน)
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SVG Break-even Curve */}
          <div className="mt-4 overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-auto w-full max-w-[560px]"
              role="img"
              aria-label="กราฟจุดคุ้มทุนสะสมเทียบเงินลงทุนอุปกรณ์"
            >
              {/* Grid lines */}
              <line
                x1={padL}
                y1={zeroY}
                x2={svgW - padR}
                y2={zeroY}
                stroke="#cbd5e1"
                strokeWidth="1"
              />
              {/* CAPEX horizontal target line */}
              <line
                x1={padL}
                y1={capexY}
                x2={svgW - padR}
                y2={capexY}
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              <text
                x={svgW - padR}
                y={Math.max(12, capexY - 5)}
                textAnchor="end"
                fontSize="10"
                fill="#b45309"
                fontWeight="600"
              >
                งบลงทุน ฿{breakEven.totalCapex.toLocaleString()}
              </text>

              {/* Cumulative profit curve */}
              <path
                d={profitPath}
                fill="none"
                stroke={breakEven.isProfitable ? '#059669' : '#e11d48'}
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              {/* Crossover Dot */}
              {crossX !== null && (
                <g>
                  <line
                    x1={crossX}
                    y1={capexY}
                    x2={crossX}
                    y2={svgH - padB}
                    stroke="#059669"
                    strokeDasharray="3 3"
                    strokeWidth="1.2"
                  />
                  <circle cx={crossX} cy={capexY} r="5" fill="#059669" stroke="#fff" strokeWidth="2" />
                  <text
                    x={Math.min(svgW - 70, Math.max(padL + 36, crossX))}
                    y={Math.max(24, capexY - 12)}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#047857"
                    fontWeight="700"
                  >
                    คืนทุนวันที่ {breakEven.breakEvenDays}
                  </text>
                </g>
              )}

              {/* Y-axis labels */}
              <text x={padL - 6} y={padT + 4} textAnchor="end" fontSize="9.5" fill="#64748b">
                ฿{Math.round(maxVal).toLocaleString()}
              </text>
              <text x={padL - 6} y={zeroY + 3} textAnchor="end" fontSize="9.5" fill="#64748b">
                ฿0
              </text>

              {/* X-axis labels */}
              <text x={padL} y={svgH - 8} textAnchor="start" fontSize="9.5" fill="#64748b">
                วันที่ 0
              </text>
              <text
                x={padL + plotW / 2}
                y={svgH - 8}
                textAnchor="middle"
                fontSize="9.5"
                fill="#64748b"
              >
                วันที่ {Math.round(maxDay / 2)}
              </text>
              <text x={svgW - padR} y={svgH - 8} textAnchor="end" fontSize="9.5" fill="#64748b">
                วันที่ {maxDay}
              </text>
            </svg>
          </div>
        </div>

        {/* Equipment CAPEX List */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Wrench className="h-4 w-4 text-slate-500" />
              รายการอุปกรณ์และเงินลงทุนตั้งต้น ({equipment.filter((e) => e.active).length}/
              {equipment.length} รายการ)
            </h3>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('equipment')}
              className="flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              เพิ่มอุปกรณ์
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {equipment.map((eq) => (
              <div
                key={eq.id}
                className={`flex flex-wrap items-center justify-between gap-2 py-2.5 ${
                  eq.active ? '' : 'opacity-50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={eq.active}
                    onChange={(e) => onUpdateEquipment(eq.id, { active: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-emerald-600"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">{eq.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {eq.category}
                      {eq.note ? ` · ${eq.note}` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={eq.cost}
                    onChange={(e) =>
                      onUpdateEquipment(eq.id, {
                        cost: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-24 rounded-md border border-slate-300 px-2 py-1 text-right font-semibold tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="text-slate-500">฿</span>
                  <button
                    type="button"
                    onClick={() => onDeleteEquipment(eq.id)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
