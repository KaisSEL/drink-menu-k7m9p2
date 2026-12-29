import { Fragment, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  Megaphone,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CUP_SIZE_STYLES,
  MENU_CATEGORY_META,
  MENU_CATEGORY_ORDER,
} from '../data/categories';
import { QUICK_ADDON_PRESETS } from '../data/quickAddTemplates';
import type {
  CupSize,
  Ingredient,
  MenuAddOn,
  MenuCategory,
  MenuItem,
  RecipeLine,
  RecipeUnit,
  StoreSettings,
} from '../types/costing';
import type { MenuMetrics } from '../lib/calculations';
import type { QuickAddMode } from './QuickAddModal';

interface MenusTabProps {
  metricsList: MenuMetrics[];
  ingredients: Ingredient[];
  settings: StoreSettings;
  includeHiddenCosts: boolean;
  onUpdateMenu: (id: string, patch: Partial<MenuItem>) => void;
  onSetAllMenusActive: (active: boolean) => void;
  onApplyPricingPlan: (plan: 'handoff' | 'promo_ready' | 'aezs') => void;
  onDeleteMenu: (id: string) => void;
  onUpdateSettings: (patch: Partial<StoreSettings>) => void;
  onOpenQuickAdd: (mode: QuickAddMode) => void;
  onDuplicateMenu: (menu: MenuItem) => void;
  onSimulateMenuPromo: (menu: MenuItem) => void;
  onJumpToIngredients: () => void;
  onJumpToSimulator: () => void;
}

type StatusFilter = 'all' | 'active' | 'paused';

const CATEGORY_LABEL: Record<MenuCategory, string> = {
  cocoa: 'โกโก้',
  milk: 'เมนูนม',
  tea: 'เมนูชา',
  soda: 'อิตาเลียนโซดา',
  coffee: 'กาแฟ',
  fried: 'ของทอด',
  other: 'อื่นๆ',
};

