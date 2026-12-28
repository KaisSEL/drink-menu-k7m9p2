import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Coffee,
  Copy,
  Link2,
  Lock,
  Megaphone,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  CUP_SIZE_STYLES,
  MENU_CATEGORY_META,
  MENU_CATEGORY_ORDER,
} from '../data/categories';
import {
  getEffectiveGpRate,
  getIngredientUnitCost,
  getNetReceiveRate,
  getPackagingCostPerCup,
  getPackagingItemUnitCost,
  type MenuMetrics,
  type WeightedAveragesResult,
} from '../lib/calculations';
import type {
  HiddenCostConfig,
  Ingredient,
  MenuCategory,
  MenuItem,
  PackagingItem,
  RecipeLine,
  RecipeUnit,
  StoreSettings,
} from '../types/costing';
import type { QuickAddMode } from './QuickAddModal';

interface SimpleModeViewProps {
  metricsList: MenuMetrics[];
  activeMetricsList: MenuMetrics[];
  weighted: WeightedAveragesResult;
  ingredients: Ingredient[];
  packaging: PackagingItem[];
  settings: StoreSettings;
  hiddenCosts: HiddenCostConfig;
  isReadOnly: boolean;
  isPublishing: boolean;
  onPublishOnline: () => void;
  onCopyOnlineLink: () => void;
  onSwitchToPro: () => void;
  onOpenQuickAdd: (mode: QuickAddMode) => void;
  onDuplicateMenu: (menu: MenuItem) => void;
  onUpdateMenu: (id: string, patch: Partial<MenuItem>) => void;
  onDeleteMenu: (id: string) => void;
  onApplyPricingPlan: (plan: 'handoff' | 'promo_ready') => void;
  onToggleHiddenCosts: (include: boolean) => void;
  onUpdateIngredient: (id: string, patch: Partial<Ingredient>) => void;
  onUpdatePackaging: (id: string, patch: Partial<PackagingItem>) => void;
  onApplyMakroPreset: () => void;
  onRestoreHandoffCosts: () => void;
}

type SimpleTab = 'menus' | 'costs' | 'promo';
type SimpleAdMode = 'none' | 'manual10' | 'auto32';
type CatalogSubView = 'pricing' | 'barista';

