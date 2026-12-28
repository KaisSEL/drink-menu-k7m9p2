import {
  AlertTriangle,
  CheckCircle2,
  Package,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  Ingredient,
  IngredientCategory,
  PackagingItem,
  PackagingScope,
} from '../types/costing';
import {
  getIngredientUnitCost,
  getPackagingCostPerCup,
  getPackagingItemUnitCost,
} from '../lib/calculations';
import type { QuickAddMode } from './QuickAddModal';

interface IngredientsTabProps {
  ingredients: Ingredient[];
  packaging: PackagingItem[];
  onlyEstimated: boolean;
  onSetOnlyEstimated: (v: boolean) => void;
  onUpdateIngredient: (id: string, patch: Partial<Ingredient>) => void;
  onDeleteIngredient: (id: string) => void;
  onUpdatePackaging: (id: string, patch: Partial<PackagingItem>) => void;
  onDeletePackaging: (id: string) => void;
  onApplyMakroPreset: () => void;
  onRestoreHandoffCosts: () => void;
  onOpenQuickAdd: (mode: QuickAddMode) => void;
}

const CAT_LABELS: Record<IngredientCategory, string> = {
  dairy: 'นม/ครีมข้น',
  powder: 'ผงชง/ครีมเทียม',
  syrup: 'ไซรัป/น้ำหวาน',
  sugar: 'น้ำตาล',
  fresh: 'ของสด',
  mixer: 'โซดา/มิกเซอร์',
  topping: 'ท็อปปิ้ง/เสริม',
};