export function MenusTab({
  metricsList,
  ingredients,
  settings,
  includeHiddenCosts,
  onUpdateMenu,
  onSetAllMenusActive,
  onApplyPricingPlan,
  onDeleteMenu,
  onUpdateSettings,
  onOpenQuickAdd,
  onDuplicateMenu,
  onSimulateMenuPromo,
  onJumpToIngredients,
  onJumpToSimulator,
}: MenusTabProps) {
  const [expandedId, setExpandedId] = useState<string | null>('cocoa');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<MenuCategory | 'all'>('all');
  const [showQuickGuide, setShowQuickGuide] = useState(true);

  const activeCount = metricsList.filter((m) => m.menu.active !== false).length;
  const pausedCount = metricsList.length - activeCount;

  const filteredList = metricsList
    .filter((m) => {
      const isActive = m.menu.active !== false;
      if (statusFilter === 'active' && !isActive) return false;
      if (statusFilter === 'paused' && isActive) return false;
      if (categoryFilter !== 'all' && m.menu.category !== categoryFilter) return false;
      return true;
    })
    .sort(
      (a, b) =>
        MENU_CATEGORY_ORDER.indexOf(a.menu.category) -
        MENU_CATEGORY_ORDER.indexOf(b.menu.category)
    );

  const handleUpdateRecipeLine = (
    menu: MenuItem,
    index: number,
    patch: Partial<RecipeLine>
  ) => {
    const next = menu.recipe.map((line, i) => (i === index ? { ...line, ...patch } : line));
    onUpdateMenu(menu.id, { recipe: next });
  };

  const handleAddRecipeLine = (menu: MenuItem) => {
    const firstIng = ingredients[0];
    if (!firstIng) return;
    const defaultUnit: RecipeUnit = firstIng.gramsPerTbsp
      ? 'tbsp'
      : firstIng.calcUnit === 'ml'
        ? 'ml'
        : firstIng.calcUnit === 'piece'
          ? 'piece'
          : 'g';
    onUpdateMenu(menu.id, {
      recipe: [...menu.recipe, { ingredientId: firstIng.id, amount: 1, unit: defaultUnit }],
    });
  };

  const handleRemoveRecipeLine = (menu: MenuItem, index: number) => {
    onUpdateMenu(menu.id, {
      recipe: menu.recipe.filter((_, i) => i !== index),
    });
  };

  const handleAddAddOn = (
    menu: MenuItem,
    preset?: { name: string; extraPrice: number; extraCost: number }
  ) => {
    const current = menu.addOns ?? [];
    const next: MenuAddOn = {
      id: `ao_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: preset?.name ?? 'ตัวเลือกเสริมใหม่',
      extraPrice: preset?.extraPrice ?? 10,
      extraCost: preset?.extraCost ?? 2,
      enabled: true,
    };
    onUpdateMenu(menu.id, { addOns: [...current, next] });
  };

  const handleUpdateAddOn = (
    menu: MenuItem,
    addOnId: string,
    patch: Partial<MenuAddOn>
  ) => {
    const next = (menu.addOns ?? []).map((ao) =>
      ao.id === addOnId ? { ...ao, ...patch } : ao
    );
    onUpdateMenu(menu.id, { addOns: next });
  };

  const handleDeleteAddOn = (menu: MenuItem, addOnId: string) => {
    onUpdateMenu(menu.id, {
      addOns: (menu.addOns ?? []).filter((ao) => ao.id !== addOnId),
    });
  };

  return (
    <div className="space-y-4">
      {/* Dismissible 3-Step Quick Start Guide */}
      {showQuickGuide && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-indigo-50/40 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-emerald-900">เริ่มต้นไว 3 ขั้น:</span>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-700 shadow-2xs ring-1 ring-slate-200 hover:bg-emerald-50"
            >
              1. เปิดเฉพาะเมนูที่ขาย
            </button>
            <span className="text-slate-300">→</span>
            <button
              type="button"
              onClick={onJumpToIngredients}
              className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-700 shadow-2xs ring-1 ring-slate-200 hover:bg-emerald-50"
            >
              2. โหลดราคา Makro / ใบเสร็จ
            </button>
            <span className="text-slate-300">→</span>
            <button
              type="button"
              onClick={onJumpToSimulator}
              className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-700 shadow-2xs ring-1 ring-slate-200 hover:bg-emerald-50"
            >
              3. จำลองโปร &amp; ตั้ง CPO ≤10%
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowQuickGuide(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            aria-label="ซ่อนแถบแนะนำ"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 3-Plan Pricing Strategy Switcher */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onApplyPricingPlan('handoff')}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-slate-400 hover:bg-slate-50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">แผน A · ฐานเดิม (Handoff)</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              39 / 45 / 55 ฿
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            ราคาเข้าถึงง่าย แข่งราคาตลาดได้ แต่เหลือพื้นที่น้อยหากจัดโปรส่วนลด + ยิงแอด
          </p>
        </button>

        <button
          type="button"
          onClick={() => onApplyPricingPlan('promo_ready')}
          className="rounded-2xl border-2 border-emerald-400 bg-emerald-50/60 p-3.5 text-left transition hover:bg-emerald-50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-900">
              แผน B · แนะนำร้านใหม่ (พร้อมโปร 15%)
            </span>
            <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
              45 / 55 / 65 ฿
            </span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-800">
            ตั้งป้ายเผื่อลด 15% (ลูกค้าจ่ายจริง ~38–55 บ.) ได้ป้ายแดงดึงคลิกและยังกำไรแม้ยิงแอด!
          </p>
        </button>

        <button
          type="button"
          onClick={() => onApplyPricingPlan('aezs')}
          className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 text-left transition hover:border-indigo-400 hover:bg-indigo-50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-900">
              แผน C · สูตรเต็ม @aezs.tk
            </span>
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
              Margin สูง + งบแอด 10%
            </span>
          </div>
          <p className="mt-1 text-[11px] text-indigo-800/80">
            คำนวณสด (ต้นทุนจริง×2)×1.10 ÷ 0.679 ปัดลงท้าย 5/9 เหมาะร้านเน้นขยายสเกลยิงแอดหนัก
          </p>
        </button>
      </div>

      {/* Status Filter + Settings + Quick Add Toolbar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Active / Paused Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-xl px-3 py-1.5 font-semibold transition ${
                statusFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              ทั้งหมด ({metricsList.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`rounded-xl px-3 py-1.5 font-semibold transition ${
                statusFilter === 'active'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              กำลังขาย ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('paused')}
              className={`rounded-xl px-3 py-1.5 font-semibold transition ${
                statusFilter === 'paused'
                  ? 'bg-amber-500 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              ยังไม่ขาย/พักไว้ ({pausedCount})
            </button>

            <span className="mx-1 hidden h-4 w-px bg-slate-200 sm:inline-block" />
            <button
              type="button"
              onClick={() => onSetAllMenusActive(true)}
              className="text-[11px] font-semibold text-emerald-700 hover:underline"
            >
              เปิดขายทั้งหมด
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onSetAllMenusActive(false)}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:underline"
            >
              พักทั้งหมด (เลือกเปิดเอง)
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenQuickAdd('menu')}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            เพิ่มเมนูใหม่ (แบบง่าย)
          </button>
        </div>

        {/* Category Filter Row */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 text-xs">
          <span className="mr-1 font-semibold text-slate-500">หมวดหมู่:</span>
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-lg px-2.5 py-1 font-bold transition ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ทุกหมวด ({metricsList.length})
          </button>
          {MENU_CATEGORY_ORDER.filter(
            (cat) => cat !== 'other' || metricsList.some((m) => m.menu.category === 'other')
          ).map((cat) => {
            const meta = MENU_CATEGORY_META[cat];
            const cnt = metricsList.filter((m) => m.menu.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-2.5 py-1 font-bold transition ${
                  categoryFilter === cat
                    ? meta.pillActiveClass
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {meta.emoji} {meta.shortLabel} ({cnt})
              </button>
            );
          })}
          <span className="ml-auto hidden items-center gap-1.5 text-[11px] font-bold sm:inline-flex">
            <span className="rounded bg-sky-600 px-1.5 py-0.5 text-white">16 oz</span>
            <span className="rounded bg-amber-500 px-1.5 py-0.5 text-white">20 oz</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-600">กำไรเป้าหมาย/แก้ว:</span>
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={settings.targetProfitPerCup}
                onChange={(e) =>
                  onUpdateSettings({ targetProfitPerCup: Number(e.target.value) || 0 })
                }
                className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center font-semibold tabular-nums focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-slate-500">บาท</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-600">งบแอดสูตร @aezs.tk:</span>
              <input
                type="number"
                min={0}
                max={40}
                step={1}
                value={settings.aezsAdBufferPct}
                onChange={(e) =>
                  onUpdateSettings({ aezsAdBufferPct: Number(e.target.value) || 0 })
                }
                className="w-14 rounded-lg border border-slate-300 px-2 py-1 text-center font-semibold tabular-nums focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-slate-500">%</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            *11 เมนูตั้งต้นมาจากตาราง Handoff 9 แถว (แยก บลูเลม่อน/ลิ้นจี่/สตรอว์ฯ โซดา เป็น 3 เมนู) —
            ปิดสวิตช์เมนูที่ยังไม่ได้ขาย ระบบจะตัดออกจากจุดคุ้มทุนและใบสั่งของให้อัตโนมัติ
          </p>
        </div>
      </div>

      {/* Mobile Touch Cards (< 768px — Zero horizontal scroll!) */}
      <div className="space-y-3 md:hidden">
        {filteredList.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            ไม่พบเมนูในหมวดกรองนี้ — ลองกดเลือก &quot;ทั้งหมด&quot; หรือกด &quot;+ เพิ่มเมนูใหม่&quot;
          </div>
        ) : (
          filteredList.map((m) => {
            const isActive = m.menu.active !== false;
            const isExpanded = expandedId === m.menu.id;
            const enabledAddOnCount = (m.menu.addOns ?? []).filter((a) => a.enabled).length;
            return (
              <div
                key={`mob-${m.menu.id}`}
                className={`rounded-2xl border bg-white p-4 shadow-xs ${
                  isExpanded ? 'border-emerald-400' : 'border-slate-200'
                } ${!isActive ? 'opacity-65' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900">{m.menu.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMenu(m.menu.id, {
                            cupSize: (m.menu.cupSize ?? '20oz') === '16oz' ? '20oz' : '16oz',
                          })
                        }
                        className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                          CUP_SIZE_STYLES[m.menu.cupSize ?? '20oz'].solidBadge
                        }`}
                      >
                        🥤 {(m.menu.cupSize ?? '20oz') === '16oz' ? '16 oz' : '20 oz'}
                      </button>
                      {enabledAddOnCount > 0 && (
                        <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          +{enabledAddOnCount} เสริม
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {CATEGORY_LABEL[m.menu.category]} · ขาย {m.menu.salesMixPct ?? 0}% · ทุนจริง{' '}
                      {m.realTotalCost.toFixed(2)}฿
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateMenu(m.menu.id, { active: !isActive })}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isActive ? 'ขายอยู่' : 'ยังไม่ขาย'}
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 tabular-nums">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMenu(m.menu.id, {
                          sellingPrice: Math.max(1, m.menu.sellingPrice - 1),
                        })
                      }
                      className="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-700"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={1}
                      value={m.menu.sellingPrice}
                      onChange={(e) =>
                        onUpdateMenu(m.menu.id, {
                          sellingPrice: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="h-8 w-14 rounded-lg border border-slate-300 text-center text-sm font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMenu(m.menu.id, { sellingPrice: m.menu.sellingPrice + 1 })
                      }
                      className="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-700"
                    >
                      +
                    </button>
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-block rounded-lg px-2 py-1 text-xs font-bold ${
                        m.realNetProfit >= 10
                          ? 'bg-emerald-100 text-emerald-800'
                          : m.realNetProfit >= 0
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      กำไรจริง {m.realNetProfit >= 0 ? '+' : ''}
                      {m.realNetProfit.toFixed(2)} ฿
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSimulateMenuPromo(m.menu)}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-900"
                  >
                    จำลองโปร →
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : m.menu.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      isExpanded ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <span>{isExpanded ? 'ซ่อนสูตร' : 'แก้ไขสูตร & เสริม'}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-3 border-t border-slate-200 pt-3 text-xs">
                    <label className="block">
                      <span className="font-semibold text-slate-600">วิธีชง (SOP)</span>
                      <input
                        type="text"
                        value={m.menu.brewSteps ?? ''}
                        onChange={(e) =>
                          onUpdateMenu(m.menu.id, { brewSteps: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </label>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          ส่วนผสม ({m.menu.recipe.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddRecipeLine(m.menu)}
                          className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
                        >
                          + เพิ่มส่วนผสม
                        </button>
                      </div>
                      <div className="space-y-1">
                        {m.lineCosts.map((lc, idx) => (
                          <div
                            key={`mob-lc-${idx}`}
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5"
                          >
                            <span className="truncate font-medium text-slate-800">
                              {lc.ingredientName} ({lc.line.amount}{' '}
                              {lc.line.unit === 'tbsp'
                                ? 'ชต.'
                                : lc.line.unit === 'piece'
                                  ? 'ตัก'
                                  : lc.line.unit})
                            </span>
                            <span className="shrink-0 font-bold text-slate-900 tabular-nums">
                              {lc.cost.toFixed(2)} ฿
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-bold text-indigo-900">
                          ตัวเลือกเสริม ({m.addOnMetrics.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddAddOn(m.menu, QUICK_ADDON_PRESETS[2])}
                          className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
                        >
                          + ไข่มุก (+10฿)
                        </button>
                      </div>
                      <div className="space-y-1">
                        {m.addOnMetrics.map((aom) => (
                          <div
                            key={`mob-ao-${aom.addOn.id}`}
                            className="flex items-center justify-between rounded-lg bg-indigo-50/50 px-2.5 py-1.5"
                          >
                            <span className="truncate text-slate-800">
                              {aom.addOn.name} (+{aom.addOn.extraPrice}฿)
                            </span>
                            <span className="shrink-0 font-bold text-emerald-700 tabular-nums">
                              +{aom.netProfit.toFixed(2)} ฿
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onDuplicateMenu(m.menu)}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700"
                      >
                        คัดลอกสูตร
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`ต้องการลบเมนู "${m.menu.name}" ใช่ไหม?`)) {
                            onDeleteMenu(m.menu.id);
                          }
                        }}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] text-rose-600"
                      >
                        ลบเมนู
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Main Pricing Table (Desktop >= 768px) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="w-24 px-3 py-3 text-center">สถานะขาย</th>
                <th className="px-3 py-3">เมนู (16 / 20 oz)</th>
                <th className="px-3 py-3 text-center">ราคาขาย Grab (฿)</th>
                <th className="px-3 py-3 text-right">รับสุทธิ</th>
                <th className="px-3 py-3 text-right">วัตถุดิบ</th>
                <th className="px-3 py-3 text-right">
                  {includeHiddenCosts ? 'ต้นทุนจริงรวม' : 'รวมแก้ว/น้ำแข็ง'}
                </th>
                <th className="px-3 py-3 text-right">กำไรพื้นฐาน</th>
                <th className="px-3 py-3 text-right">กำไรสุทธิจริง</th>
                <th className="px-3 py-3 text-right">
                  ราคาเป้า (+{settings.targetProfitPerCup}฿)
                </th>
                <th className="w-28 px-3 py-3 text-center">สูตร &amp; เสริม</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-xs text-slate-500">
                    ไม่พบเมนูในหมวดกรองนี้ — ลองกดเลือก &quot;ทั้งหมด&quot; หรือกด &quot;+ เพิ่มเมนูใหม่&quot;
                  </td>
                </tr>
              ) : (
                filteredList.map((m) => {
                  const isActive = m.menu.active !== false;
                  const isExpanded = expandedId === m.menu.id;
                  const enabledAddOnCount = (m.menu.addOns ?? []).filter((a) => a.enabled).length;
                  const isCocoa3Tbsp =
                    m.menu.id === 'cocoa' &&
                    m.menu.recipe.some((r) => r.ingredientId === 'cocoa_tulip' && r.amount === 3);
                  const isCocoa2Tbsp =
                    m.menu.id === 'cocoa' &&
                    m.menu.recipe.some((r) => r.ingredientId === 'cocoa_tulip' && r.amount === 2);

                  return (
                    <Fragment key={m.menu.id}>
                      <tr
                        className={`transition hover:bg-slate-50/80 ${
                          isExpanded ? 'bg-emerald-50/30' : ''
                        } ${!isActive ? 'bg-slate-50/50 opacity-60' : ''}`}
                      >
                        {/* Active ON/OFF Switch */}
                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => onUpdateMenu(m.menu.id, { active: !isActive })}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                              isActive
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            }`}
                            title={isActive ? 'คลิกเพื่อพักเมนูนี้ไว้ก่อน' : 'คลิกเพื่อเปิดขายเมนูนี้'}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                isActive ? 'bg-emerald-600' : 'bg-slate-400'
                              }`}
                            />
                            {isActive ? 'ขายอยู่' : 'ยังไม่ขาย'}
                          </button>
                        </td>

                        <td className="px-3 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : m.menu.id)}
                              className="font-semibold text-slate-900 hover:text-emerald-700"
                            >
                              {m.menu.name}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateMenu(m.menu.id, {
                                  cupSize: (m.menu.cupSize ?? '20oz') === '16oz' ? '20oz' : '16oz',
                                })
                              }
                              className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold transition ${
                                CUP_SIZE_STYLES[m.menu.cupSize ?? '20oz'].solidBadge
                              }`}
                              title="คลิกเพื่อสลับ 16 oz ↔ 20 oz"
                            >
                              🥤 {(m.menu.cupSize ?? '20oz') === '16oz' ? '16 oz' : '20 oz'}
                            </button>
                            {m.hasEstimatedIngredient && (
                              <span
                                className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800"
                                title="สูตรนี้มีวัตถุดิบที่ยังเป็นราคาประมาณการ"
                              >
                                <AlertCircle className="h-3 w-3" />
                                ประมาณการ
                              </span>
                            )}
                            {enabledAddOnCount > 0 && (
                              <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                                +{enabledAddOnCount} เสริม
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {CATEGORY_LABEL[m.menu.category]}
                            {m.menu.salesMixPct ? ` · ขาย ${m.menu.salesMixPct}%` : ''}
                            {m.menu.waterNote ? ` · ${m.menu.waterNote}` : ''}
                          </div>
                        </td>

                        {/* Inline Selling Price Control */}
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateMenu(m.menu.id, {
                                  sellingPrice: Math.max(1, m.menu.sellingPrice - 1),
                                })
                              }
                              className="h-7 w-6 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={1}
                              value={m.menu.sellingPrice}
                              onChange={(e) =>
                                onUpdateMenu(m.menu.id, {
                                  sellingPrice: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="h-7 w-14 rounded-md border border-slate-300 bg-white text-center font-bold text-slate-900 tabular-nums focus:border-emerald-500 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateMenu(m.menu.id, {
                                  sellingPrice: m.menu.sellingPrice + 1,
                                })
                              }
                              className="h-7 w-6 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        <td className="px-3 py-3 text-right text-slate-600 tabular-nums">
                          {m.netReceive.toFixed(2)}
                        </td>
                        <td className="px-3 py-3 text-right text-slate-700 tabular-nums">
                          {m.rawIngredientCost.toFixed(2)}
                        </td>
                        <td className="px-3 py-3 text-right font-medium text-slate-800 tabular-nums">
                          {includeHiddenCosts
                            ? m.realTotalCost.toFixed(2)
                            : m.baselineTotalCost.toFixed(2)}
                        </td>

                        {/* Baseline Profit */}
                        <td className="px-3 py-3 text-right tabular-nums">
                          <span
                            className={`font-semibold ${
                              m.baselineNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {m.baselineNetProfit >= 0 ? '+' : ''}
                            {m.baselineNetProfit.toFixed(2)}
                          </span>
                        </td>

                        {/* Real Profit */}
                        <td className="px-3 py-3 text-right tabular-nums">
                          <span
                            className={`inline-block rounded-lg px-2 py-0.5 text-xs font-bold ${
                              m.realNetProfit >= 10
                                ? 'bg-emerald-100 text-emerald-800'
                                : m.realNetProfit >= 0
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {m.realNetProfit >= 0 ? '+' : ''}
                            {m.realNetProfit.toFixed(2)}
                          </span>
                        </td>

                        {/* Target Price */}
                        <td className="px-3 py-3 text-right tabular-nums">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMenu(m.menu.id, {
                                sellingPrice: Math.ceil(m.targetSellingPrice),
                              })
                            }
                            className="text-xs font-semibold text-indigo-700 hover:underline"
                            title="คลิกเพื่อตั้งราคาขายเป็นราคานี้"
                          >
                            {Math.ceil(m.targetSellingPrice)} ฿
                          </button>
                        </td>

                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : m.menu.id)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                              isExpanded
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            <span>แก้ไข</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* 3-Card Per-Menu Studio Drawer */}
                      {isExpanded && (
                        <tr className="bg-slate-50/90">
                          <td colSpan={10} className="p-4">
                            <div className="space-y-4">
                              {/* CARD 1: Menu Details & Brewing SOP */}
                              <div className="rounded-xl border border-slate-200 bg-white p-4">
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <BookOpen className="h-4 w-4 text-emerald-600" />
                                    <h4 className="text-xs font-bold text-slate-900">
                                      1. ข้อมูลเมนู &amp; วิธีชงหน้าบาร์ (SOP)
                                    </h4>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onSimulateMenuPromo(m.menu)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100"
                                    >
                                      <Megaphone className="h-3.5 w-3.5" />
                                      จำลองโปรเมนูนี้ →
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDuplicateMenu(m.menu)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                    >
                                      <Copy className="h-3.5 w-3.5" />
                                      คัดลอกสูตร
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (window.confirm(`ต้องการลบเมนู "${m.menu.name}" ใช่ไหม?`)) {
                                          onDeleteMenu(m.menu.id);
                                          setExpandedId(null);
                                        }
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      ลบเมนู
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-12">
                                  <label className="sm:col-span-3">
                                    <span className="font-medium text-slate-600">ชื่อเมนู</span>
                                    <input
                                      type="text"
                                      value={m.menu.name}
                                      onChange={(e) =>
                                        onUpdateMenu(m.menu.id, { name: e.target.value })
                                      }
                                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
                                    />
                                  </label>
                                  <label className="sm:col-span-2">
                                    <span className="font-medium text-slate-600">ขนาดแก้ว</span>
                                    <select
                                      value={m.menu.cupSize ?? '20oz'}
                                      onChange={(e) =>
                                        onUpdateMenu(m.menu.id, {
                                          cupSize: e.target.value as CupSize,
                                        })
                                      }
                                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
                                    >
                                      <option value="20oz">แก้ว 20 oz</option>
                                      <option value="16oz">แก้ว 16 oz</option>
                                    </select>
                                  </label>
                                  <label className="sm:col-span-2">
                                    <span className="font-medium text-slate-600">หมวดหมู่</span>
                                    <select
                                      value={m.menu.category}
                                      onChange={(e) =>
                                        onUpdateMenu(m.menu.id, {
                                          category: e.target.value as MenuCategory,
                                        })
                                      }
                                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                                    >
                                      {Object.entries(CATEGORY_LABEL).map(([k, label]) => (
                                        <option key={k} value={k}>
                                          {label}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                  <label className="sm:col-span-2">
                                    <span className="font-medium text-slate-600">น้ำร้อน/น้ำชา</span>
                                    <input
                                      type="text"
                                      placeholder="เช่น น้ำร้อน 100 มล."
                                      value={m.menu.waterNote ?? ''}
                                      onChange={(e) =>
                                        onUpdateMenu(m.menu.id, { waterNote: e.target.value })
                                      }
                                      className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5"
                                    />
                                  </label>
                                  <label className="sm:col-span-1">
                                    <span className="font-medium text-slate-600">ขาย %</span>
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      value={m.menu.salesMixPct ?? 0}
                                      onChange={(e) =>
                                        onUpdateMenu(m.menu.id, {
                                          salesMixPct: Math.max(0, Number(e.target.value) || 0),
                                        })
                                      }
                                      className="mt-1 w-full rounded-lg border border-slate-300 px-1.5 py-1.5 text-center font-bold tabular-nums"
                                    />
                                  </label>
                                  <label className="sm:col-span-2">
                                    <span className="font-medium text-slate-600">ทุนเพิ่มเฉพาะแก้ว (฿)</span>
                                    <input
                                      type="number"
                                      min={0}
                                      step={0.5}
                                      value={m.menu.extraCostPerCup ?? 0}
                                      onChange={(e) =>
                                        onUpdateMenu(m.menu.id, {
                                          extraCostPerCup: Math.max(0, Number(e.target.value) || 0),
                                        })
                                      }
                                      className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-right font-semibold tabular-nums"
                                    />
                                  </label>
                                  <label className="sm:col-span-12">
                                    <span className="font-medium text-slate-600">
                                      วิธีชงสั้นๆ (พิมพ์ออกใบสูตรชงหน้าบาร์อัตโนมัติ)
                                    </span>
                                    <input
                                      type="text"
                                      placeholder="เช่น ชงชา 175 มล. ผสมนมข้น+ครีมเทียม คนเข้ากัน เทใส่น้ำแข็งเต็มแก้ว 20 oz"
                                      value={m.menu.brewSteps ?? ''}
                                      onChange={(e) =>
                                        onUpdateMenu(m.menu.id, { brewSteps: e.target.value })
                                      }
                                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5"
                                    />
                                  </label>
                                </div>
                              </div>

                              {/* CARD 2 + CARD 3 side by side on desktop */}
                              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                                {/* CARD 2: Recipe Ingredients */}
                                <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7">
                                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <h4 className="text-xs font-bold text-slate-900">
                                        2. ส่วนผสมในแก้ว ({m.menu.recipe.length} รายการ)
                                      </h4>
                                      <p className="text-[11px] text-slate-500 tabular-nums">
                                        วัตถุดิบ {m.rawIngredientCost.toFixed(2)} + แพ็กเกจ{' '}
                                        {m.packagingCost.toFixed(2)}
                                        {m.extraCostPerCup > 0
                                          ? ` + เพิ่มเฉพาะแก้ว ${m.extraCostPerCup.toFixed(2)}`
                                          : ''}{' '}
                                        + แฝง {m.totalHiddenCost.toFixed(2)} = รวม{' '}
                                        <strong>{m.realTotalCost.toFixed(2)} ฿</strong> · สูตร @aezs.tk{' '}
                                        <strong>{Math.ceil(m.aezsFormulaPrice)} ฿</strong>
                                      </p>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5">
                                      {(isCocoa3Tbsp || isCocoa2Tbsp) && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onUpdateMenu(m.menu.id, {
                                              recipe: m.menu.recipe.map((r) =>
                                                r.ingredientId === 'cocoa_tulip'
                                                  ? { ...r, amount: isCocoa3Tbsp ? 2 : 3 }
                                                  : r
                                              ),
                                            })
                                          }
                                          className="flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                                        >
                                          <Sparkles className="h-3 w-3" />
                                          {isCocoa3Tbsp ? 'ลองลด 3→2 ชต.' : 'กลับ 3 ชต.'}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleAddRecipeLine(m.menu)}
                                        className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                                      >
                                        <Plus className="h-3 w-3" />
                                        เพิ่มส่วนผสม
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onOpenQuickAdd('ingredient')}
                                        className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                                      >
                                        + สร้างวัตถุดิบใหม่
                                      </button>
                                    </div>
                                  </div>

                                  <div className="space-y-1.5">
                                    {m.lineCosts.map((lc, idx) => {
                                      const ing = ingredients.find(
                                        (i) => i.id === lc.line.ingredientId
                                      );
                                      return (
                                        <div
                                          key={`${lc.line.ingredientId}-${idx}`}
                                          className="grid grid-cols-12 items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs"
                                        >
                                          <select
                                            value={lc.line.ingredientId}
                                            onChange={(e) => {
                                              const chosen = ingredients.find(
                                                (i) => i.id === e.target.value
                                              );
                                              const nextUnit: RecipeUnit = chosen?.gramsPerTbsp
                                                ? 'tbsp'
                                                : chosen?.calcUnit === 'ml'
                                                  ? 'ml'
                                                  : chosen?.calcUnit === 'piece'
                                                    ? 'piece'
                                                    : 'g';
                                              handleUpdateRecipeLine(m.menu, idx, {
                                                ingredientId: e.target.value,
                                                unit: nextUnit,
                                              });
                                            }}
                                            className="col-span-5 rounded-md border border-slate-300 bg-white px-2 py-1 focus:border-emerald-500 focus:outline-none"
                                          >
                                            {ingredients.map((item) => (
                                              <option key={item.id} value={item.id}>
                                                {item.name}
                                                {item.isEstimated ? ' (ประมาณการ)' : ''}
                                              </option>
                                            ))}
                                          </select>

                                          <input
                                            type="number"
                                            min={0}
                                            step={0.5}
                                            value={lc.line.amount}
                                            onChange={(e) =>
                                              handleUpdateRecipeLine(m.menu, idx, {
                                                amount: Math.max(0, Number(e.target.value) || 0),
                                              })
                                            }
                                            className="col-span-2 rounded-md border border-slate-300 bg-white px-2 py-1 text-right font-semibold tabular-nums focus:border-emerald-500 focus:outline-none"
                                          />

                                          <select
                                            value={lc.line.unit}
                                            onChange={(e) =>
                                              handleUpdateRecipeLine(m.menu, idx, {
                                                unit: e.target.value as RecipeUnit,
                                              })
                                            }
                                            className="col-span-2 rounded-md border border-slate-300 bg-white px-1.5 py-1 focus:border-emerald-500 focus:outline-none"
                                          >
                                            {ing?.gramsPerTbsp && <option value="tbsp">ชต.</option>}
                                            {ing?.calcUnit === 'piece' && (
                                              <option value="piece">ตัก/ชิ้น</option>
                                            )}
                                            <option value="ml">มล.</option>
                                            <option value="g">ก.</option>
                                          </select>

                                          <div className="col-span-2 text-right font-semibold text-slate-800 tabular-nums">
                                            {lc.cost.toFixed(2)} ฿
                                          </div>

                                          <div className="col-span-1 text-right">
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveRecipeLine(m.menu, idx)}
                                              className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* CARD 3: Per-Menu Add-Ons / Option Groups */}
                                <div className="rounded-xl border border-indigo-200 bg-white p-4 lg:col-span-5">
                                  <div className="mb-2.5 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5">
                                      <Tag className="h-4 w-4 text-indigo-600" />
                                      <h4 className="text-xs font-bold text-slate-900">
                                        3. ตัวเลือกเสริม / ท็อปปิ้งเมนูนี้
                                      </h4>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleAddAddOn(m.menu)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                                    >
                                      <Plus className="h-3 w-3" />
                                      เพิ่มเอง
                                    </button>
                                  </div>

                                  {/* 1-click Add-On Presets */}
                                  <div className="mb-3 flex flex-wrap gap-1">
                                    {QUICK_ADDON_PRESETS.map((preset) => (
                                      <button
                                        key={preset.name}
                                        type="button"
                                        onClick={() => handleAddAddOn(m.menu, preset)}
                                        className="rounded-md border border-indigo-200 bg-indigo-50/70 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 hover:bg-indigo-600 hover:text-white"
                                      >
                                        + {preset.name} (+{preset.extraPrice}฿)
                                      </button>
                                    ))}
                                  </div>

                                  {m.addOnMetrics.length === 0 ? (
                                    <div className="rounded-lg border border-dashed border-slate-200 py-4 text-center text-[11px] text-slate-400">
                                      ยังไม่มีตัวเลือกเสริม — กดปุ่มลัดด้านบนเพื่อเพิ่มได้เลย
                                    </div>
                                  ) : (
                                    <div className="space-y-1.5">
                                      {m.addOnMetrics.map((aom) => (
                                        <div
                                          key={aom.addOn.id}
                                          className={`rounded-lg border p-2 text-[11px] ${
                                            aom.addOn.enabled
                                              ? 'border-slate-200 bg-slate-50/70'
                                              : 'border-slate-100 bg-slate-50/40 opacity-55'
                                          }`}
                                        >
                                          <div className="flex items-center gap-1.5">
                                            <input
                                              type="checkbox"
                                              checked={aom.addOn.enabled}
                                              onChange={(e) =>
                                                handleUpdateAddOn(m.menu, aom.addOn.id, {
                                                  enabled: e.target.checked,
                                                })
                                              }
                                              className="h-3.5 w-3.5 accent-indigo-600"
                                            />
                                            <input
                                              type="text"
                                              value={aom.addOn.name}
                                              onChange={(e) =>
                                                handleUpdateAddOn(m.menu, aom.addOn.id, {
                                                  name: e.target.value,
                                                })
                                              }
                                              className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-semibold text-slate-800"
                                            />
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleDeleteAddOn(m.menu, aom.addOn.id)
                                              }
                                              className="rounded p-0.5 text-slate-400 hover:text-rose-600"
                                            >
                                              <Trash2 className="h-3 w-3" />
                                            </button>
                                          </div>
                                          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 pl-5 tabular-nums">
                                            <div className="flex items-center gap-2">
                                              <label className="flex items-center gap-1 text-slate-600">
                                                <span>บวก</span>
                                                <input
                                                  type="number"
                                                  min={0}
                                                  value={aom.addOn.extraPrice}
                                                  onChange={(e) =>
                                                    handleUpdateAddOn(m.menu, aom.addOn.id, {
                                                      extraPrice: Math.max(
                                                        0,
                                                        Number(e.target.value) || 0
                                                      ),
                                                    })
                                                  }
                                                  className="w-12 rounded border border-slate-300 bg-white px-1 py-0.5 text-right font-bold"
                                                />
                                                <span>฿</span>
                                              </label>
                                              <label className="flex items-center gap-1 text-slate-600">
                                                <span>ทุน</span>
                                                <input
                                                  type="number"
                                                  min={0}
                                                  step={0.1}
                                                  value={aom.addOn.extraCost}
                                                  onChange={(e) =>
                                                    handleUpdateAddOn(m.menu, aom.addOn.id, {
                                                      extraCost: Math.max(
                                                        0,
                                                        Number(e.target.value) || 0
                                                      ),
                                                    })
                                                  }
                                                  className="w-14 rounded border border-slate-300 bg-white px-1 py-0.5 text-right"
                                                />
                                                <span>฿</span>
                                              </label>
                                            </div>
                                            <span
                                              className={`font-bold ${
                                                aom.isLoss ? 'text-rose-600' : 'text-emerald-700'
                                              }`}
                                            >
                                              กำไรเพิ่ม {aom.netProfit >= 0 ? '+' : ''}
                                              {aom.netProfit.toFixed(2)} ฿
                                            </span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