export function SimpleModeView({
  metricsList,
  activeMetricsList,
  weighted,
  ingredients,
  packaging,
  settings,
  hiddenCosts,
  isReadOnly,
  isPublishing,
  onPublishOnline,
  onCopyOnlineLink,
  onSwitchToPro,
  onOpenQuickAdd,
  onDuplicateMenu,
  onUpdateMenu,
  onDeleteMenu,
  onApplyPricingPlan,
  onToggleHiddenCosts,
  onUpdateIngredient,
  onUpdatePackaging,
  onApplyMakroPreset,
  onRestoreHandoffCosts,
}: SimpleModeViewProps) {
  const [tab, setTab] = useState<SimpleTab>('menus');
  const [catalogView, setCatalogView] = useState<CatalogSubView>('pricing');
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | 'all'>('all');
  const [openRecipeId, setOpenRecipeId] = useState<string | null>(null);

  // Simple Tab 3 ("ลองลดราคา / ยิงแอด") state
  const [simMenuId, setSimMenuId] = useState<string>('thai_tea_iced');
  const [simPrice, setSimPrice] = useState<number>(55);
  const [simDiscountPct, setSimDiscountPct] = useState<number>(15);
  const [simAdMode, setSimAdMode] = useState<SimpleAdMode>('manual10');
  const [simCupsPerOrder, setSimCupsPerOrder] = useState<1 | 2>(1);
  const [showTips, setShowTips] = useState<boolean>(false);

  const effectiveGpRate = getEffectiveGpRate(settings.gpPercent, settings.vatOnGpPercent);
  const netReceiveRate = getNetReceiveRate(settings);
  const packagingPerCup20 = getPackagingCostPerCup(packaging, '20oz');
  const packagingPerCup16 = getPackagingCostPerCup(packaging, '16oz');
  const isUsingMakro = packagingPerCup20 < 4.5;

  const catalogSourceList =
    isReadOnly || catalogView === 'barista' ? activeMetricsList : metricsList;

  const categoryCounts = useMemo(() => {
    const counts: Record<MenuCategory, number> = {
      tea: 0,
      coffee: 0,
      cocoa: 0,
      milk: 0,
      soda: 0,
      other: 0,
    };
    for (const m of catalogSourceList) {
      counts[m.menu.category] = (counts[m.menu.category] ?? 0) + 1;
    }
    return counts;
  }, [catalogSourceList]);

  const groupedCatalog = useMemo(() => {
    const catsToShow =
      selectedCategory === 'all'
        ? MENU_CATEGORY_ORDER.filter((cat) => categoryCounts[cat] > 0)
        : [selectedCategory];
    return catsToShow
      .map((cat) => ({
        category: cat,
        meta: MENU_CATEGORY_META[cat],
        items: catalogSourceList.filter((m) => m.menu.category === cat),
      }))
      .filter((g) => g.items.length > 0);
  }, [catalogSourceList, selectedCategory, categoryCounts]);

  const selectedMetrics = useMemo(
    () =>
      metricsList.find((m) => m.menu.id === simMenuId) ??
      activeMetricsList[0] ??
      metricsList[0],
    [metricsList, activeMetricsList, simMenuId]
  );

  // Simple Promo + Ad Calculation (plain, crystal-clear math)
  const simResult = useMemo(() => {
    if (!selectedMetrics) return null;
    const cupCost = hiddenCosts.includeHiddenCosts
      ? selectedMetrics.realTotalCost
      : selectedMetrics.baselineTotalCost;
    const listPrice = Math.max(0, simPrice);
    const discountBaht = listPrice * (simDiscountPct / 100);
    const customerPaysPerCup = Math.max(0, listPrice - discountBaht);
    const grabFeePerCup = listPrice * effectiveGpRate;
    const receiveAfterGrabAndDiscount = listPrice * netReceiveRate - discountBaht;

    let adPerOrder = 0;
    if (simAdMode === 'manual10') {
      adPerOrder = customerPaysPerCup * simCupsPerOrder * 0.1;
    } else if (simAdMode === 'auto32') {
      adPerOrder = 32; // Real warning case from @aezs.tk comments (30-41 baht/order)
    }
    const adPerCup = adPerOrder / simCupsPerOrder;
    const profitPerCup = receiveAfterGrabAndDiscount - cupCost - adPerCup;

    // Recommended safe selling price to keep at least +10 baht/cup profit
    const targetProfit = 10;
    const discFrac = simDiscountPct / 100;
    const adFrac = simAdMode === 'manual10' ? (1 - discFrac) * 0.1 : 0;
    const fixedAdPerCup = simAdMode === 'auto32' ? 32 / simCupsPerOrder : 0;
    const denom = netReceiveRate - discFrac - adFrac;
    const safePrice10 =
      denom > 0.05 ? Math.ceil((cupCost + fixedAdPerCup + targetProfit) / denom) : null;

    return {
      cupCost,
      listPrice,
      discountBaht,
      customerPaysPerCup,
      grabFeePerCup,
      receiveAfterGrabAndDiscount,
      adPerOrder,
      adPerCup,
      profitPerCup,
      isLoss: profitPerCup < 0,
      safePrice10,
    };
  }, [
    selectedMetrics,
    hiddenCosts.includeHiddenCosts,
    simPrice,
    simDiscountPct,
    simAdMode,
    simCupsPerOrder,
    effectiveGpRate,
    netReceiveRate,
  ]);

  const handleUpdateRecipeLine = (
    menu: MenuItem,
    index: number,
    patch: Partial<RecipeLine>
  ) => {
    const next = menu.recipe.map((line, i) => (i === index ? { ...line, ...patch } : line));
    onUpdateMenu(menu.id, { recipe: next });
  };

  const handleAddRecipeLine = (menu: MenuItem) => {
    const first = ingredients[0];
    if (!first) return;
    const unit: RecipeUnit = first.gramsPerTbsp
      ? 'tbsp'
      : first.calcUnit === 'ml'
        ? 'ml'
        : first.calcUnit === 'piece'
          ? 'piece'
          : 'g';
    onUpdateMenu(menu.id, {
      recipe: [...menu.recipe, { ingredientId: first.id, amount: unit === 'ml' ? 30 : 1, unit }],
    });
  };

  const handleRemoveRecipeLine = (menu: MenuItem, index: number) => {
    onUpdateMenu(menu.id, {
      recipe: menu.recipe.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Ultra-Clean Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                คิดเงินร้านน้ำ (แก้ว 16 &amp; 20 oz)
              </h1>
              <p className="text-xs text-slate-500">ขายผ่าน Grab · คิดกำไรเข้าใจง่ายใน 3 วิ</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isReadOnly ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                <Lock className="h-3.5 w-3.5" />
                <span>ดูอย่างเดียว (แก้ได้เฉพาะเครื่องหลัก)</span>
              </span>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={onPublishOnline}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60 sm:text-sm"
                  title="บันทึกข้อมูลล่าสุดขึ้นเว็บออนไลน์ทันที"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>{isPublishing ? 'กำลังอัปเดต...' : 'อัปเดตเว็บ'}</span>
                </button>

                <button
                  type="button"
                  onClick={onCopyOnlineLink}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 transition hover:bg-sky-100 sm:text-sm"
                  title="คัดลอกลิงก์ออนไลน์แบบดูอย่างเดียวสำหรับส่งให้คนอื่นหรือเปิดบนมือถือ"
                >
                  <Link2 className="h-4 w-4" />
                  <span className="hidden sm:inline">ลิงก์ดูออนไลน์</span>
                </button>

                {/* Simple / Pro Mode Switcher */}
                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  <span className="rounded-lg bg-white px-3 py-1.5 text-emerald-700 shadow-2xs">
                    ใช้ง่าย
                  </span>
                  <button
                    type="button"
                    onClick={onSwitchToPro}
                    className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-slate-600 transition hover:text-slate-900"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>แบบละเอียด</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenQuickAdd('menu')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  <span>เพิ่มเมนู</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 pt-5">
        {/* ONLY 3 BIG CALM TABS */}
        <nav className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
          <button
            type="button"
            onClick={() => setTab('menus')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-3 text-xs font-bold transition sm:flex-row sm:gap-2 sm:text-base ${
              tab === 'menus'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Coffee className="h-5 w-5" />
            <span>เมนู &amp; กำไร</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('costs')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-3 text-xs font-bold transition sm:flex-row sm:gap-2 sm:text-base ${
              tab === 'costs'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShoppingBag className="h-5 w-5" />
            <span>ราคาของที่ซื้อ</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('promo')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-3 text-xs font-bold transition sm:flex-row sm:gap-2 sm:text-base ${
              tab === 'promo'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Megaphone className="h-5 w-5" />
            <span>ลองลดราคา / แอด</span>
          </button>
        </nav>

        {/* ================= TAB 1: เมนู & กำไร ================= */}
        {tab === 'menus' && (
          <div className="space-y-4">
            {/* View Switcher (Pricing vs Barista Brew View) + Cup Size Color Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs">
              <div className="inline-flex w-full rounded-xl bg-slate-100 p-1 text-xs font-bold sm:w-auto sm:text-sm">
                <button
                  type="button"
                  onClick={() => setCatalogView('pricing')}
                  className={`flex-1 rounded-lg px-3.5 py-2 transition sm:flex-initial ${
                    catalogView === 'pricing'
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  💰 คิดราคา &amp; กำไร
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogView('barista')}
                  className={`flex-1 rounded-lg px-3.5 py-2 transition sm:flex-initial ${
                    catalogView === 'barista'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  🧋 ดูสูตรตอนชง (หน้าบาร์)
                </button>
              </div>

              {/* Unmistakable Cup Color Legend */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-3 py-1 text-white">
                  🥤 สีฟ้า = แก้ว 16 oz
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1 text-white">
                  🥤 สีส้ม = แก้ว 20 oz
                </span>
              </div>
            </div>

            {/* Thai Category Catalog Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                ทั้งหมด ({catalogSourceList.length})
              </button>
              {MENU_CATEGORY_ORDER.filter(
                (cat) => cat !== 'other' || categoryCounts.other > 0
              ).map((cat) => {
                const meta = MENU_CATEGORY_META[cat];
                const count = categoryCounts[cat];
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                      isSelected
                        ? `${meta.pillActiveClass} shadow-xs`
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {meta.emoji} {meta.shortLabel} ({count})
                  </button>
                );
              })}
            </div>

            {/* Pricing Summary Strip (only in Pricing view) */}
            {catalogView === 'pricing' && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 tabular-nums">
                  <span className="text-sm text-slate-600">
                    เปิดขายอยู่{' '}
                    <strong className="text-lg text-slate-900">
                      {activeMetricsList.length} เมนู
                    </strong>
                  </span>
                  <span className="text-sm text-slate-600">
                    กำไรเฉลี่ยแก้วละ{' '}
                    <strong
                      className={`text-xl ${
                        weighted.avgActiveProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {weighted.avgActiveProfit >= 0 ? '+' : ''}
                      {weighted.avgActiveProfit.toFixed(2)} บาท
                    </strong>
                  </span>
                </div>

                {!isReadOnly ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                      <input
                        type="checkbox"
                        checked={hiddenCosts.includeHiddenCosts}
                        onChange={(e) => onToggleHiddenCosts(e.target.checked)}
                        className="h-4 w-4 accent-emerald-600"
                      />
                      <span>หักเผื่อของหก+ค่าน้ำไฟ</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => onApplyPricingPlan('promo_ready')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      ตั้งราคาเผื่อจัดโปรลด 15%
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-medium text-slate-500">
                    ราคาและสูตรล่าสุดจากเครื่องหลัก
                  </span>
                )}
              </div>
            )}

            {/* Grouped Catalog Sections */}
            {groupedCatalog.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                {isReadOnly ? (
                  'ยังไม่มีเมนูในหมวดนี้'
                ) : (
                  <>
                    ยังไม่มีเมนูในหมวดนี้ — กดปุ่ม <strong>+ เพิ่มเมนู</strong> มุมขวาบนได้เลยครับ
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {groupedCatalog.map((group) => (
                  <section key={group.category} className="space-y-3">
                    {/* Clear Thai Category Section Header */}
                    <div
                      className={`flex items-center justify-between rounded-xl border px-4 py-2.5 ${group.meta.headerBgClass}`}
                    >
                      <h2 className="text-base font-extrabold">
                        {group.meta.emoji} {group.meta.label}{' '}
                        <span className="text-sm font-semibold opacity-75">
                          ({group.items.length} เมนู)
                        </span>
                      </h2>
                      <span className="text-xs font-semibold opacity-75">
                        {catalogView === 'barista'
                          ? 'ดูสีแถบบนสุดก่อนหยิบแก้ว!'
                          : isReadOnly
                            ? 'โหมดดูข้อมูลอย่างเดียว'
                            : 'แตะปุ่มขนาดแก้วเพื่อสลับ 16/20 oz'}
                      </span>
                    </div>

                    {/* VIEW A: BARISTA BREWING CARDS (HUGE CUP SIZE + RECIPES, ZERO MONEY CLUTTER) */}
                    {catalogView === 'barista' ? (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {group.items.map((m) => {
                          const cupSize = m.menu.cupSize ?? '20oz';
                          const cupStyle = CUP_SIZE_STYLES[cupSize];
                          return (
                            <div
                              key={`bar-${m.menu.id}`}
                              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                            >
                              {/* Giant Color-Coded Cup Banner */}
                              <div
                                className={`flex items-center justify-between gap-2 px-4 py-3 ${cupStyle.bannerBg}`}
                              >
                                <h3 className="text-lg font-extrabold leading-tight">
                                  {m.menu.name}
                                </h3>
                                <span className="shrink-0 rounded-xl bg-white/20 px-3 py-1 text-base font-extrabold tracking-wide ring-1 ring-white/40">
                                  🥤 แก้ว {cupStyle.label}
                                </span>
                              </div>

                              {/* Big Readable Recipe List */}
                              <div className="space-y-3 p-4">
                                {m.menu.waterNote && (
                                  <div
                                    className={`rounded-xl border px-3 py-2 text-sm font-bold ${cupStyle.softTag}`}
                                  >
                                    💧 ฐานน้ำ: {m.menu.waterNote}
                                  </div>
                                )}

                                <ul className="divide-y divide-slate-100 text-sm">
                                  {m.lineCosts.map((lc, idx) => (
                                    <li
                                      key={`bar-lc-${idx}`}
                                      className="flex items-center justify-between gap-2 py-2"
                                    >
                                      <span className="font-semibold text-slate-800">
                                        {lc.ingredientName}
                                      </span>
                                      <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-0.5 text-base font-extrabold text-slate-900 tabular-nums">
                                        {lc.line.amount}{' '}
                                        {lc.line.unit === 'tbsp'
                                          ? 'ชต.'
                                          : lc.line.unit === 'ml'
                                            ? 'มล.'
                                            : lc.line.unit === 'piece'
                                              ? 'ตัก'
                                              : 'ก.'}
                                      </span>
                                    </li>
                                  ))}
                                </ul>

                                {m.menu.brewSteps && (
                                  <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                                    <strong className="text-slate-900">วิธีชง:</strong>{' '}
                                    {m.menu.brewSteps}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* VIEW B: PRICING & PROFIT CARDS WITH HIGH-VISIBILITY CUP BADGE */
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {group.items.map((m) => {
                          const isActive = m.menu.active !== false;
                          const isOpen = openRecipeId === m.menu.id;
                          const cupSize = m.menu.cupSize ?? '20oz';
                          const cupStyle = CUP_SIZE_STYLES[cupSize];
                          const grabCut = m.menu.sellingPrice * effectiveGpRate;
                          const shownCost = hiddenCosts.includeHiddenCosts
                            ? m.realTotalCost
                            : m.baselineTotalCost;
                          const shownProfit = m.activeNetProfit;

                          return (
                            <div
                              key={m.menu.id}
                              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition ${cupStyle.cardTopBorder} ${
                                isOpen
                                  ? 'border-emerald-400 ring-1 ring-emerald-200'
                                  : 'border-slate-200'
                              } ${!isActive ? 'opacity-55' : ''}`}
                            >
                              <div>
                                {/* Card Top: Big Prominent Cup Badge + Name + ON/OFF Pill */}
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      {isReadOnly ? (
                                        <span
                                          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 text-sm font-extrabold shadow-2xs ${cupStyle.solidBadge}`}
                                        >
                                          🥤 {cupStyle.label}
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onUpdateMenu(m.menu.id, {
                                              cupSize: cupSize === '16oz' ? '20oz' : '16oz',
                                            })
                                          }
                                          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 text-sm font-extrabold shadow-2xs transition ${cupStyle.solidBadge}`}
                                          title="คลิกเพื่อสลับขนาดแก้ว 16 oz ↔ 20 oz"
                                        >
                                          🥤 {cupStyle.label} ⇄
                                        </button>
                                      )}
                                    </div>
                                    <h3 className="mt-2 text-lg font-bold text-slate-900">
                                      {m.menu.name}
                                    </h3>
                                  </div>
                                  {!isReadOnly && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateMenu(m.menu.id, { active: !isActive })
                                      }
                                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                                        isActive
                                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                          : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                                      }`}
                                    >
                                      {isActive ? 'ขายอยู่' : 'ปิดไว้'}
                                    </button>
                                  )}
                                </div>

                                {/* Big Price Adjuster */}
                                <div className="mt-3.5 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
                                  <span className="text-sm font-medium text-slate-600">
                                    ขายบน Grab
                                  </span>
                                  {isReadOnly ? (
                                    <div className="text-xl font-extrabold text-slate-900 tabular-nums">
                                      {m.menu.sellingPrice} บ.
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2 tabular-nums">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateMenu(m.menu.id, {
                                            sellingPrice: Math.max(1, m.menu.sellingPrice - 1),
                                          })
                                        }
                                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white text-lg font-bold text-slate-700 hover:bg-slate-100"
                                        aria-label="ลดราคา 1 บาท"
                                      >
                                        -
                                      </button>
                                      <div className="min-w-[66px] text-center text-xl font-extrabold text-slate-900">
                                        {m.menu.sellingPrice} บ.
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateMenu(m.menu.id, {
                                            sellingPrice: m.menu.sellingPrice + 1,
                                          })
                                        }
                                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white text-lg font-bold text-slate-700 hover:bg-slate-100"
                                        aria-label="เพิ่มราคา 1 บาท"
                                      >
                                        +
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {/* HUGE Clear Profit Box */}
                                <div
                                  className={`mt-3 rounded-2xl p-4 text-center tabular-nums ${
                                    shownProfit >= 8
                                      ? 'bg-emerald-50 text-emerald-900'
                                      : shownProfit >= 0
                                        ? 'bg-amber-50 text-amber-900'
                                        : 'bg-rose-50 text-rose-900'
                                  }`}
                                >
                                  <div className="text-xs font-semibold opacity-80">
                                    {shownProfit >= 0
                                      ? 'เหลือกำไรเข้ากระเป๋า'
                                      : '⚠️ ขาดทุนต่อแก้ว!'}
                                  </div>
                                  <div className="mt-0.5 text-3xl font-extrabold">
                                    {shownProfit >= 0 ? '+' : ''}
                                    {shownProfit.toFixed(2)} บ.
                                  </div>
                                  <div className="mt-1.5 text-xs opacity-75">
                                    Grab หัก {grabCut.toFixed(2)} บ. · ต้นทุน+แก้ว{' '}
                                    {shownCost.toFixed(2)} บ.
                                  </div>
                                </div>
                              </div>

                              {/* Clean Recipe Toggle Button */}
                              <div className="mt-4">
                                <button
                                  type="button"
                                  onClick={() => setOpenRecipeId(isOpen ? null : m.menu.id)}
                                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                                >
                                  <span>
                                    {isOpen
                                      ? 'ซ่อนสูตรชง'
                                      : isReadOnly
                                        ? `ดูสูตรชง (${m.menu.recipe.length} อย่าง)`
                                        : `ดู / แก้สูตรชง (${m.menu.recipe.length} อย่าง)`}
                                  </span>
                                  {isOpen ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </button>

                                {/* Simple Plain-Thai Recipe Drawer */}
                                {isOpen && (
                                  <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-3 text-sm">
                                    {m.menu.brewSteps && (
                                      <p className="rounded-lg bg-amber-50/70 p-2.5 text-xs text-amber-950">
                                        <strong>วิธีชง:</strong> {m.menu.brewSteps}
                                      </p>
                                    )}

                                    <div className="space-y-2">
                                      {m.lineCosts.map((lc, idx) =>
                                        isReadOnly ? (
                                          <div
                                            key={`${lc.line.ingredientId}-${idx}`}
                                            className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                                          >
                                            <span className="font-semibold text-slate-800">
                                              {lc.ingredientName}
                                            </span>
                                            <span className="shrink-0 font-bold text-slate-700 tabular-nums">
                                              {lc.line.amount}{' '}
                                              {lc.line.unit === 'tbsp'
                                                ? 'ช้อนโต๊ะ'
                                                : lc.line.unit === 'ml'
                                                  ? 'มล.'
                                                  : lc.line.unit === 'piece'
                                                    ? 'ตัก/ชิ้น'
                                                    : 'กรัม'}{' '}
                                              <span className="text-emerald-700">
                                                ({lc.cost.toFixed(2)} บ.)
                                              </span>
                                            </span>
                                          </div>
                                        ) : (
                                          <div
                                            key={`${lc.line.ingredientId}-${idx}`}
                                            className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 text-xs"
                                          >
                                            <div className="min-w-0 flex-1">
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
                                                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 font-semibold text-slate-800"
                                              >
                                                {ingredients.map((ing) => (
                                                  <option key={ing.id} value={ing.id}>
                                                    {ing.name}
                                                  </option>
                                                ))}
                                              </select>
                                              <div className="mt-1.5 flex items-center gap-1.5">
                                                <input
                                                  type="number"
                                                  min={0}
                                                  step={0.5}
                                                  value={lc.line.amount}
                                                  onChange={(e) =>
                                                    handleUpdateRecipeLine(m.menu, idx, {
                                                      amount: Math.max(
                                                        0,
                                                        Number(e.target.value) || 0
                                                      ),
                                                    })
                                                  }
                                                  className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-bold tabular-nums"
                                                />
                                                <span className="text-slate-600">
                                                  {lc.line.unit === 'tbsp'
                                                    ? 'ช้อนโต๊ะ'
                                                    : lc.line.unit === 'ml'
                                                      ? 'มล.'
                                                      : lc.line.unit === 'piece'
                                                        ? 'ตัก/ชิ้น'
                                                        : 'กรัม'}
                                                </span>
                                                <span className="ml-auto font-bold text-emerald-700 tabular-nums">
                                                  {lc.cost.toFixed(2)} บ.
                                                </span>
                                              </div>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveRecipeLine(m.menu, idx)}
                                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                                              aria-label="ลบส่วนผสม"
                                            >
                                              <Trash2 className="h-4 w-4" />
                                            </button>
                                          </div>
                                        )
                                      )}
                                    </div>

                                    {!isReadOnly && (
                                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                                        <button
                                          type="button"
                                          onClick={() => handleAddRecipeLine(m.menu)}
                                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 font-bold text-emerald-800 hover:bg-emerald-100"
                                        >
                                          <Plus className="h-3.5 w-3.5" />
                                          ใส่ส่วนผสมเพิ่ม
                                        </button>
                                        <div className="flex gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => onDuplicateMenu(m.menu)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100"
                                          >
                                            <Copy className="h-3.5 w-3.5" />
                                            คัดลอก
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (window.confirm(`ลบเมนู "${m.menu.name}" ใช่ไหม?`)) {
                                                onDeleteMenu(m.menu.id);
                                              }
                                            }}
                                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-50"
                                          >
                                            ลบ
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2: ราคาของที่ซื้อ ================= */}
        {tab === 'costs' && (
          <div className="space-y-5">
            {/* 1 Calm Savings Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div>
                <div className="text-sm font-bold text-emerald-950 tabular-nums">
                  ค่าแก้ว+ฝา+หลอด+ถุง+น้ำแข็ง:{' '}
                  <span className="text-lg text-emerald-700">
                    20 oz = {packagingPerCup20.toFixed(2)} บ.
                  </span>{' '}
                  ·{' '}
                  <span className="text-lg text-sky-700">
                    16 oz = {packagingPerCup16.toFixed(2)} บ.
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {isReadOnly
                    ? 'ราคาต้นทุนล่าสุดของร้าน (ดูอย่างเดียว — แก้ไขได้เฉพาะคอมพิวเตอร์เครื่องหลัก)'
                    : 'แก้ราคาตามใบเสร็จที่คุณซื้อมาจริงได้เลย — กำไรทุกเมนูจะคำนวณใหม่ให้ทันที'}
                </p>
              </div>
              {!isReadOnly && (
                <div className="flex flex-wrap gap-2">
                  {!isUsingMakro ? (
                    <button
                      type="button"
                      onClick={onApplyMakroPreset}
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-emerald-700"
                    >
                      กดใช้ราคาแม็คโคร (20oz 3.21บ. / 16oz 2.82บ.)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onRestoreHandoffCosts}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      กลับไปใช้ราคาประมาณการเดิม (6.00 / 5.30 บ.)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenQuickAdd('ingredient')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
                  >
                    <Plus className="h-4 w-4" />
                    เพิ่มของที่ซื้อมาใหม่
                  </button>
                </div>
              )}
            </div>

            {/* Section 1: Cups, Lids, Ice */}
            <section className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                1. แก้ว ฝา หลอด ถุง และน้ำแข็ง
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {packaging
                  .filter((pkg) => !isReadOnly || pkg.active)
                  .map((pkg) => {
                    const unitCost = getPackagingItemUnitCost(pkg);
                    return (
                      <div
                        key={pkg.id}
                        className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs ${
                          pkg.active ? '' : 'opacity-55'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-base font-bold text-slate-900">
                            {!isReadOnly && (
                              <input
                                type="checkbox"
                                checked={pkg.active}
                                onChange={(e) =>
                                  onUpdatePackaging(pkg.id, { active: e.target.checked })
                                }
                                className="h-4 w-4 cursor-pointer accent-emerald-600"
                              />
                            )}
                            <span>{pkg.name}</span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                pkg.appliesTo === '16oz'
                                  ? 'bg-sky-100 text-sky-800'
                                  : pkg.appliesTo === '20oz'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {pkg.appliesTo === '16oz'
                                ? 'เฉพาะ 16 oz'
                                : pkg.appliesTo === '20oz'
                                  ? 'เฉพาะ 20 oz'
                                  : 'ใช้ทุกขนาด'}
                            </span>
                          </div>
                          <span className="shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-bold text-emerald-800 tabular-nums">
                            ตก{pkg.unitLabel}ละ {unitCost.toFixed(2)} บ.
                          </span>
                        </div>

                        {isReadOnly ? (
                          <div className="mt-2.5 text-sm text-slate-600 tabular-nums">
                            ซื้อแพ็กละ <strong className="text-slate-900">{pkg.packPrice} บ.</strong>{' '}
                            / ได้ <strong className="text-slate-900">{pkg.packQty}</strong>{' '}
                            {pkg.unitLabel}
                          </div>
                        ) : (
                          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                            <label>
                              <span className="font-medium text-slate-500">ซื้อมาแพ็กละ (บาท)</span>
                              <input
                                type="number"
                                min={0}
                                step={0.5}
                                value={pkg.packPrice}
                                onChange={(e) =>
                                  onUpdatePackaging(pkg.id, {
                                    packPrice: Math.max(0, Number(e.target.value) || 0),
                                    isEstimated: false,
                                  })
                                }
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-base font-bold tabular-nums"
                              />
                            </label>
                            <label>
                              <span className="font-medium text-slate-500">
                                ได้กี่{pkg.unitLabel}
                              </span>
                              <input
                                type="number"
                                min={1}
                                value={pkg.packQty}
                                onChange={(e) =>
                                  onUpdatePackaging(pkg.id, {
                                    packQty: Math.max(1, Number(e.target.value) || 1),
                                  })
                                }
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-base font-bold tabular-nums"
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </section>

            {/* Section 2: Raw Ingredients */}
            <section className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">2. วัตถุดิบชงน้ำ</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ingredients.map((ing) => {
                  const unitInfo = getIngredientUnitCost(ing);
                  const isDreamy = ing.id === 'dreamy';
                  const unitLabel =
                    ing.packUnit === 'piece'
                      ? ing.calcUnit === 'piece'
                        ? 'ตัก/ชิ้น'
                        : 'ลูก'
                      : ing.packUnit === 'g'
                        ? 'กรัม'
                        : 'มล.';

                  return (
                    <div
                      key={ing.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-base font-bold text-slate-900">{ing.name}</div>
                        <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 tabular-nums">
                          {unitInfo.costPerTbsp !== undefined
                            ? `ช้อนละ ${unitInfo.costPerTbsp.toFixed(2)} บ.`
                            : ing.calcUnit === 'piece'
                              ? `ตักละ ${unitInfo.costPerBaseUnit.toFixed(2)} บ.`
                              : `30 มล. = ${(unitInfo.costPerBaseUnit * 30).toFixed(2)} บ.`}
                        </span>
                      </div>

                      {!isReadOnly && isDreamy && (
                        <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => onUpdateIngredient('dreamy', { packSize: 400 })}
                            className={`rounded-xl px-3 py-1.5 font-bold ${
                              ing.packSize === 400
                                ? 'bg-amber-600 text-white'
                                : 'bg-amber-50 text-amber-900'
                            }`}
                          >
                            ถุงเล็ก 400 ก.
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateIngredient('dreamy', {
                                packSize: 1000,
                                isEstimated: false,
                              })
                            }
                            className={`rounded-xl px-3 py-1.5 font-bold ${
                              ing.packSize === 1000
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 text-emerald-900'
                            }`}
                          >
                            ถุงใหญ่ 1 กก. (ถูกกว่า!)
                          </button>
                        </div>
                      )}

                      {isReadOnly ? (
                        <div className="mt-2.5 text-sm text-slate-600 tabular-nums">
                          ซื้อมา <strong className="text-slate-900">{ing.packPrice} บ.</strong> /
                          ขนาด <strong className="text-slate-900">{ing.packSize}</strong>{' '}
                          {unitLabel}
                        </div>
                      ) : (
                        <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                          <label>
                            <span className="font-medium text-slate-500">ซื้อมากี่บาท</span>
                            <input
                              type="number"
                              min={0}
                              step={0.25}
                              value={ing.packPrice}
                              onChange={(e) =>
                                onUpdateIngredient(ing.id, {
                                  packPrice: Math.max(0, Number(e.target.value) || 0),
                                  isEstimated: false,
                                })
                              }
                              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-base font-bold tabular-nums"
                            />
                          </label>
                          <label>
                            <span className="font-medium text-slate-500">
                              ขนาด ({unitLabel})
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
                              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-base font-bold tabular-nums"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 3: ลองลดราคา / ยิงแอด ================= */}
        {tab === 'promo' && selectedMetrics && simResult && (
          <div className="space-y-5">
            {isReadOnly && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
                <Lock className="h-4 w-4 shrink-0" />
                <span>
                  โหมดทดลองคำนวณชั่วคราว — ลองกดปรับราคาและส่วนลดดูได้อิสระโดยไม่แก้ไขข้อมูลจริงของร้าน
                </span>
              </div>
            )}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left: Plain Button Controls */}
              <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
                {/* 1. Pick Drink */}
                <div>
                  <label className="block text-sm font-bold text-slate-800">
                    1. เลือกเมนูที่จะลองคิด
                  </label>
                  <select
                    value={selectedMetrics.menu.id}
                    onChange={(e) => {
                      const found = metricsList.find((m) => m.menu.id === e.target.value);
                      setSimMenuId(e.target.value);
                      if (found) setSimPrice(found.menu.sellingPrice + 10);
                    }}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-900"
                  >
                    {(isReadOnly ? activeMetricsList : metricsList).map((m) => (
                      <option key={m.menu.id} value={m.menu.id}>
                        {m.menu.name} (ปกติ {m.menu.sellingPrice} บาท)
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. List Price */}
                <div>
                  <span className="block text-sm font-bold text-slate-800">
                    2. ตั้งราคาขายบนแอป Grab
                  </span>
                  <div className="mt-2 flex items-center gap-2 sm:gap-3 tabular-nums">
                    <button
                      type="button"
                      onClick={() => setSimPrice((p) => Math.max(1, p - 5))}
                      className="h-12 w-14 shrink-0 rounded-xl border border-slate-300 bg-slate-50 text-lg font-bold hover:bg-slate-100"
                    >
                      -5
                    </button>
                    <input
                      type="number"
                      min={1}
                      value={simPrice}
                      onChange={(e) => setSimPrice(Math.max(1, Number(e.target.value) || 1))}
                      className="h-12 w-full min-w-0 flex-1 rounded-xl border-2 border-slate-300 text-center text-2xl font-extrabold text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setSimPrice((p) => p + 5)}
                      className="h-12 w-14 shrink-0 rounded-xl border border-slate-300 bg-slate-50 text-lg font-bold hover:bg-slate-100"
                    >
                      +5
                    </button>
                  </div>
                </div>

                {/* 3. Discount */}
                <div>
                  <span className="block text-sm font-bold text-slate-800">
                    3. ลดราคาให้ลูกค้า (ร้านออกเอง)
                  </span>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-sm font-bold">
                    {[0, 10, 15, 20].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setSimDiscountPct(pct)}
                        className={`rounded-xl py-3 transition ${
                          simDiscountPct === pct
                            ? 'bg-amber-500 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {pct === 0 ? 'ไม่ลด' : `ลด ${pct}%`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Grab Ad Choice */}
                <div>
                  <span className="block text-sm font-bold text-slate-800">
                    4. เปิดโฆษณา Grab หน้าค้นหาไหม?
                  </span>
                  <div className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => setSimAdMode('none')}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        simAdMode === 'none'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-bold">ไม่ยิงแอด</div>
                      <div className="text-xs opacity-75">จ่าย 0 บาท</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSimAdMode('manual10')}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        simAdMode === 'manual10'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-bold">ตั้งเอง 10% ✓</div>
                      <div className="text-xs text-emerald-700">ปลอดภัย (แนะนำ!)</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSimAdMode('auto32')}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        simAdMode === 'auto32'
                          ? 'border-rose-500 bg-rose-50 text-rose-950'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-bold">ปล่อยอัตโนมัติ</div>
                      <div className="text-xs text-rose-600">ระวัง! ~32 บ./บิล</div>
                    </button>
                  </div>
                </div>

                {/* 5. Cups per order */}
                <div>
                  <span className="block text-sm font-bold text-slate-800">
                    5. ลูกค้าสั่งกี่แก้วต่อรอบ?
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-sm font-bold">
                    <button
                      type="button"
                      onClick={() => setSimCupsPerOrder(1)}
                      className={`rounded-xl py-3 transition ${
                        simCupsPerOrder === 1
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      สั่ง 1 แก้ว
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimCupsPerOrder(2)}
                      className={`rounded-xl py-3 transition ${
                        simCupsPerOrder === 2
                          ? 'bg-indigo-600 text-white'
                          : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                      }`}
                    >
                      เซตคู่ 2 แก้ว (ช่วยหารค่าแอด!)
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: GIANT CRYSTAL-CLEAR ANSWER BOX */}
              <div
                className={`flex flex-col justify-between rounded-2xl border-2 p-6 shadow-xs lg:col-span-5 ${
                  simResult.isLoss
                    ? 'border-rose-400 bg-rose-50'
                    : 'border-emerald-400 bg-emerald-50'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    {simResult.isLoss ? (
                      <XCircle className="h-9 w-9 shrink-0 text-rose-600" />
                    ) : (
                      <CheckCircle2 className="h-9 w-9 shrink-0 text-emerald-600" />
                    )}
                    <div>
                      <div
                        className={`text-xl font-extrabold ${
                          simResult.isLoss ? 'text-rose-800' : 'text-emerald-900'
                        }`}
                      >
                        {simResult.isLoss ? 'ขาดทุน! อย่าตั้งแบบนี้' : 'ขายได้ ไม่ขาดทุน!'}
                      </div>
                      <div className="text-xs text-slate-600">
                        ลูกค้าจ่ายจริงแก้วละ{' '}
                        <strong className="text-slate-900">
                          {simResult.customerPaysPerCup.toFixed(0)} บาท
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`mt-5 rounded-2xl bg-white p-5 text-center shadow-2xs tabular-nums ${
                      simResult.isLoss ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-500">
                      {simResult.isLoss ? 'คุณจะขาดทุนแก้วละ' : 'คุณจะเหลือกำไรจริงแก้วละ'}
                    </div>
                    <div className="mt-1 text-4xl font-extrabold">
                      {simResult.profitPerCup >= 0 ? '+' : ''}
                      {simResult.profitPerCup.toFixed(2)} บ.
                    </div>
                  </div>

                  {/* Simple 4-line breakdown */}
                  <div className="mt-5 space-y-2 text-sm tabular-nums">
                    <div className="flex justify-between text-slate-700">
                      <span>ราคาขายบน Grab</span>
                      <strong>{simResult.listPrice} บ.</strong>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Grab หักค่าธรรมเนียม (32.1%)</span>
                      <span>-{simResult.grabFeePerCup.toFixed(2)} บ.</span>
                    </div>
                    {simResult.discountBaht > 0 && (
                      <div className="flex justify-between text-amber-800">
                        <span>ส่วนลดที่ลดให้ลูกค้า ({simDiscountPct}%)</span>
                        <span>-{simResult.discountBaht.toFixed(2)} บ.</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>ต้นทุนชง + ค่าแก้วน้ำแข็ง</span>
                      <span>-{simResult.cupCost.toFixed(2)} บ.</span>
                    </div>
                    {simResult.adPerCup > 0 && (
                      <div className="flex justify-between font-semibold text-rose-700">
                        <span>
                          ค่าโฆษณาเฉลี่ยต่อแก้ว
                          {simCupsPerOrder === 2 ? ' (หาร 2 แก้วแล้ว)' : ''}
                        </span>
                        <span>-{simResult.adPerCup.toFixed(2)} บ.</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 1-Click Safe Fix Button */}
                {simResult.safePrice10 !== null && simResult.profitPerCup < 10 && (
                  <div className="mt-6 border-t border-slate-200/80 pt-4">
                    <button
                      type="button"
                      onClick={() => setSimPrice(simResult.safePrice10!)}
                      className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-xs hover:bg-emerald-700"
                    >
                      กดปรับราคาเป็น {simResult.safePrice10} บ. (ให้ได้กำไร +10 บ./แก้ว)
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Plain-Thai Collapsible 4-Rule Ad Cheat Sheet */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <button
                type="button"
                onClick={() => setShowTips((v) => !v)}
                className="flex w-full items-center justify-between text-left text-sm font-bold text-slate-800"
              >
                <span>📌 จำง่ายๆ 4 ข้อ: เปิดโฆษณา Grab ยังไงไม่ให้ขาดทุน (จากคลิป @aezs.tk)</span>
                {showTips ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                )}
              </button>
              {showTips && (
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
                  <li>
                    <strong>ร้านใหม่ได้เครดิตยิงแอดฟรี 400 บาท</strong> (เช็กในอีเมล) และถ้าไม่มีคนสั่งจากแอด{' '}
                    <strong>จ่าย 0 บาท</strong> ไม่เสียเงินฟรี
                  </li>
                  <li>
                    <strong>ตั้งงบวันละ 200–300 บาท</strong> (เป็นเพดานสูงสุด ไม่ใช่เหมาจ่าย) และเปิดเฉพาะวันที่ร้านเปิด
                  </li>
                  <li>
                    <strong>สำคัญที่สุด:</strong> ตรงค่าโฆษณาต่อออเดอร์ <strong>ห้ามปล่อยอัตโนมัติ</strong>{' '}
                    (มีคนโดนเก็บ 30–41 บาทต่อบิล!) ให้กด <strong>&quot;กำหนดเอง&quot; ไม่เกิน 10%</strong>
                  </li>
                  <li>
                    <strong>ทำเซตคู่ 2 แก้วไว้บนสุดของร้าน</strong> ช่วยหารค่าโฆษณาลงครึ่งหนึ่งและทำให้กำไรปลอดภัยมาก
                  </li>
                </ol>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