export function IngredientsTab({
  ingredients,
  packaging,
  onlyEstimated,
  onSetOnlyEstimated,
  onUpdateIngredient,
  onDeleteIngredient,
  onUpdatePackaging,
  onDeletePackaging,
  onApplyMakroPreset,
  onRestoreHandoffCosts,
  onOpenQuickAdd,
}: IngredientsTabProps) {
  const estimatedIngCount = ingredients.filter((i) => i.isEstimated).length;
  const estimatedPkgCount = packaging.filter((p) => p.active && p.isEstimated).length;
  const totalEstimated = estimatedIngCount + estimatedPkgCount;

  const filteredIngredients = onlyEstimated
    ? ingredients.filter((i) => i.isEstimated)
    : ingredients;
  const filteredPackaging = onlyEstimated
    ? packaging.filter((p) => p.isEstimated)
    : packaging;

  const totalPackaging20oz = getPackagingCostPerCup(packaging, '20oz');
  const totalPackaging16oz = getPackagingCostPerCup(packaging, '16oz');

  return (
    <div className="space-y-6">
      {/* Real Makro PRO Wholesale Preset Banner */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-teal-50/50 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              ราคากลางขายส่งจริง (อ้างอิง Makro PRO / ร้านเบเกอรี่ 2026)
            </div>
            <p className="mt-1 text-xs text-slate-600">
              อัปเดตทั้ง 8 รายการประมาณการในคลิกเดียว: แพ็กเกจ+น้ำแข็งลดจาก{' '}
              <strong className="line-through text-slate-400">6.00 บ.</strong> →{' '}
              <strong className="text-emerald-700">3.21 บ./แก้ว</strong> · โซดาสิงห์{' '}
              <strong>7.92 บ.</strong> (แพ็ค 24/190บ.) · ชาเขียว <strong>80 บ./200ก.</strong> ·
              Dreamy 1 กก. <strong>86 บ.</strong> (ประหยัดเฉลี่ย +2.8 ถึง +4.0 บ./แก้ว!)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onApplyMakroPreset}
              className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              ใช้ราคาขายส่งจริง (Makro PRO)
            </button>
            <button
              type="button"
              onClick={onRestoreHandoffCosts}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              กลับค่าเดิม Handoff
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSetOnlyEstimated(false)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              !onlyEstimated
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ทั้งหมด ({ingredients.length + packaging.length} รายการ)
          </button>
          <button
            type="button"
            onClick={() => onSetOnlyEstimated(true)}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              onlyEstimated
                ? 'bg-amber-500 text-white'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            เฉพาะรายการรอใส่ราคาจริง ({totalEstimated})
          </button>
        </div>

        <p className="text-xs text-slate-500">
          แก้ราคาซื้อหรือขนาดถุงแล้วต้นทุนทุกเมนูจะอัปเดตทันที · กดปุ่ม{' '}
          <strong>&quot;ยืนยันราคาจริง&quot;</strong> เมื่อได้ใบเสร็จจริง
        </p>
      </div>

      {/* Section A: Packaging & Ice Breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                แพ็กเกจจิ้ง &amp; น้ำแข็ง (แก้ว 16 &amp; 20 oz)
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                รวมแก้ว 20 oz:{' '}
                <strong className="text-indigo-700">{totalPackaging20oz.toFixed(2)} ฿</strong> ·
                รวมแก้ว 16 oz:{' '}
                <strong className="text-sky-700">{totalPackaging16oz.toFixed(2)} ฿</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenQuickAdd('packaging')}
            className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Plus className="h-3.5 w-3.5" />
            เพิ่มรายการแพ็กเกจ (แบบง่าย)
          </button>
        </div>

        {/* Mobile Packaging Cards (< 768px) */}
        <div className="space-y-2.5 md:hidden">
          {filteredPackaging.map((pkg) => {
            const unitCost = getPackagingItemUnitCost(pkg);
            return (
              <div
                key={`mob-pkg-${pkg.id}`}
                className={`rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs ${
                  pkg.active ? '' : 'opacity-55'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <label className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={pkg.active}
                      onChange={(e) => onUpdatePackaging(pkg.id, { active: e.target.checked })}
                      className="mt-0.5 h-4 w-4 accent-emerald-600"
                    />
                    <span className="font-bold text-slate-900">{pkg.name}</span>
                  </label>
                  <span className="shrink-0 font-bold text-indigo-700 tabular-nums">
                    {unitCost.toFixed(2)} ฿/แก้ว
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[10px] text-slate-500">ราคา/แพ็ก (฿)</span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={pkg.packPrice}
                      onChange={(e) =>
                        onUpdatePackaging(pkg.id, {
                          packPrice: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-right font-bold tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-slate-500">จำนวน ({pkg.unitLabel})</span>
                    <input
                      type="number"
                      min={1}
                      value={pkg.packQty}
                      onChange={(e) =>
                        onUpdatePackaging(pkg.id, {
                          packQty: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-right tabular-nums"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="w-10 px-3 py-2.5 text-center">ใช้</th>
                <th className="px-3 py-2.5">รายการ</th>
                <th className="px-3 py-2.5 text-center">ขนาดแก้ว</th>
                <th className="px-3 py-2.5 text-right">ราคาซื้อ/แพ็ก (฿)</th>
                <th className="px-3 py-2.5 text-right">จำนวนในแพ็ก</th>
                <th className="px-3 py-2.5 text-right">ต้นทุน/แก้ว</th>
                <th className="px-3 py-2.5 text-center">สถานะราคา</th>
                <th className="w-10 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPackaging.map((pkg) => {
                const unitCost = getPackagingItemUnitCost(pkg);
                return (
                  <tr key={pkg.id} className={pkg.active ? '' : 'opacity-50'}>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={pkg.active}
                        onChange={(e) =>
                          onUpdatePackaging(pkg.id, { active: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{pkg.name}</div>
                      {pkg.note && <div className="text-[11px] text-slate-500">{pkg.note}</div>}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <select
                        value={pkg.appliesTo ?? 'all'}
                        onChange={(e) =>
                          onUpdatePackaging(pkg.id, {
                            appliesTo: e.target.value as PackagingScope,
                          })
                        }
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                      >
                        <option value="all">ทุกขนาด</option>
                        <option value="20oz">เฉพาะ 20 oz</option>
                        <option value="16oz">เฉพาะ 16 oz</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={pkg.packPrice}
                        onChange={(e) =>
                          onUpdatePackaging(pkg.id, {
                            packPrice: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-24 rounded-md border border-slate-300 px-2 py-1 text-right font-semibold tabular-nums focus:border-emerald-500 focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={pkg.packQty}
                          onChange={(e) =>
                            onUpdatePackaging(pkg.id, {
                              packQty: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-right tabular-nums focus:border-emerald-500 focus:outline-none"
                        />
                        <span className="text-slate-500">{pkg.unitLabel}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-indigo-700 tabular-nums">
                      {unitCost.toFixed(2)} ฿
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePackaging(pkg.id, { isEstimated: !pkg.isEstimated })
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          pkg.isEstimated
                            ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                            : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        }`}
                      >
                        {pkg.isEstimated ? (
                          <>
                            <AlertTriangle className="h-3 w-3" /> ประมาณการ
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> ราคาจริง
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeletePackaging(pkg.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section B: Raw Ingredients */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              วัตถุดิบหลัก ({ingredients.length} รายการ)
            </h2>
            <p className="text-xs text-slate-500">
              รองรับการแปลงความหนาแน่น (ข้นหวาน 1.3 ก./มล.), ปริมาณน้ำคั้นต่อลูก (มะนาวสด 17.5 มล.)
              และน้ำหนักต่อช้อนโต๊ะ
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenQuickAdd('ingredient')}
            className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            เพิ่มวัตถุดิบ / ท็อปปิ้ง (แบบง่าย)
          </button>
        </div>

        {/* Mobile Ingredient Cards (< 768px) */}
        <div className="space-y-2.5 md:hidden">
          {filteredIngredients.map((ing) => {
            const unitInfo = getIngredientUnitCost(ing);
            const isDreamy = ing.id === 'dreamy';
            return (
              <div
                key={`mob-ing-${ing.id}`}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{ing.name}</div>
                    <div className="text-[10px] text-slate-500 tabular-nums">
                      {unitInfo.costPerBaseUnit.toFixed(ing.calcUnit === 'piece' ? 2 : 4)} ฿/
                      {ing.calcUnit === 'ml' ? 'มล.' : ing.calcUnit === 'piece' ? 'ตัก' : 'ก.'}
                      {unitInfo.costPerTbsp !== undefined
                        ? ` · ${unitInfo.costPerTbsp.toFixed(2)} ฿/ชต.`
                        : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateIngredient(ing.id, { isEstimated: !ing.isEstimated })}
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      ing.isEstimated
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {ing.isEstimated ? 'ประมาณการ' : 'ราคาจริง'}
                  </button>
                </div>
                {isDreamy && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateIngredient('dreamy', { packSize: 400 })}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        ing.packSize === 400 ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      400 ก.
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateIngredient('dreamy', { packSize: 1000, isEstimated: false })
                      }
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        ing.packSize === 1000
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      1,000 ก.
                    </button>
                  </div>
                )}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[10px] text-slate-500">ราคาซื้อ (฿)</span>
                    <input
                      type="number"
                      min={0}
                      step={0.25}
                      value={ing.packPrice}
                      onChange={(e) =>
                        onUpdateIngredient(ing.id, {
                          packPrice: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-right font-bold tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-slate-500">
                      ขนาด ({ing.packUnit === 'piece' ? (ing.calcUnit === 'piece' ? 'ตัก' : 'ลูก') : ing.packUnit})
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={ing.packSize}
                      onChange={(e) =>
                        onUpdateIngredient(ing.id, {
                          packSize: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-right tabular-nums"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2.5">วัตถุดิบ</th>
                <th className="px-3 py-2.5 text-right">ราคาซื้อ (฿)</th>
                <th className="px-3 py-2.5 text-right">ขนาดบรรจุ</th>
                <th className="px-3 py-2.5 text-right">ต้นทุนต่อหน่วย</th>
                <th className="px-3 py-2.5 text-right">ต้นทุนต่อ 1 ชต.</th>
                <th className="px-3 py-2.5 text-center">สถานะราคา</th>
                <th className="w-10 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredIngredients.map((ing) => {
                const unitInfo = getIngredientUnitCost(ing);
                const isDreamy = ing.id === 'dreamy';
                return (
                  <tr key={ing.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-900">{ing.name}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                          {CAT_LABELS[ing.category]}
                        </span>
                      </div>
                      {ing.note && <div className="mt-0.5 text-[11px] text-slate-500">{ing.note}</div>}
                      {isDreamy && (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                            <Sparkles className="h-3 w-3" /> สลับขนาดถุงด่วน:
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateIngredient('dreamy', { packSize: 400 })
                            }
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                              ing.packSize === 400
                                ? 'bg-amber-600 text-white'
                                : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                            }`}
                          >
                            400 ก. (1.16฿/ชต.)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateIngredient('dreamy', {
                                packSize: 1000,
                                isEstimated: false,
                              })
                            }
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                              ing.packSize === 1000
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                            }`}
                          >
                            1,000 ก. (0.46฿/ชต.)
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        step={0.25}
                        value={ing.packPrice}
                        onChange={(e) =>
                          onUpdateIngredient(ing.id, {
                            packPrice: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-24 rounded-md border border-slate-300 px-2 py-1 text-right font-semibold tabular-nums focus:border-emerald-500 focus:outline-none"
                      />
                    </td>

                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={ing.packSize}
                          onChange={(e) =>
                            onUpdateIngredient(ing.id, {
                              packSize: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-right tabular-nums focus:border-emerald-500 focus:outline-none"
                        />
                        <span className="w-12 text-left text-slate-500">
                          {ing.packUnit === 'piece'
                            ? ing.calcUnit === 'piece'
                              ? 'ตัก/ชิ้น'
                              : 'ลูก'
                            : ing.packUnit === 'g'
                              ? 'ก.'
                              : 'มล.'}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-2.5 text-right font-medium text-slate-800 tabular-nums">
                      {unitInfo.costPerBaseUnit.toFixed(ing.calcUnit === 'piece' ? 2 : 4)} ฿/
                      {ing.calcUnit === 'ml' ? 'มล.' : ing.calcUnit === 'piece' ? 'ตัก' : 'ก.'}
                    </td>

                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                      {unitInfo.costPerTbsp !== undefined ? (
                        <>
                          {unitInfo.costPerTbsp.toFixed(2)} ฿
                          <span className="block text-[10px] font-normal text-slate-400">
                            ({ing.gramsPerTbsp} ก./ชต.)
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateIngredient(ing.id, { isEstimated: !ing.isEstimated })
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          ing.isEstimated
                            ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                            : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        }`}
                      >
                        {ing.isEstimated ? (
                          <>
                            <AlertTriangle className="h-3 w-3" /> ประมาณการ
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> ราคาจริง
                          </>
                        )}
                      </button>
                    </td>

                    <td className="px-2 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteIngredient(ing.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="ลบวัตถุดิบ"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
