import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Megaphone,
  PackagePlus,
  Percent,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ComboSet,
  GrabAdsSimConfig,
  PromoSimConfig,
  StoreSettings,
} from '../types/costing';
import {
  simulateComboSet,
  simulateGrabAdsDaily,
  simulateSingleCupPromo,
  type MenuMetrics,
  type WeightedAveragesResult,
} from '../lib/calculations';

interface SimulatorTabProps {
  metricsList: MenuMetrics[];
  weighted: WeightedAveragesResult;
  settings: StoreSettings;
  includeHiddenCosts: boolean;
  openDaysPerMonth: number;
  promoSim: PromoSimConfig;
  combos: ComboSet[];
  grabAdsSim: GrabAdsSimConfig;
  onUpdatePromoSim: (patch: Partial<PromoSimConfig>) => void;
  onUpdateCombo: (id: string, patch: Partial<ComboSet>) => void;
  onAddCombo: (combo: ComboSet) => void;
  onDeleteCombo: (id: string) => void;
  onUpdateGrabAdsSim: (patch: Partial<GrabAdsSimConfig>) => void;
}

export function SimulatorTab({
  metricsList,
  weighted,
  settings,
  includeHiddenCosts,
  openDaysPerMonth,
  promoSim,
  combos,
  grabAdsSim,
  onUpdatePromoSim,
  onUpdateCombo,
  onAddCombo,
  onDeleteCombo,
  onUpdateGrabAdsSim,
}: SimulatorTabProps) {
  const [subTab, setSubTab] = useState<'ads' | 'promo' | 'combo'>('ads');

  const metricsMap = useMemo(
    () => new Map(metricsList.map((m) => [m.menu.id, m])),
    [metricsList]
  );

  const selectedMetrics = metricsMap.get(promoSim.menuId) ?? metricsList[0];

  const singlePromoResult = useMemo(() => {
    if (!selectedMetrics) return null;
    return simulateSingleCupPromo(selectedMetrics, promoSim, settings, includeHiddenCosts);
  }, [selectedMetrics, promoSim, settings, includeHiddenCosts]);

  const comboResults = useMemo(
    () =>
      combos.map((combo) =>
        simulateComboSet(combo, metricsMap, settings, includeHiddenCosts)
      ),
    [combos, metricsMap, settings, includeHiddenCosts]
  );

  const avgCupPrice = weighted.avgPrice;
  const avgCupCost = weighted.avgActiveCost;

  const grabAdsResult = useMemo(
    () =>
      simulateGrabAdsDaily(grabAdsSim, avgCupPrice, avgCupCost, settings, openDaysPerMonth),
    [grabAdsSim, avgCupPrice, avgCupCost, settings, openDaysPerMonth]
  );

  const handleCreateCombo = () => {
    const m1 = metricsList[0]?.menu.id ?? 'thai_tea_iced';
    const m2 = metricsList[1]?.menu.id ?? 'cocoa';
    onAddCombo({
      id: `combo_${Date.now()}`,
      name: `เซตจับคู่ใหม่ #${combos.length + 1}`,
      menuIds: [m1, m2],
      listPrice: 89,
      merchantDiscountBaht: 0,
      adCostPerOrder: 9,
    });
  };

  return (
    <div className="space-y-5">
      {/* Clean 3-Way Sub-Tab Bar (No more 900-line vertical wall) */}
      <div className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setSubTab('ads')}
          className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
            subTab === 'ads'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Megaphone className="h-4 w-4" />
          <span>1. ยิงแอด Grab (ตามคลิป @aezs.tk)</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('promo')}
          className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
            subTab === 'promo'
              ? 'bg-amber-500 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Percent className="h-4 w-4" />
          <span>2. ลองจัดโปรลดราคาต่อแก้ว</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('combo')}
          className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
            subTab === 'combo'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <PackagePlus className="h-4 w-4" />
          <span>3. จัดเซตจับคู่ 2–3 แก้ว ({combos.length})</span>
        </button>
      </div>

      {/* SECTION A: Single Cup Promo & List-Price Markup Tester */}
      {subTab === 'promo' && (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
              <Percent className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                ลองตั้งราคาป้าย + ส่วนลดแคมเปญต่อแก้ว
              </h2>
              <p className="text-xs text-slate-500">
                ทดสอบการตั้งราคาป้ายเผื่อจัดโปร 10–20% บน GrabFood เพื่อติดป้ายแดงดึงคลิกโดยไม่ขาดทุน
              </p>
            </div>
          </div>
        </div>

        {selectedMetrics && singlePromoResult && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Inputs */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              <label className="text-xs sm:col-span-2">
                <span className="font-semibold text-slate-700">เลือกเมนูที่ต้องการทดสอบ</span>
                <select
                  value={selectedMetrics.menu.id}
                  onChange={(e) => {
                    const next = metricsMap.get(e.target.value);
                    onUpdatePromoSim({
                      menuId: e.target.value,
                      listPrice: next ? next.menu.sellingPrice + 10 : promoSim.listPrice,
                    });
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium focus:border-emerald-500 focus:outline-none"
                >
                  {metricsList.map((m) => (
                    <option key={m.menu.id} value={m.menu.id}>
                      {m.menu.name} — ราคาปกติ {m.menu.sellingPrice} ฿ (ต้นทุน
                      {includeHiddenCosts ? 'จริง' : 'ฐานเดิม'}{' '}
                      {(includeHiddenCosts ? m.realTotalCost : m.baselineTotalCost).toFixed(2)} ฿)
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs">
                <span className="font-semibold text-slate-700">ราคาป้ายบน Grab (฿)</span>
                <input
                  type="number"
                  min={1}
                  value={promoSim.listPrice}
                  onChange={(e) =>
                    onUpdatePromoSim({ listPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </label>

              <div className="text-xs">
                <span className="font-semibold text-slate-700">ส่วนลดแคมเปญ</span>
                <div className="mt-1 flex gap-1.5">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={promoSim.discountValue}
                    onChange={(e) =>
                      onUpdatePromoSim({
                        discountValue: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                  <select
                    value={promoSim.discountMode}
                    onChange={(e) =>
                      onUpdatePromoSim({
                        discountMode: e.target.value as 'percent' | 'baht',
                      })
                    }
                    className="w-20 rounded-xl border border-slate-300 bg-slate-50 px-2 py-2 text-sm font-semibold"
                  >
                    <option value="percent">%</option>
                    <option value="baht">฿</option>
                  </select>
                </div>
              </div>

              <label className="text-xs">
                <span className="font-semibold text-slate-700">
                  สัดส่วนที่ร้านร่วมออกส่วนลด ({promoSim.merchantSharePct}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={10}
                  value={promoSim.merchantSharePct}
                  onChange={(e) =>
                    onUpdatePromoSim({ merchantSharePct: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-amber-500"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Grab ออกหมด</span>
                  <span>คนละครึ่ง 50%</span>
                  <span>ร้านออกเอง 100%</span>
                </div>
              </label>

              <label className="text-xs">
                <span className="font-semibold text-slate-700">ค่าโฆษณาเฉลี่ย/แก้ว (฿)</span>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={promoSim.adCostPerCup}
                  onChange={(e) =>
                    onUpdatePromoSim({ adCostPerCup: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </label>

              <label className="text-xs">
                <span className="font-semibold text-slate-700">ฐานการคำนวณ GP ของแคมเปญ</span>
                <select
                  value={promoSim.gpBasis}
                  onChange={(e) =>
                    onUpdatePromoSim({
                      gpBasis: e.target.value as 'list_price' | 'after_discount',
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="list_price">
                    หัก GP จากราคาเต็ม (สูตรปลอดภัยตาม Handoff)
                  </option>
                  <option value="after_discount">หัก GP หลังหักส่วนลดเมนูแล้ว</option>
                </select>
              </label>

              <label className="text-xs">
                <span className="font-semibold text-slate-700">กำไรเป้าหมายที่ต้องการ (฿/แก้ว)</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={promoSim.targetProfit}
                  onChange={(e) =>
                    onUpdatePromoSim({ targetProfit: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </label>
            </div>

            {/* Result Card */}
            <div
              className={`flex flex-col justify-between rounded-2xl border p-4 lg:col-span-5 ${
                singlePromoResult.isLoss
                  ? 'border-rose-300 bg-rose-50/70'
                  : 'border-emerald-200 bg-emerald-50/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">
                    ผลลัพธ์ต่อแก้ว (ลูกค้าจ่าย {singlePromoResult.customerPays.toFixed(2)} ฿)
                  </span>
                  {singlePromoResult.isLoss ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <AlertOctagon className="h-3 w-3" /> ขาดทุน!
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <CheckCircle2 className="h-3 w-3" /> ปลอดภัย
                    </span>
                  )}
                </div>

                <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                  <span
                    className={`text-3xl font-bold ${
                      singlePromoResult.isLoss ? 'text-rose-700' : 'text-emerald-800'
                    }`}
                  >
                    {singlePromoResult.netProfit >= 0 ? '+' : ''}
                    {singlePromoResult.netProfit.toFixed(2)} ฿
                  </span>
                  <span className="text-xs text-slate-500">
                    กำไรสุทธิ/แก้ว ({singlePromoResult.marginPct.toFixed(1)}%)
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-3 text-xs tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span>ส่วนลดทั้งหมด (ร้านร่วมออก)</span>
                    <span className="font-semibold text-rose-600">
                      -{singlePromoResult.totalDiscount.toFixed(2)} ฿ (-
                      {singlePromoResult.merchantDiscount.toFixed(2)} ฿)
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>รับสุทธิหลังหัก GP + ส่วนลดร้าน</span>
                    <span className="font-semibold text-slate-900">
                      {singlePromoResult.netReceive.toFixed(2)} ฿
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>ต้นทุนแก้ว + ค่าแอดต่อแก้ว</span>
                    <span className="font-semibold text-slate-900">
                      -{singlePromoResult.activeCost.toFixed(2)} ฿ · -
                      {singlePromoResult.adCostPerCup.toFixed(2)} ฿
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2 rounded-xl bg-white p-3 text-xs shadow-2xs">
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-slate-600">ราคาป้ายขั้นต่ำ (ไม่ขาดทุน):</span>
                  <strong className="text-amber-700">
                    {Number.isFinite(singlePromoResult.minSafeListPrice)
                      ? `${Math.ceil(singlePromoResult.minSafeListPrice)} ฿`
                      : 'ลดมากเกินไป'}
                  </strong>
                </div>
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-slate-600">
                    ราคาป้ายแนะนำ (กำไร +{promoSim.targetProfit}฿):
                  </span>
                  {Number.isFinite(singlePromoResult.recommendedListPrice) ? (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePromoSim({
                          listPrice: Math.ceil(singlePromoResult.recommendedListPrice),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
                    >
                      <Sparkles className="h-3 w-3" />
                      ใช้ {Math.ceil(singlePromoResult.recommendedListPrice)} ฿
                    </button>
                  ) : (
                    <span className="font-bold text-rose-600">ลดเกินเพดาน GP</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
      )}

      {/* SECTION B: Combo Bundle Builder (2-3 Cups) */}
      {subTab === 'combo' && (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <PackagePlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                จัดเซตจับคู่ 2–3 แก้ว (ช่วยหารค่าแอดลง 50–67%)
              </h2>
              <p className="text-xs text-slate-500">
                GrabAds เก็บค่าโฆษณาต่อ &quot;ออเดอร์&quot; — การขายเซตคู่ช่วยเฉลี่ยค่าแอดและเพิ่มยอดต่อบิล (AOV) ให้ปลอดภัย
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCreateCombo}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            สร้างเซตจับคู่ใหม่
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {comboResults.map((res) => (
            <div
              key={res.combo.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 ${
                res.isLoss
                  ? 'border-rose-300 bg-rose-50/40'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <input
                    type="text"
                    value={res.combo.name}
                    onChange={(e) => onUpdateCombo(res.combo.id, { name: e.target.value })}
                    className="w-full rounded-lg border border-transparent bg-transparent text-sm font-bold text-slate-900 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:px-2 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onDeleteCombo(res.combo.id)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Menu pickers inside combo */}
                <div className="space-y-1.5">
                  {res.combo.menuIds.map((mId, idx) => (
                    <div key={`${res.combo.id}-m-${idx}`} className="flex items-center gap-1.5">
                      <span className="w-12 text-[11px] font-medium text-slate-500">
                        แก้วที่ {idx + 1}
                      </span>
                      <select
                        value={mId}
                        onChange={(e) => {
                          const nextIds = [...res.combo.menuIds];
                          nextIds[idx] = e.target.value;
                          onUpdateCombo(res.combo.id, { menuIds: nextIds });
                        }}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        {metricsList.map((m) => (
                          <option key={m.menu.id} value={m.menu.id}>
                            {m.menu.name} ({m.menu.sellingPrice}฿)
                          </option>
                        ))}
                      </select>
                      {res.combo.menuIds.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCombo(res.combo.id, {
                              menuIds: res.combo.menuIds.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-xs text-rose-500 hover:text-rose-700"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                  {res.combo.menuIds.length < 3 && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCombo(res.combo.id, {
                          menuIds: [...res.combo.menuIds, metricsList[0]?.menu.id ?? 'thai_tea_iced'],
                        })
                      }
                      className="text-[11px] font-semibold text-indigo-600 hover:underline"
                    >
                      + เพิ่มเป็นเซต 3 แก้ว
                    </button>
                  )}
                </div>

                {/* Numeric Controls */}
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <label>
                    <span className="text-slate-500">ราคาเซต (฿)</span>
                    <input
                      type="number"
                      min={1}
                      value={res.combo.listPrice}
                      onChange={(e) =>
                        onUpdateCombo(res.combo.id, {
                          listPrice: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-right font-bold tabular-nums"
                    />
                  </label>
                  <label>
                    <span className="text-slate-500">ลดเพิ่ม (฿)</span>
                    <input
                      type="number"
                      min={0}
                      value={res.combo.merchantDiscountBaht}
                      onChange={(e) =>
                        onUpdateCombo(res.combo.id, {
                          merchantDiscountBaht: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-right tabular-nums"
                    />
                  </label>
                  <label>
                    <span className="text-slate-500">ค่าแอด/บิล (฿)</span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={res.combo.adCostPerOrder}
                      onChange={(e) =>
                        onUpdateCombo(res.combo.id, {
                          adCostPerOrder: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-right font-semibold text-amber-700 tabular-nums"
                    />
                  </label>
                </div>
              </div>

              {/* Outcome Box */}
              <div className="mt-4 rounded-xl bg-white p-3 text-xs shadow-2xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">ราคาแยกปกติ {res.regularPriceSum} ฿</span>
                  <span className="text-[11px] font-medium text-indigo-700">
                    ค่าแอดเฉลี่ย {res.adCostPerCup.toFixed(2)} ฿/แก้ว
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between border-t border-slate-100 pt-2">
                  <span className="font-semibold text-slate-700">กำไรสุทธิทั้งเซต</span>
                  <span
                    className={`text-lg font-bold ${
                      res.isLoss ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {res.netProfitOrder >= 0 ? '+' : ''}
                    {res.netProfitOrder.toFixed(2)} ฿
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>เฉลี่ยต่อแก้ว:</span>
                  <strong className={res.netProfitPerCup >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                    {res.netProfitPerCup >= 0 ? '+' : ''}
                    {res.netProfitPerCup.toFixed(2)} ฿/แก้ว
                  </strong>
                </div>
                <div className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">
                  เทียบกับขาย <strong>1 แก้วเดี่ยว</strong> ที่โดนค่าแอด {res.adCostPerOrder} ฿ เต็มๆ:{' '}
                  <strong
                    className={
                      res.singleCupAdComparisonProfit < 0 ? 'text-rose-600' : 'text-slate-800'
                    }
                  >
                    {res.singleCupAdComparisonProfit >= 0 ? '+' : ''}
                    {res.singleCupAdComparisonProfit.toFixed(2)} ฿
                  </strong>{' '}
                  (เซตนี้ประหยัดค่าแอดได้ <strong>{res.adSavingsPerCupVsSingle.toFixed(2)} ฿/แก้ว</strong>)
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* SECTION C: GrabAds Daily Budget & CPO Simulator (Calibrated from @aezs.tk TikTok) */}
      {subTab === 'ads' && (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                จำลองยิงแอด Grab หน้าค้นหา (อ้างอิงคลิป @aezs.tk)
              </h2>
              <p className="text-xs text-slate-500">
                ชำระเฉพาะคำสั่งซื้อที่เสร็จสมบูรณ์ (0 ออเดอร์จากแอด = ฿0) · ลูกค้าประจำที่ค้นหาเองไม่เสียค่าแอด
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 tabular-nums">
            ราคาขายเฉลี่ย {avgCupPrice.toFixed(1)} ฿ · ต้นทุนเฉลี่ย {avgCupCost.toFixed(2)} ฿/แก้ว
          </span>
        </div>

        {/* Auto CPO Danger Alert */}
        {grabAdsResult.isAdOrderLosingMoney && (
          <div className="mb-4 flex items-start gap-3 rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs text-rose-900">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
            <div>
              <div className="text-sm font-bold text-rose-800">
                ⚠️ อันตราย! ออเดอร์จากโฆษณากำลังขาดทุนสุทธิ{' '}
                {grabAdsResult.adOrderProfitEach.toFixed(2)} ฿/ออเดอร์!
              </div>
              <p className="mt-1 leading-relaxed">
                ค่าแอดเฉลี่ย <strong>{grabAdsResult.effectiveCpo.toFixed(2)} ฿/ออเดอร์</strong>{' '}
                ({grabAdsResult.adCostPerCup.toFixed(2)} ฿/แก้ว) สูงกว่ากำไรก่อนหักแอด!
                {grabAdsSim.cpoMode === 'auto_cpo'
                  ? ' นี่คือกับดักของโหมด "อัตโนมัติ (Auto CPO)" ที่ในคอมเมนต์คลิป @aezs.tk โดนเก็บ 30–41 บ./ออเดอร์ — แนะนำสลับเป็น "กำหนดเอง ≤10%" และดันเซตจับคู่ 2 แก้วขึ้นไป!'
                  : ' ลองลดเพดานค่าแอดต่อออเดอร์ เพิ่มจำนวนแก้วเฉลี่ยต่อบิล (ขายเซตคู่) หรือปรับราคาป้ายขึ้น'}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Controls */}
          <div className="space-y-4 lg:col-span-6">
            {/* CPO Mode Selector */}
            <div>
              <span className="text-xs font-semibold text-slate-700">
                โหมดตั้งค่าใช้จ่ายต่อคำสั่งซื้อ (GrabMerchant ขั้นตอนที่ 4)
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onUpdateGrabAdsSim({ cpoMode: 'manual_pct' })}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    grabAdsSim.cpoMode === 'manual_pct'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold">กำหนดเอง (%)</div>
                  <div className="mt-0.5 text-[10px] text-emerald-700">แนะนำ ≤10% ของบิล</div>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateGrabAdsSim({ cpoMode: 'manual_baht' })}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    grabAdsSim.cpoMode === 'manual_baht'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-600'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold">กำหนดเอง (฿)</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">ล็อกบาท/ออเดอร์</div>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateGrabAdsSim({ cpoMode: 'auto_cpo' })}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    grabAdsSim.cpoMode === 'auto_cpo'
                      ? 'border-rose-500 bg-rose-50 text-rose-900 ring-1 ring-rose-500'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold">อัตโนมัติ (Auto)</div>
                  <div className="mt-0.5 text-[10px] text-rose-600">ระวัง! ~30–41฿/บิล</div>
                </button>
              </div>
            </div>

            {/* Active CPO parameter */}
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
              {grabAdsSim.cpoMode === 'manual_pct' && (
                <>
                  <div className="flex justify-between font-semibold">
                    <span>เพดานค่าแอดต่อออเดอร์ (% ของยอดสั่งซื้อ)</span>
                    <span className="text-emerald-700 tabular-nums">
                      {grabAdsSim.manualCpoPct}% (~{grabAdsResult.rawCpo.toFixed(2)} ฿/บิล)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={25}
                    step={1}
                    value={grabAdsSim.manualCpoPct}
                    onChange={(e) =>
                      onUpdateGrabAdsSim({ manualCpoPct: Number(e.target.value) })
                    }
                    className="mt-2 w-full accent-emerald-600"
                  />
                </>
              )}
              {grabAdsSim.cpoMode === 'manual_baht' && (
                <>
                  <div className="flex justify-between font-semibold">
                    <span>เพดานค่าแอดต่อออเดอร์ (บาท/ออเดอร์)</span>
                    <span className="text-indigo-700 tabular-nums">
                      {grabAdsSim.manualCpoBaht} ฿/บิล
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={40}
                    step={1}
                    value={grabAdsSim.manualCpoBaht}
                    onChange={(e) =>
                      onUpdateGrabAdsSim({ manualCpoBaht: Number(e.target.value) })
                    }
                    className="mt-2 w-full accent-indigo-600"
                  />
                </>
              )}
              {grabAdsSim.cpoMode === 'auto_cpo' && (
                <>
                  <div className="flex justify-between font-semibold text-rose-800">
                    <span>ค่าแอด Auto CPO ที่ Grab อาจเก็บจริง (อ้างอิงคอมเมนต์)</span>
                    <span className="tabular-nums">{grabAdsSim.autoCpoBaht} ฿/บิล</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={50}
                    step={1}
                    value={grabAdsSim.autoCpoBaht}
                    onChange={(e) =>
                      onUpdateGrabAdsSim({ autoCpoBaht: Number(e.target.value) })
                    }
                    className="mt-2 w-full accent-rose-600"
                  />
                </>
              )}
            </div>

            {/* Budget Cap & Trial Credit */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="flex justify-between font-semibold">
                  <span>งบสูงสุด/วัน</span>
                  <span className="text-emerald-700 tabular-nums">
                    ฿{grabAdsSim.dailyBudgetCap}
                  </span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={1000}
                  step={50}
                  value={grabAdsSim.dailyBudgetCap}
                  onChange={(e) =>
                    onUpdateGrabAdsSim({ dailyBudgetCap: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-emerald-600"
                />
                <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                  <span>ขั้นต่ำ ฿200</span>
                  <span>แนะนำ ฿300</span>
                  <span>฿1,000</span>
                </div>
              </div>

              <label className="rounded-xl border border-slate-200 p-3">
                <span className="font-semibold text-slate-700">เครดิตทดลองฟรีร้านใหม่ (฿)</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={grabAdsSim.freeTrialCredit}
                  onChange={(e) =>
                    onUpdateGrabAdsSim({
                      freeTrialCredit: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-bold tabular-nums"
                />
                <span className="mt-1 block text-[10px] text-slate-400">
                  Grab แจกร้านใหม่ ฿400 (เช็กอีเมล)
                </span>
              </label>
            </div>

            {/* Orders, Basket Size & GrabUnlimited Subsidy */}
            <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
              <label className="rounded-xl border border-slate-200 p-2.5">
                <span className="text-[11px] font-semibold text-slate-600">ออเดอร์แอด/วัน</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={grabAdsSim.adOrdersPerDay}
                  onChange={(e) =>
                    onUpdateGrabAdsSim({
                      adOrdersPerDay: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-sm font-bold tabular-nums"
                />
              </label>
              <label className="rounded-xl border border-slate-200 p-2.5">
                <span className="text-[11px] font-semibold text-slate-600">
                  ลูกค้าประจำ/วัน
                </span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={grabAdsSim.organicOrdersPerDay}
                  onChange={(e) =>
                    onUpdateGrabAdsSim({
                      organicOrdersPerDay: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-sm font-bold tabular-nums"
                />
              </label>
              <label className="rounded-xl border border-slate-200 p-2.5">
                <span className="text-[11px] font-semibold text-slate-600">เฉลี่ยแก้ว/บิล</span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  step={0.5}
                  value={grabAdsSim.avgCupsPerOrder}
                  onChange={(e) =>
                    onUpdateGrabAdsSim({
                      avgCupsPerOrder: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-sm font-bold tabular-nums"
                />
              </label>
              <label className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-2.5">
                <span className="text-[11px] font-semibold text-indigo-800">
                  ช่วยค่าส่ง (฿/บิล)
                </span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={grabAdsSim.deliverySubsidyPerOrder ?? 0}
                  onChange={(e) =>
                    onUpdateGrabAdsSim({
                      deliverySubsidyPerOrder: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-indigo-300 bg-white px-2 py-1 text-sm font-bold tabular-nums"
                  title="เช่น ร้านร่วมช่วยค่าส่ง GrabUnlimited 5–10 บาทต่อออเดอร์"
                />
              </label>
            </div>
          </div>

          {/* Right Dashboard Summary */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-6">
            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className="rounded-xl bg-white p-3 shadow-2xs">
                <div className="text-[11px] text-slate-500">ค่าแอดจ่ายจริง/วัน</div>
                <div className="mt-1 text-xl font-bold text-amber-700">
                  ฿{grabAdsResult.actualDailyAdSpend.toFixed(0)}
                  <span className="ml-1 text-xs font-normal text-slate-400">
                    / เพดาน ฿{grabAdsSim.dailyBudgetCap}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] text-slate-500">
                  เฉลี่ย {grabAdsResult.effectiveCpo.toFixed(2)} ฿/บิล ({grabAdsResult.adCostPerCup.toFixed(2)}{' '}
                  ฿/แก้ว)
                </div>
              </div>

              <div className="rounded-xl bg-white p-3 shadow-2xs">
                <div className="text-[11px] text-slate-500">ROAS &amp; ยอดบิลเฉลี่ย (AOV)</div>
                <div className="mt-1 text-xl font-bold text-indigo-700">
                  {grabAdsResult.roas > 0 ? `${grabAdsResult.roas.toFixed(1)}x` : '—'}
                </div>
                <div className="mt-0.5 text-[10px] text-slate-500">
                  AOV ฿{grabAdsResult.aov.toFixed(0)} · เครดิตฟรีใช้ได้{' '}
                  {Number.isFinite(grabAdsResult.trialCreditDays)
                    ? `~${grabAdsResult.trialCreditDays.toFixed(1)} วัน`
                    : 'ไม่เสียเงิน (0 ออเดอร์)'}
                </div>
              </div>

              <div className="rounded-xl bg-white p-3 shadow-2xs">
                <div className="text-[11px] text-slate-500">กำไรจากออเดอร์แอด/วัน</div>
                <div
                  className={`mt-1 text-lg font-bold ${
                    grabAdsResult.adOrdersNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {grabAdsResult.adOrdersNetProfit >= 0 ? '+' : ''}
                  {grabAdsResult.adOrdersNetProfit.toFixed(2)} ฿
                </div>
                <div className="mt-0.5 text-[10px] text-slate-500">
                  ออเดอร์ละ {grabAdsResult.adOrderProfitEach >= 0 ? '+' : ''}
                  {grabAdsResult.adOrderProfitEach.toFixed(2)} ฿
                </div>
              </div>

              <div className="rounded-xl bg-white p-3 shadow-2xs">
                <div className="text-[11px] text-slate-500">กำไรจากลูกค้าประจำ/วัน</div>
                <div className="mt-1 text-lg font-bold text-emerald-700">
                  +{grabAdsResult.organicOrdersNetProfit.toFixed(2)} ฿
                </div>
                <div className="mt-0.5 text-[10px] text-slate-500">
                  {grabAdsSim.organicOrdersPerDay} ออเดอร์ · ค่าแอด 0 ฿
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-900 p-4 text-white tabular-nums">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>กำไรสุทธิรวมทั้งร้านต่อวัน (แอด + ประจำ)</span>
                <span>ยอดขายรวม ฿{grabAdsResult.totalDailyRevenue.toFixed(0)}/วัน</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span
                  className={`text-2xl font-bold ${
                    grabAdsResult.totalDailyProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {grabAdsResult.totalDailyProfit >= 0 ? '+' : ''}
                  {grabAdsResult.totalDailyProfit.toFixed(2)} ฿ / วัน
                </span>
                <span className="text-xs text-slate-300">
                  คาดการณ์/เดือน ({openDaysPerMonth} วัน):{' '}
                  <strong className="text-white">
                    {grabAdsResult.monthlyProjectedProfit >= 0 ? '+' : ''}
                    ฿{Math.round(grabAdsResult.monthlyProjectedProfit).toLocaleString()}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}
    </div>
  );
}
