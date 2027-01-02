import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Coffee,
  Copy,
  ExternalLink,
  History,
  Link2,
  Lock,
  Megaphone,
  Pencil,
  Plus,
  Scale,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  CUP_SIZE_STYLES,
  DRINK_SUBCATEGORIES,
  getMenuMainGroup,
  MENU_CATEGORY_META,
  MENU_CATEGORY_ORDER,
  MENU_MAIN_GROUPS,
} from '../data/categories';
import {
  DELIVERY_PLATFORM_ORDER,
  DELIVERY_PLATFORMS,
  getPlatformInfo,
} from '../data/platforms';
import { getMenuImageUrl } from '../data/menuImages';
import {
  formatIngredientQuickUnitCost,
  getFriedIngredientSortOrder,
  getIngredientCatalogInfo,
  getPackagingCatalogInfo,
  PURCHASE_CATALOG_FILTERS,
  PURCHASE_GROUP_BADGES,
  type CatalogItemClassification,
  type PurchaseCatalogFilter,
} from '../data/purchaseCatalog';
import {
  getEffectiveGpRate,
  getIngredientUnitCost,
  getLaborPerCup,
  getMenuSellingPrice,
  getNetReceiveRate,
  getPackagingCostPerCup,
  getPackagingItemsForOrder,
  getPackagingItemUnitCost,
  getUtilitiesPerCup,
  type BreakEvenResult,
  type MenuMetrics,
  type WeightedAveragesResult,
} from '../lib/calculations';
import type {
  EquipmentItem,
  HiddenCostConfig,
  Ingredient,
  MenuCategory,
  MenuItem,
  MenuMainGroup,
  PackagingItem,
  RecipeLine,
  RecipeUnit,
  StoreSettings,
} from '../types/costing';
import type { QuickAddMode } from './QuickAddModal';
import type { CloudSyncStatus } from '../lib/supabaseClient';

interface SimpleModeViewProps {
  metricsList: MenuMetrics[];
  activeMetricsList: MenuMetrics[];
  weighted: WeightedAveragesResult;
  ingredients: Ingredient[];
  packaging: PackagingItem[];
  equipment: EquipmentItem[];
  breakEven: BreakEvenResult;
  settings: StoreSettings;
  hiddenCosts: HiddenCostConfig;
  onUpdateSettings: (patch: Partial<StoreSettings>) => void;
  isReadOnly: boolean;
  canPublishOnline: boolean;
  isPublishing: boolean;
  cloudSyncStatus: CloudSyncStatus;
  activityCount: number;
  onOpenHistory: () => void;
  onPublishOnline: () => void;
  onCopyOnlineLink: () => void;
  onOpenQuickAdd: (mode: QuickAddMode) => void;
  onDuplicateMenu: (menu: MenuItem) => void;
  onUpdateMenu: (id: string, patch: Partial<MenuItem>) => void;
  onDeleteMenu: (id: string) => void;
  onApplyPricingPlan: (plan: 'handoff' | 'promo_ready') => void;
  onUpdateHiddenCosts: (patch: Partial<HiddenCostConfig>) => void;
  onUpdateEquipment: (id: string, patch: Partial<EquipmentItem>) => void;
  onDeleteEquipment: (id: string) => void;
  onUpdateIngredient: (id: string, patch: Partial<Ingredient>) => void;
  onUpdatePackaging: (id: string, patch: Partial<PackagingItem>) => void;
  onApplyMakroPreset: () => void;
  onRestoreHandoffCosts: () => void;
}

type SimpleTab = 'menus' | 'costs' | 'capex' | 'promo';
type SimpleAdBidMode = 'safe10' | 'auto32';
type CatalogSubView = 'pricing' | 'barista';

const TIKTOK_AEZS_URL = 'https://www.tiktok.com/@aezs.tk/video/7535792974836321544';

export function SimpleModeView({
  metricsList,
  activeMetricsList,
  weighted,
  ingredients,
  packaging,
  equipment,
  breakEven,
  settings,
  hiddenCosts,
  onUpdateSettings,
  isReadOnly,
  canPublishOnline,
  isPublishing,
  cloudSyncStatus,
  activityCount,
  onOpenHistory,
  onPublishOnline,
  onCopyOnlineLink,
  onOpenQuickAdd,
  onDuplicateMenu,
  onUpdateMenu,
  onDeleteMenu,
  onApplyPricingPlan,
  onUpdateHiddenCosts,
  onUpdateEquipment,
  onDeleteEquipment,
  onUpdateIngredient,
  onUpdatePackaging,
  onApplyMakroPreset,
  onRestoreHandoffCosts,
}: SimpleModeViewProps) {
  const [tab, setTab] = useState<SimpleTab>('menus');
  const [catalogView, setCatalogView] = useState<CatalogSubView>('pricing');
  const [selectedMainGroup, setSelectedMainGroup] = useState<MenuMainGroup>('all');
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openRecipeId, setOpenRecipeId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{ src: string; name: string } | null>(null);

  // Tab 2 ("ราคาของที่ซื้อ") clean separated catalog state
  const [costFilter, setCostFilter] = useState<PurchaseCatalogFilter>('all');
  const [costSearch, setCostSearch] = useState<string>('');

  // Simple Tab 3 ("ยิงแอด Grab") state — flexible budget & per-order payment calibrated to @aezs.tk
  const [adBudgetCap, setAdBudgetCap] = useState<number>(300);
  const [adCupsPerOrder, setAdCupsPerOrder] = useState<1 | 2>(1);
  const [adBidMode, setAdBidMode] = useState<SimpleAdBidMode>('safe10');
  const [customCpoBaht, setCustomCpoBaht] = useState<number | null>(null);
  const [showExtraDiscount, setShowExtraDiscount] = useState<boolean>(false);
  const [extraDiscountPct, setExtraDiscountPct] = useState<0 | 10 | 15 | 20>(0);
  const [showStepGuide, setShowStepGuide] = useState<boolean>(true);

  // Easy Mode Promo Advisor state (Tab 3 primary hero!)
  const [promoMode, setPromoMode] = useState<'percent' | 'baht'>('percent');
  const [promoDiscountVal, setPromoDiscountVal] = useState<number>(10);
  const [promoMaxBaht, setPromoMaxBaht] = useState<number>(15);
  const [promoMinOrder, setPromoMinOrder] = useState<number>(90);
  const [showAdsSimulator, setShowAdsSimulator] = useState<boolean>(false);

  // Easy Mode Drink + Fried Combo Builder state (Tab 3)
  const [comboItem1Id, setComboItem1Id] = useState<string>('thai_tea_iced');
  const [comboItem2Id, setComboItem2Id] = useState<string>('french_fries');
  const [comboPrice, setComboPrice] = useState<number>(89);
  const [comboApply10Pct, setComboApply10Pct] = useState<boolean>(false);

  const effectiveGpRate = getEffectiveGpRate(settings.gpPercent, settings.vatOnGpPercent);
  const effectiveGpPctText = Number((effectiveGpRate * 100).toFixed(2)).toString();
  const netReceiveRate = getNetReceiveRate(settings);
  const activePlatform = getPlatformInfo(settings.platform);
  const packagingPerCup20 = getPackagingCostPerCup(packaging, '20oz');
  const packagingPerCup16 = getPackagingCostPerCup(packaging, '16oz');
  const isUsingMakro = packagingPerCup20 < 4.5;
  const includeUtilities = hiddenCosts.includeUtilities !== false;
  const utilitiesPerCup = getUtilitiesPerCup(hiddenCosts);
  const laborPerCup = getLaborPerCup(hiddenCosts);
  const avgWastePerCup = weighted.avgRawIngredientCost * (hiddenCosts.wastePercent / 100);
  const totalHiddenAvg = avgWastePerCup + utilitiesPerCup + laborPerCup;

  const disposablePerOrder = useMemo(() => {
    const buildSummary = (items: PackagingItem[]) => {
      const lines = items.map((item) => ({
        id: item.id,
        name: item.name,
        cost: getPackagingItemUnitCost(item),
      }));
      const total = lines.reduce((sum, l) => sum + l.cost, 0);
      return { lines, total };
    };
    const carryBagItem = packaging.find((p) => p.id === 'carry_bag' && p.active);
    const dipCupItem = packaging.find((p) => p.id === 'dip_cup' && p.active);
    return {
      drink20: buildSummary(getPackagingItemsForOrder(packaging, '20oz', 'tea')),
      drink16: buildSummary(getPackagingItemsForOrder(packaging, '16oz', 'coffee')),
      fries: buildSummary(getPackagingItemsForOrder(packaging, '20oz', 'fried', 'fries')),
      wonton: buildSummary(getPackagingItemsForOrder(packaging, '20oz', 'fried', 'wonton')),
      toast: buildSummary(getPackagingItemsForOrder(packaging, '20oz', 'other', 'toast')),
      carryBagCost: carryBagItem ? getPackagingItemUnitCost(carryBagItem) : 0,
      dipCupCost: dipCupItem ? getPackagingItemUnitCost(dipCupItem) : 0,
    };
  }, [packaging]);

  const purchaseCatalog = useMemo(() => {
    const q = costSearch.trim().toLowerCase();
    const visiblePkg = packaging
      .filter((pkg) => !isReadOnly || pkg.active)
      .map((pkg) => ({ item: pkg, info: getPackagingCatalogInfo(pkg) }));
    const visibleIng = ingredients.map((ing) => ({
      item: ing,
      info: getIngredientCatalogInfo(ing),
    }));

    const matchesQuery = (name: string, note?: string) =>
      !q || name.toLowerCase().includes(q) || (note ?? '').toLowerCase().includes(q);

    const filteredPkg = visiblePkg.filter(({ item }) => matchesQuery(item.name, item.note));
    const filteredIng = visibleIng.filter(({ item }) => matchesQuery(item.name, item.note));

    const drinkPkg = filteredPkg.filter(({ info }) => info.primarySection === 'drink');
    const friedPkg = filteredPkg.filter(({ info }) => info.primarySection === 'fried');
    const toastPkg = filteredPkg.filter(({ info }) => info.primarySection === 'toast');

    const drinkIng = filteredIng.filter(({ info }) => info.primarySection === 'drink');
    const friedIng = filteredIng
      .filter(({ info }) => info.primarySection === 'fried')
      .sort((a, b) => getFriedIngredientSortOrder(a.info) - getFriedIngredientSortOrder(b.info));
    const toastIng = filteredIng.filter(({ info }) => info.primarySection === 'toast');

    const sharedPkg = filteredPkg.filter(({ info }) => info.isShared);
    const sharedIng = filteredIng.filter(({ info }) => info.isShared);

    const toastReusableIng = visibleIng.filter(
      ({ info }) => info.primarySection !== 'toast' && info.groups.includes('toast')
    );

    const counts: Record<PurchaseCatalogFilter, number> = {
      all: visiblePkg.length + visibleIng.length,
      drink:
        visiblePkg.filter(({ info }) => info.primarySection === 'drink').length +
        visibleIng.filter(({ info }) => info.primarySection === 'drink').length,
      fried:
        visiblePkg.filter(({ info }) => info.primarySection === 'fried').length +
        visibleIng.filter(({ info }) => info.primarySection === 'fried').length,
      toast:
        visiblePkg.filter(({ info }) => info.primarySection === 'toast').length +
        visibleIng.filter(({ info }) => info.primarySection === 'toast').length,
      shared:
        visiblePkg.filter(({ info }) => info.isShared).length +
        visibleIng.filter(({ info }) => info.isShared).length,
    };

    const verifiedCount =
      visiblePkg.filter(({ item }) => !item.isEstimated).length +
      visibleIng.filter(({ item }) => !item.isEstimated).length;
    const estimatedCount = visiblePkg.length + visibleIng.length - verifiedCount;

    return {
      drinkPkg,
      friedPkg,
      toastPkg,
      drinkIng,
      friedIng,
      toastIng,
      sharedPkg,
      sharedIng,
      toastReusableIng,
      counts,
      verifiedCount,
      estimatedCount,
      totalFiltered: filteredPkg.length + filteredIng.length,
    };
  }, [packaging, ingredients, isReadOnly, costSearch]);

  const renderPackagingCard = (pkg: PackagingItem, info: CatalogItemClassification) => {
    const rawUnitCost = pkg.packQty > 0 ? Math.max(0, pkg.packPrice) / pkg.packQty : 0;
    const sharedLabels = info.groups.map((g) => PURCHASE_GROUP_BADGES[g].label).join(' · ');
    return (
      <div
        key={pkg.id}
        className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition sm:p-5 ${
          pkg.active ? '' : 'opacity-60'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            {!isReadOnly && (
              <input
                type="checkbox"
                checked={pkg.active}
                onChange={(e) => onUpdatePackaging(pkg.id, { active: e.target.checked })}
                aria-label={`เปิดใช้งาน ${pkg.name}`}
                className="mt-1.5 h-4 w-4 shrink-0 cursor-pointer accent-emerald-600"
              />
            )}
            <div className="min-w-0 flex-1">
              {isReadOnly ? (
                <div className="text-lg font-extrabold leading-snug text-slate-950">{pkg.name}</div>
              ) : (
                <input
                  type="text"
                  value={pkg.name}
                  onChange={(e) => onUpdatePackaging(pkg.id, { name: e.target.value })}
                  aria-label={`แก้ไขชื่อ ${pkg.name}`}
                  title="คลิกเพื่อแก้ไขชื่อรายการ"
                  className="w-full min-w-0 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-lg font-extrabold leading-snug text-slate-950 transition hover:border-slate-300 hover:bg-slate-50 focus:border-emerald-500 focus:bg-white focus:px-2 focus:outline-none"
                />
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {pkg.isEstimated ? (
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                    ~ ค่าประมาณ
                  </span>
                ) : (
                  <span className="text-xs font-bold text-emerald-700">✓ บิลจริง</span>
                )}
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                    info.isShared
                      ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200/80'
                      : pkg.appliesTo === '16oz'
                        ? 'bg-sky-100 text-sky-900'
                        : pkg.appliesTo === '20oz'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {info.isShared
                    ? `♻️ ใช้ร่วม: ${sharedLabels}`
                    : pkg.appliesTo === '16oz'
                      ? 'เฉพาะ 16 oz'
                      : pkg.appliesTo === '20oz'
                        ? 'เฉพาะ 20 oz'
                        : 'ใช้ทุกขนาดน้ำ'}
                </span>
              </div>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-xl px-3 py-1.5 text-sm font-black shadow-2xs tabular-nums sm:text-base ${
              pkg.active ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
            }`}
          >
            ตก{pkg.unitLabel}ละ {rawUnitCost.toFixed(2)} บ.
            {!pkg.active && <span className="ml-1 text-xs font-bold">(ปิดอยู่)</span>}
          </span>
        </div>

        {isReadOnly ? (
          <div className="mt-3 text-sm font-medium text-slate-700 tabular-nums">
            ซื้อแพ็กละ <strong className="text-base font-black text-slate-950">{pkg.packPrice} บ.</strong> / ได้{' '}
            <strong className="text-base font-black text-slate-950">{pkg.packQty}</strong> {pkg.unitLabel}
          </div>
        ) : (
          <div className="mt-3.5 grid grid-cols-2 gap-3">
            <label>
              <span className="text-xs font-bold text-slate-600">ซื้อมาแพ็กละ (บาท)</span>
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
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-right text-xl font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </label>
            <label>
              <span className="text-xs font-bold text-slate-600">ได้กี่{pkg.unitLabel}</span>
              <input
                type="number"
                min={1}
                value={pkg.packQty}
                onChange={(e) =>
                  onUpdatePackaging(pkg.id, {
                    packQty: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-right text-xl font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </label>
          </div>
        )}
        {pkg.note && <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{pkg.note}</p>}
      </div>
    );
  };

  const renderIngredientCard = (ing: Ingredient, info: CatalogItemClassification) => {
    const unitInfo = getIngredientUnitCost(ing);
    const isDreamy = ing.id === 'dreamy';
    const unitLabel =
      ing.packUnit === 'piece'
        ? ing.calcUnit === 'piece'
          ? 'แผ่น/ชิ้น'
          : 'ลูก'
        : ing.packUnit === 'g'
          ? 'กรัม'
          : 'มล.';
    const sharedLabels = info.groups.map((g) => PURCHASE_GROUP_BADGES[g].label).join(' · ');

    return (
      <div
        key={ing.id}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            {isReadOnly ? (
              <div className="text-lg font-extrabold leading-snug text-slate-950">{ing.name}</div>
            ) : (
              <input
                type="text"
                value={ing.name}
                onChange={(e) => onUpdateIngredient(ing.id, { name: e.target.value })}
                aria-label={`แก้ไขชื่อวัตถุดิบ ${ing.name}`}
                title="คลิกเพื่อแก้ไขชื่อวัตถุดิบ"
                className="w-full min-w-0 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-lg font-extrabold leading-snug text-slate-950 transition hover:border-slate-300 hover:bg-slate-50 focus:border-emerald-500 focus:bg-white focus:px-2 focus:outline-none"
              />
            )}
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {ing.isEstimated ? (
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                  ~ ค่าประมาณ
                </span>
              ) : (
                <span className="text-xs font-bold text-emerald-700">✓ บิลจริง</span>
              )}
              {info.isShared ? (
                <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800 ring-1 ring-teal-200/80">
                  ♻️ ใช้ร่วม: {sharedLabels}
                </span>
              ) : (
                info.groups.map((g) => (
                  <span
                    key={`${ing.id}-g-${g}`}
                    className={`rounded-md px-2 py-0.5 text-xs font-bold ${PURCHASE_GROUP_BADGES[g].badgeClass}`}
                  >
                    {PURCHASE_GROUP_BADGES[g].emoji} {PURCHASE_GROUP_BADGES[g].label}
                  </span>
                ))
              )}
            </div>
          </div>
          <span className="shrink-0 rounded-xl bg-slate-900 px-3 py-1.5 text-sm font-black text-white shadow-2xs tabular-nums sm:text-base">
            {formatIngredientQuickUnitCost(ing, unitInfo)}
          </span>
        </div>

        {!isReadOnly && isDreamy && (
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => onUpdateIngredient('dreamy', { packSize: 400 })}
              className={`rounded-xl px-3 py-1.5 font-bold ${
                ing.packSize === 400 ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-900'
              }`}
            >
              400 ก.
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateIngredient('dreamy', { packSize: 1000, isEstimated: false })
              }
              className={`rounded-xl px-3 py-1.5 font-bold ${
                ing.packSize === 1000 ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-900'
              }`}
            >
              1 กก.
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateIngredient('dreamy', {
                  packPrice: 129,
                  packSize: 1350,
                  isEstimated: false,
                })
              }
              className={`rounded-xl px-3 py-1.5 font-bold ${
                ing.packSize === 1350 ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-900'
              }`}
            >
              1,350 ก. แม็คโคร (129 บ.)
            </button>
          </div>
        )}

        {isReadOnly ? (
          <div className="mt-3 text-sm font-medium text-slate-700 tabular-nums">
            ซื้อมา <strong className="text-base font-black text-slate-950">{ing.packPrice} บ.</strong> / ขนาด{' '}
            <strong className="text-base font-black text-slate-950">{ing.packSize}</strong> {unitLabel}
          </div>
        ) : (
          <div className="mt-3.5 grid grid-cols-2 gap-3">
            <label>
              <span className="text-xs font-bold text-slate-600">ซื้อมากี่บาท</span>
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
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-right text-xl font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </label>
            <label>
              <span className="text-xs font-bold text-slate-600">ขนาด ({unitLabel})</span>
              <input
                type="number"
                min={1}
                value={ing.packSize}
                onChange={(e) =>
                  onUpdateIngredient(ing.id, {
                    packSize: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-right text-xl font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </label>
          </div>
        )}
        {ing.note && <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{ing.note}</p>}
      </div>
    );
  };

  const platformComparison = useMemo(() => {
    const source = activeMetricsList.length > 0 ? activeMetricsList : metricsList;
    return DELIVERY_PLATFORM_ORDER.map((pid) => {
      const p = DELIVERY_PLATFORMS[pid];
      const effRate = getEffectiveGpRate(p.defaultGpPercent, p.defaultVatPercent);
      let sumProfit = 0;
      let sumDeduct = 0;
      for (const m of source) {
        const price = getMenuSellingPrice(m.menu, pid);
        const cost = hiddenCosts.includeHiddenCosts ? m.realTotalCost : m.baselineTotalCost;
        sumProfit += price * (1 - effRate) - cost;
        sumDeduct += price * effRate;
      }
      const denom = Math.max(1, source.length);
      return {
        platform: p,
        avgProfit: sumProfit / denom,
        deductBaht: sumDeduct / denom,
      };
    });
  }, [activeMetricsList, metricsList, hiddenCosts.includeHiddenCosts]);

  const handleSetPlatformPrice = (menu: MenuItem, nextPrice: number) => {
    if (activePlatform.id === 'grab') {
      onUpdateMenu(menu.id, { sellingPrice: nextPrice });
    } else {
      onUpdateMenu(menu.id, {
        platformPrices: {
          ...(menu.platformPrices ?? {}),
          [activePlatform.id]: nextPrice,
        },
      });
    }
  };

  const handleClearPlatformPrice = (menu: MenuItem) => {
    if (activePlatform.id === 'grab' || !menu.platformPrices) return;
    const nextMap = { ...menu.platformPrices };
    delete nextMap[activePlatform.id];
    onUpdateMenu(menu.id, { platformPrices: nextMap });
  };

  const handleBumpShopeeAll = (delta: number) => {
    const targetList = activeMetricsList.length > 0 ? activeMetricsList : metricsList;
    for (const m of targetList) {
      const nextPrice = Math.max(1, m.menu.sellingPrice + delta);
      onUpdateMenu(m.menu.id, {
        platformPrices: {
          ...(m.menu.platformPrices ?? {}),
          shopeefood: nextPrice,
        },
      });
    }
  };

  const easyComboResult = useMemo(() => {
    const pool = activeMetricsList.length > 0 ? activeMetricsList : metricsList;
    const item1 = pool.find((m) => m.menu.id === comboItem1Id) ?? pool[0];
    const item2 =
      pool.find((m) => m.menu.id === comboItem2Id) ??
      pool.find((m) => m.menu.category === 'fried') ??
      pool[1] ??
      pool[0];
    if (!item1 || !item2) return null;

    const p1 = item1.effectiveSellingPrice ?? item1.menu.sellingPrice;
    const p2 = item2.effectiveSellingPrice ?? item2.menu.sellingPrice;
    const regularSum = p1 + p2;
    const cost1 = hiddenCosts.includeHiddenCosts ? item1.realTotalCost : item1.baselineTotalCost;
    const cost2 = hiddenCosts.includeHiddenCosts ? item2.realTotalCost : item2.baselineTotalCost;
    const totalCost = cost1 + cost2;
    const safeComboPrice = Math.max(0, comboPrice);
    const promoDisc =
      comboApply10Pct && safeComboPrice >= 90 ? Math.min(15, safeComboPrice * 0.1) : 0;
    const netReceive = safeComboPrice * netReceiveRate - promoDisc;
    const netProfit = netReceive - totalCost;

    return {
      item1,
      item2,
      regularSum,
      customerSaves: Math.max(0, regularSum - (safeComboPrice - promoDisc)),
      totalCost,
      promoDisc,
      netReceive,
      netProfit,
      reachesPromoMin90: safeComboPrice >= 90,
      isLoss: netProfit < 0,
    };
  }, [
    activeMetricsList,
    metricsList,
    comboItem1Id,
    comboItem2Id,
    comboPrice,
    comboApply10Pct,
    hiddenCosts.includeHiddenCosts,
    netReceiveRate,
  ]);

  const catalogSourceList =
    isReadOnly || catalogView === 'barista' ? activeMetricsList : metricsList;

  const categoryCounts = useMemo(() => {
    const counts: Record<MenuCategory, number> = {
      tea: 0,
      coffee: 0,
      cocoa: 0,
      milk: 0,
      soda: 0,
      fried: 0,
      other: 0,
    };
    for (const m of catalogSourceList) {
      counts[m.menu.category] = (counts[m.menu.category] ?? 0) + 1;
    }
    return counts;
  }, [catalogSourceList]);

  const mainGroupCounts = useMemo(() => {
    const counts: Record<MenuMainGroup, number> = {
      all: catalogSourceList.length,
      drink: 0,
      fried: 0,
      other: 0,
    };
    for (const m of catalogSourceList) {
      const grp = getMenuMainGroup(m.menu.category);
      counts[grp] += 1;
    }
    return counts;
  }, [catalogSourceList]);

  const groupedCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let catsToShow: MenuCategory[];
    if (selectedMainGroup === 'fried') {
      catsToShow = ['fried'];
    } else if (selectedMainGroup === 'other') {
      catsToShow = ['other'];
    } else if (selectedMainGroup === 'drink') {
      catsToShow =
        selectedCategory === 'all'
          ? DRINK_SUBCATEGORIES.filter((cat) => categoryCounts[cat] > 0)
          : [selectedCategory];
    } else {
      catsToShow =
        selectedCategory === 'all'
          ? MENU_CATEGORY_ORDER.filter((cat) => categoryCounts[cat] > 0)
          : [selectedCategory];
    }
    return catsToShow
      .map((cat) => ({
        category: cat,
        meta: MENU_CATEGORY_META[cat],
        items: catalogSourceList.filter(
          (m) => m.menu.category === cat && (!q || m.menu.name.toLowerCase().includes(q))
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [catalogSourceList, selectedMainGroup, selectedCategory, categoryCounts, searchQuery]);

  // Instant All-Menu GrabAds Plan (calibrated directly to @aezs.tk clip + shop data)
  const adPlan = useMemo(() => {
    const adMenus = activeMetricsList.length > 0 ? activeMetricsList : metricsList;
    const discFrac = extraDiscountPct / 100;
    const avgPrice = weighted.avgPrice > 0 ? weighted.avgPrice : 45;
    const avgCost = weighted.avgActiveCost;
    const avgBill = avgPrice * adCupsPerOrder * (1 - discFrac);

    // Recommended <= 10% Baht cap + user's chosen manual payment per order
    const recommendedCapBaht = Math.max(4, Math.round(avgBill * 0.1));
    const activeManualBaht = customCpoBaht ?? recommendedCapBaht;
    const cpoPerOrder = adBidMode === 'safe10' ? activeManualBaht : 32;
    const cpoPctOfBill = avgBill > 0 ? (cpoPerOrder / avgBill) * 100 : 0;
    const adPerCup = cpoPerOrder / adCupsPerOrder;

    // Continuous order scaling calibrated to @aezs.tk GrabMerchant screen (300->58-71/wk, 500->97-119/wk)
    const safeBudget = Math.max(0, adBudgetCap);
    const weeklyMin = safeBudget > 0 ? Math.max(1, Math.round(safeBudget * 0.194)) : 0;
    const weeklyMax = safeBudget > 0 ? Math.max(weeklyMin + 1, Math.round(safeBudget * 0.237)) : 0;
    const weeklyRange =
      safeBudget > 0 ? `${weeklyMin}–${weeklyMax} บิล/สัปดาห์` : '0 บิล/สัปดาห์';
    const estOrdersPerDay =
      safeBudget > 0 ? Math.max(1, Math.round((weeklyMin + weeklyMax) / 2 / 7)) : 0;

    const estDailyAdSpend =
      safeBudget === 0 || cpoPerOrder === 0
        ? 0
        : Math.min(safeBudget, estOrdersPerDay * cpoPerOrder);

    const freeCreditBaht = 400;
    const freeOrdersCount = cpoPerOrder > 0 ? Math.floor(freeCreditBaht / cpoPerOrder) : 0;
    const freeDaysCount =
      estDailyAdSpend > 0 ? Math.max(1, Math.floor(freeCreditBaht / estDailyAdSpend)) : 0;

    const avgProfitPerCupWithAd =
      avgPrice * netReceiveRate - avgPrice * discFrac - avgCost - adPerCup;
    const estDailyProfit =
      safeBudget > 0 ? avgProfitPerCupWithAd * adCupsPerOrder * estOrdersPerDay : 0;

    const denom = netReceiveRate - discFrac;
    const menuRows = adMenus.map((m) => {
      const cupCost = hiddenCosts.includeHiddenCosts
        ? m.realTotalCost
        : m.baselineTotalCost;
      const shownPrice = m.effectiveSellingPrice ?? m.menu.sellingPrice;
      const discountBaht = shownPrice * discFrac;
      const profitWithAd = shownPrice * netReceiveRate - discountBaht - cupCost - adPerCup;
      const safePrice10 =
        denom > 0.05 ? Math.ceil((cupCost + adPerCup + 10) / denom) : null;

      return {
        metrics: m,
        cupCost,
        profitWithAd,
        safePrice10,
      };
    });

    const safeCount = menuRows.filter((r) => r.profitWithAd >= 0).length;

    const avgProfitBeforePromo = avgPrice * netReceiveRate - avgCost;
    const calcPromoBill = (itemCount: number) => {
      const bill = Math.max(promoMinOrder, Math.round(avgPrice * itemCount));
      const actualItems = Math.max(itemCount, Math.ceil(bill / Math.max(1, avgPrice)));
      const rawDisc =
        promoMode === 'percent' ? bill * (Math.max(0, promoDiscountVal) / 100) : Math.max(0, promoDiscountVal);
      const appliedDisc =
        bill >= promoMinOrder
          ? promoMode === 'percent' && promoMaxBaht > 0
            ? Math.min(promoMaxBaht, rawDisc)
            : rawDisc
          : 0;
      const netReceive = bill * netReceiveRate - appliedDisc;
      const totalCost = avgCost * actualItems;
      const netProfit = netReceive - totalCost;
      return {
        items: actualItems,
        bill,
        appliedDisc,
        netReceive,
        totalCost,
        netProfit,
        isLoss: netProfit < 0,
      };
    };

    return {
      avgPrice,
      avgBill,
      recommendedCapBaht,
      activeManualBaht,
      cpoPerOrder,
      cpoPctOfBill,
      adPerCup,
      safeBudget,
      estOrdersPerDay,
      weeklyRange,
      estDailyAdSpend,
      freeCreditBaht,
      freeOrdersCount,
      freeDaysCount,
      avgProfitPerCupWithAd,
      avgProfitBeforePromo,
      promoBill2: calcPromoBill(2),
      promoBill3: calcPromoBill(3),
      estDailyProfit,
      menuRows,
      safeCount,
      isOverallLoss: avgProfitPerCupWithAd < 0,
    };
  }, [
    activeMetricsList,
    metricsList,
    weighted,
    hiddenCosts.includeHiddenCosts,
    netReceiveRate,
    adBudgetCap,
    adCupsPerOrder,
    adBidMode,
    customCpoBaht,
    extraDiscountPct,
    promoMode,
    promoDiscountVal,
    promoMaxBaht,
    promoMinOrder,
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
              <h1 className="text-lg font-black tracking-tight text-slate-950 sm:text-xl">
                คำนวณต้นทุนร้าน (น้ำ · ของทอด · ขนมปัง)
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
                <span>
                  ขายผ่าน <strong className="text-slate-900">{activePlatform.name}</strong> (หัก{' '}
                  {effectiveGpPctText}%)
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    cloudSyncStatus === 'synced'
                      ? 'bg-emerald-50 text-emerald-700'
                      : cloudSyncStatus === 'saving'
                        ? 'bg-amber-50 text-amber-700'
                        : cloudSyncStatus === 'connecting'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      cloudSyncStatus === 'synced'
                        ? 'bg-emerald-500'
                        : cloudSyncStatus === 'saving'
                          ? 'animate-pulse bg-amber-500'
                          : cloudSyncStatus === 'connecting'
                            ? 'animate-pulse bg-slate-400'
                            : 'bg-rose-500'
                    }`}
                  />
                  {cloudSyncStatus === 'synced'
                    ? 'ซิงก์สดทุกเครื่อง'
                    : cloudSyncStatus === 'saving'
                      ? 'กำลังซิงก์...'
                      : cloudSyncStatus === 'connecting'
                        ? 'กำลังเชื่อมคลาวด์...'
                        : 'ออฟไลน์'}
                </span>
              </div>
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
                {canPublishOnline && (
                  <button
                    type="button"
                    disabled={isPublishing}
                    onClick={onPublishOnline}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60 sm:text-sm"
                    title="บันทึกข้อมูลล่าสุดเป็นค่าเริ่มต้นบนเว็บออนไลน์ทันที"
                  >
                    <CloudUpload className="h-4 w-4" />
                    <span>{isPublishing ? 'กำลังอัปเดต...' : 'อัปเดตเว็บ'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
                  title="ดูประวัติการแก้ไขและจดบันทึกของร้าน"
                >
                  <History className="h-4 w-4 text-slate-600" />
                  <span>ประวัติ</span>
                  {activityCount > 0 && (
                    <span className="rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                      {activityCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onCopyOnlineLink}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 transition hover:bg-sky-100 sm:text-sm"
                  title="คัดลอกลิงก์ส่วนตัวของร้านสำหรับส่งให้คนอื่น"
                >
                  <Link2 className="h-4 w-4" />
                  <span className="hidden sm:inline">แชร์ลิงก์</span>
                </button>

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
        {/* Offline / Error State Banner */}
        {cloudSyncStatus === 'offline' && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>
              ขาดการเชื่อมต่อคลาวด์ชั่วคราว — การแก้ไขยังถูกบันทึกไว้ในเครื่องนี้ และจะซิงก์ให้อัตโนมัติเมื่ออินเทอร์เน็ตกลับมาครับ
            </span>
          </div>
        )}

        {/* 4 BIG CALM TABS */}
        <nav className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setTab('menus')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-extrabold transition sm:text-base ${
              tab === 'menus'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Coffee className="h-5 w-5 shrink-0" />
            <span>เมนู &amp; กำไร</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('costs')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-extrabold transition sm:text-base ${
              tab === 'costs'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <ShoppingBag className="h-5 w-5 shrink-0" />
            <span>ราคาของที่ซื้อ</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('capex')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-extrabold transition sm:text-base ${
              tab === 'capex'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Scale className="h-5 w-5 shrink-0" />
            <span>ทุนจม &amp; คุ้มทุน</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('promo')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-extrabold transition sm:text-base ${
              tab === 'promo'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Megaphone className="h-5 w-5 shrink-0" />
            <span>แนะนำโปร &amp; จัดเซต</span>
          </button>
        </nav>

        {/* 3-Platform Switcher: Only on Menus & Promo tabs */}
        {(tab === 'menus' || tab === 'promo') && (
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800 sm:text-sm">
                🛵 เลือกแอปที่กำลังคิดราคา (สลับค่า GP+VAT ให้อัตโนมัติ)
              </span>
              <span className="text-xs font-bold text-slate-600 tabular-nums">
                หักจริง {effectiveGpPctText}% · ร้านรับสุทธิ{' '}
                {(netReceiveRate * 100).toFixed(2).replace(/\.00$/, '')}%
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 tabular-nums">
              {DELIVERY_PLATFORM_ORDER.map((pid) => {
                const p = DELIVERY_PLATFORMS[pid];
                const isSelected = activePlatform.id === pid;
                const comp = platformComparison.find((c) => c.platform.id === pid);
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        platform: pid,
                        gpPercent: p.defaultGpPercent,
                        vatOnGpPercent: p.defaultVatPercent,
                      })
                    }
                    className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                      isSelected
                        ? p.activeButtonClass
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-sm font-black">{p.name}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                        }`}
                      >
                        หัก {p.effectiveGpPct}%
                      </span>
                    </div>
                    <div
                      className={`mt-1 text-xs font-bold ${
                        isSelected ? 'text-white/95' : 'text-slate-600'
                      }`}
                    >
                      กำไรเฉลี่ย{' '}
                      {comp
                        ? `${comp.avgProfit >= 0 ? '+' : ''}${comp.avgProfit.toFixed(2)} บ.`
                        : '—'}
                    </div>
                  </button>
                );
              })}
            </div>
            {!isReadOnly && activePlatform.id === 'shopeefood' && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50/80 px-3 py-2 text-xs">
                <span className="font-semibold text-orange-950">
                  💡 ShopeeFood หัก GP 34.24% (แพงกว่า Grab ~1 บ./แก้ว) — ตั้งราคาแยกเฉพาะ ShopeeFood ได้เลยโดยไม่กระทบ Grab
                </span>
                <button
                  type="button"
                  onClick={() => handleBumpShopeeAll(3)}
                  className="shrink-0 rounded-lg bg-orange-500 px-3 py-1.5 font-extrabold text-white shadow-2xs hover:bg-orange-600"
                >
                  + บวก ShopeeFood +3 บ. ทุกเมนู
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 1: เมนู & กำไร ================= */}
        {tab === 'menus' && (
          <div className="space-y-4">
            {/* View Switcher + Instant Search + Cup Size Color Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <div className="inline-flex w-full rounded-xl bg-slate-100 p-1 text-xs font-bold sm:w-auto sm:text-sm">
                <button
                  type="button"
                  onClick={() => setCatalogView('pricing')}
                  className={`flex-1 rounded-lg px-3 py-1.5 transition sm:flex-initial ${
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
                  className={`flex-1 rounded-lg px-3 py-1.5 transition sm:flex-initial ${
                    catalogView === 'barista'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  🧋 ดูสูตรชง / ทอด
                </button>
              </div>

              {/* Instant Menu Search */}
              <div className="relative flex w-full items-center sm:w-60">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาเมนู เช่น ชาไทย, ฟรายส์..."
                  aria-label="ค้นหาชื่อเมนู"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-9 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="ล้างคำค้นหา"
                    className="absolute right-2 rounded-md p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Compact Cup Color Legend */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2.5 py-0.5 text-white">
                  🥤 16 oz
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-white">
                  🥤 20 oz
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-0.5 text-white">
                  🍟 ของทอด
                </span>
              </div>
            </div>

            {/* Main Category Group Tabs: ทั้งหมด / เครื่องดื่ม / ของทอด / อื่นๆ */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {MENU_MAIN_GROUPS.map((grp) => {
                  const isActiveGroup = selectedMainGroup === grp.id;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => {
                        setSelectedMainGroup(grp.id);
                        setSelectedCategory('all');
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-extrabold transition ${
                        isActiveGroup
                          ? grp.activeClass
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>{grp.emoji}</span>
                      <span>{grp.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${
                          isActiveGroup ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {mainGroupCounts[grp.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Sub-Category Filter Pills (shown when viewing ทั้งหมด or เครื่องดื่ม) */}
              {(selectedMainGroup === 'all' || selectedMainGroup === 'drink') && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      selectedCategory === 'all'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    ทุกหมวดย่อย ({selectedMainGroup === 'drink' ? mainGroupCounts.drink : catalogSourceList.length})
                  </button>
                  {(selectedMainGroup === 'drink' ? DRINK_SUBCATEGORIES : MENU_CATEGORY_ORDER).map(
                    (cat) => {
                      const meta = MENU_CATEGORY_META[cat];
                      const count = categoryCounts[cat];
                      const isSelected = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            isSelected
                              ? `${meta.pillActiveClass} shadow-2xs`
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {meta.emoji} {meta.shortLabel} ({count})
                        </button>
                      );
                    }
                  )}
                </div>
              )}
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
                        onChange={(e) =>
                          onUpdateHiddenCosts({ includeHiddenCosts: e.target.checked })
                        }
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
              <div className="space-y-3 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                <div>
                  {searchQuery.trim()
                    ? `ไม่พบเมนูที่ชื่อ "${searchQuery.trim()}" ในหมวดที่เลือก`
                    : 'ยังไม่มีเมนูในหมวดนี้'}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {(searchQuery.trim() || selectedMainGroup !== 'all' || selectedCategory !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedMainGroup('all');
                        setSelectedCategory('all');
                      }}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      ดูเมนูทั้งหมด
                    </button>
                  )}
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => onOpenQuickAdd('menu')}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      เพิ่มเมนูใหม่
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {groupedCatalog.map((group) => (
                  <section key={group.category} className="space-y-3">
                    {/* Clear Thai Category Section Header */}
                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-l-4 px-4 py-3 ${group.meta.headerBgClass}`}
                    >
                      <h2 className="text-lg font-black tracking-tight sm:text-xl">
                        {group.meta.emoji} {group.meta.label}{' '}
                        <span className="text-sm font-bold opacity-80">
                          ({group.items.length} เมนู)
                        </span>
                      </h2>
                      <span className="text-xs font-bold opacity-80">
                        {catalogView === 'barista'
                          ? 'ดูสีแถบบนสุดก่อนหยิบแก้ว!'
                          : isReadOnly
                            ? 'โหมดดูข้อมูลอย่างเดียว'
                            : 'แตะปุ่มขนาดแก้วเพื่อสลับ 16/20 oz'}
                      </span>
                    </div>

                    {/* VIEW A: BARISTA BREWING CARDS (HUGE CUP SIZE + MENU PHOTO + RECIPES, ZERO MONEY CLUTTER) */}
                    {catalogView === 'barista' ? (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {group.items.map((m) => {
                          const cupSize = m.menu.cupSize ?? '20oz';
                          const cupStyle = CUP_SIZE_STYLES[cupSize];
                          const isFried = m.menu.category === 'fried';
                          const menuImg = getMenuImageUrl(m.menu);
                          return (
                            <div
                              key={`bar-${m.menu.id}`}
                              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                            >
                              {/* Giant Color-Coded Cup / Fried Banner */}
                              <div
                                className={`flex items-center justify-between gap-2 px-4 py-3.5 ${
                                  isFried ? 'bg-orange-500 text-white' : cupStyle.bannerBg
                                }`}
                              >
                                <h3 className="text-xl font-black leading-tight tracking-tight sm:text-2xl">
                                  {m.menu.name}
                                </h3>
                                <span className="shrink-0 rounded-xl bg-white/20 px-3 py-1 text-base font-extrabold tracking-wide ring-1 ring-white/40">
                                  {isFried ? '🍟 ของทอด' : `🥤 แก้ว ${cupStyle.label}`}
                                </span>
                              </div>

                              {/* Reference Drink Photo for Barista */}
                              {menuImg && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewImage({ src: menuImg, name: m.menu.name })
                                  }
                                  className="group relative block w-full overflow-hidden border-b border-slate-100 bg-slate-100 text-left focus:outline-none"
                                  title="แตะเพื่อดูรูปใหญ่"
                                >
                                  <img
                                    src={menuImg}
                                    alt={m.menu.name}
                                    loading="lazy"
                                    className="h-44 w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                  <span className="absolute right-2.5 bottom-2.5 rounded-full bg-slate-900/65 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                                    🔍 แตะดูรูปใหญ่
                                  </span>
                                </button>
                              )}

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
                                      className="flex items-center justify-between gap-2 py-2.5"
                                    >
                                      <span className="text-base font-bold text-slate-900">
                                        {lc.ingredientName}
                                      </span>
                                      <span className="shrink-0 rounded-xl bg-slate-900 px-3 py-1 text-lg font-black text-white tabular-nums">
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
                                  <div className="rounded-xl bg-slate-100/80 p-3.5 text-sm leading-relaxed text-slate-800">
                                    <strong className="font-extrabold text-slate-950">วิธีชง:</strong>{' '}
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
                          const isFried = m.menu.category === 'fried';
                          const isBakery = m.menu.category === 'other';
                          const isFood = isFried || isBakery;
                          const shownPrice = m.effectiveSellingPrice ?? m.menu.sellingPrice;
                          const hasCustomPlatformPrice =
                            activePlatform.id !== 'grab' &&
                            m.menu.platformPrices?.[activePlatform.id] !== undefined &&
                            m.menu.platformPrices[activePlatform.id] !== m.menu.sellingPrice;
                          const grabCut = shownPrice * effectiveGpRate;
                          const gpBaseCut = shownPrice * (settings.gpPercent / 100);
                          const gpVatCut = gpBaseCut * (settings.vatOnGpPercent / 100);
                          const menuImg = getMenuImageUrl(m.menu);
                          const shownCost = hiddenCosts.includeHiddenCosts
                            ? m.realTotalCost
                            : m.baselineTotalCost;
                          const shownProfit = m.activeNetProfit;

                          return (
                            <div
                              key={m.menu.id}
                              className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
                                isFried ? 'border-t-4 border-t-orange-500' : cupStyle.cardTopBorder
                              } ${
                                isOpen
                                  ? 'border-emerald-400 ring-1 ring-emerald-200'
                                  : 'border-slate-200'
                              } ${!isActive ? 'opacity-55' : ''}`}
                            >
                              <div>
                                {/* Standout Menu Name Header Banner */}
                                <div
                                  className={`border-b px-5 py-3.5 ${
                                    isFried
                                      ? 'border-orange-200/80 bg-orange-50/90'
                                      : cupSize === '16oz'
                                        ? 'border-sky-200/80 bg-sky-50/90'
                                        : 'border-amber-200/80 bg-amber-50/90'
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    {menuImg && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewImage({ src: menuImg, name: m.menu.name })
                                        }
                                        className="shrink-0 overflow-hidden rounded-xl border border-white/80 bg-white shadow-xs transition hover:scale-105 focus:outline-none"
                                        title={`ดูรูป ${m.menu.name}`}
                                      >
                                        <img
                                          src={menuImg}
                                          alt={m.menu.name}
                                          loading="lazy"
                                          className="h-14 w-14 object-cover"
                                        />
                                      </button>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      {isReadOnly ? (
                                        <h3 className="text-xl font-black leading-snug tracking-tight text-slate-950 sm:text-2xl">
                                          {m.menu.name}
                                        </h3>
                                      ) : (
                                        <div className="flex items-center gap-1.5">
                                          <input
                                            type="text"
                                            value={m.menu.name}
                                            onChange={(e) =>
                                              onUpdateMenu(m.menu.id, { name: e.target.value })
                                            }
                                            aria-label={`แก้ไขชื่อเมนู ${m.menu.name}`}
                                            title="คลิกเพื่อแก้ไขชื่อเมนู"
                                            className="w-full min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-xl font-black leading-snug tracking-tight text-slate-950 transition hover:border-slate-300/80 hover:bg-white/60 focus:border-emerald-500 focus:bg-white focus:px-2 focus:outline-none sm:text-2xl"
                                          />
                                          <Pencil className="h-4 w-4 shrink-0 text-slate-400" />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {isReadOnly ? (
                                        <span
                                          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 text-xs font-extrabold shadow-2xs ${cupStyle.solidBadge}`}
                                        >
                                          🥤 {cupStyle.label}
                                        </span>
                                      ) : (
                                        <>
                                          {isFood ? (
                                            <span
                                              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-extrabold text-white shadow-2xs ${
                                                isBakery ? 'bg-indigo-600' : 'bg-orange-500'
                                              }`}
                                            >
                                              {isBakery ? '🍞 ขนมปัง / ชิ้น' : '🍟 ของทอด (กล่อง)'}
                                            </span>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                onUpdateMenu(m.menu.id, {
                                                  cupSize: cupSize === '16oz' ? '20oz' : '16oz',
                                                })
                                              }
                                              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-extrabold shadow-2xs transition ${cupStyle.solidBadge}`}
                                              title="คลิกเพื่อสลับขนาดแก้ว 16 oz ↔ 20 oz"
                                            >
                                              🥤 {cupStyle.label} ⇄
                                            </button>
                                          )}
                                          <select
                                            value={m.menu.category}
                                            onChange={(e) =>
                                              onUpdateMenu(m.menu.id, {
                                                category: e.target.value as MenuCategory,
                                              })
                                            }
                                            aria-label={`เลือกหมวดหมู่ของ ${m.menu.name}`}
                                            title="เปลี่ยนหมวดหมู่เมนู (เครื่องดื่ม / ของทอด / อื่นๆ)"
                                            className="rounded-xl border border-slate-300/80 bg-white/90 px-2 py-1 text-xs font-bold text-slate-700 focus:border-emerald-500 focus:outline-none"
                                          >
                                            {MENU_CATEGORY_ORDER.map((cat) => (
                                              <option key={cat} value={cat}>
                                                {MENU_CATEGORY_META[cat].emoji}{' '}
                                                {MENU_CATEGORY_META[cat].shortLabel}
                                              </option>
                                            ))}
                                          </select>
                                        </>
                                      )}
                                    </div>
                                    {!isReadOnly && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateMenu(m.menu.id, { active: !isActive })
                                        }
                                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                                          isActive
                                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                            : 'bg-slate-300 text-slate-700 hover:bg-slate-400'
                                        }`}
                                      >
                                        {isActive ? 'ขายอยู่' : 'ปิดไว้'}
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <div className="p-4 sm:p-5">
                                {/* Big Price Adjuster (Per-Platform Aware) */}
                                <div className="rounded-xl bg-slate-50 px-3.5 py-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm font-bold text-slate-700">
                                      ขายบน {activePlatform.shortName}
                                    </span>
                                    {isReadOnly ? (
                                      <div className="text-2xl font-black text-slate-950 tabular-nums">
                                        {shownPrice} บ.
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1.5 tabular-nums">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSetPlatformPrice(
                                              m.menu,
                                              Math.max(1, shownPrice - 1)
                                            )
                                          }
                                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-xl font-black text-slate-700 hover:bg-slate-100"
                                          aria-label={`ลดราคา ${m.menu.name} 1 บาท`}
                                        >
                                          -
                                        </button>
                                        <div className="flex items-center rounded-xl border border-slate-300 bg-white px-2.5 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
                                          <input
                                            type="number"
                                            min={1}
                                            value={shownPrice === 0 ? '' : shownPrice}
                                            onChange={(e) => {
                                              const raw = e.target.value;
                                              handleSetPlatformPrice(
                                                m.menu,
                                                raw === '' ? 0 : Math.max(0, Number(raw) || 0)
                                              );
                                            }}
                                            aria-label={`ราคาขาย ${m.menu.name} บน ${activePlatform.name} (บาท)`}
                                            className="h-10 w-14 bg-transparent text-center text-xl font-black text-slate-950 focus:outline-none"
                                          />
                                          <span className="text-sm font-bold text-slate-500">บ.</span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSetPlatformPrice(m.menu, shownPrice + 1)
                                          }
                                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-xl font-black text-slate-700 hover:bg-slate-100"
                                          aria-label={`เพิ่มราคา ${m.menu.name} 1 บาท`}
                                        >
                                          +
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                  {hasCustomPlatformPrice && (
                                    <div className="mt-1.5 flex items-center justify-between text-xs text-orange-700 tabular-nums">
                                      <span className="font-bold">
                                        ราคาเฉพาะ {activePlatform.shortName} (Grab ขาย {m.menu.sellingPrice} บ.)
                                      </span>
                                      {!isReadOnly && (
                                        <button
                                          type="button"
                                          onClick={() => handleClearPlatformPrice(m.menu)}
                                          className="font-extrabold underline hover:text-orange-900"
                                        >
                                          ใช้เท่า Grab
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {/* HUGE Clear Profit Box */}
                                <div
                                  className={`mt-3 rounded-2xl p-4 text-center tabular-nums ${
                                    shownProfit >= 8
                                      ? 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200/80'
                                      : shownProfit >= 0
                                        ? 'bg-amber-50 text-amber-950 ring-1 ring-amber-200/80'
                                        : 'bg-rose-50 text-rose-950 ring-1 ring-rose-200/80'
                                  }`}
                                >
                                  <div className="text-sm font-bold">
                                    {shownProfit >= 0
                                      ? 'เหลือกำไรเข้ากระเป๋า'
                                      : isFried
                                        ? '⚠️ ขาดทุนต่อกล่อง!'
                                        : '⚠️ ขาดทุนต่อแก้ว!'}
                                  </div>
                                  <div
                                    className={`mt-0.5 text-4xl font-black tracking-tight ${
                                      shownProfit >= 8
                                        ? 'text-emerald-700'
                                        : shownProfit >= 0
                                          ? 'text-amber-700'
                                          : 'text-rose-700'
                                    }`}
                                  >
                                    {shownProfit >= 0 ? '+' : ''}
                                    {shownProfit.toFixed(2)} บ.
                                  </div>
                                  <div className="mt-2.5 space-y-0.5 rounded-xl bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700">
                                    <div>
                                      {activePlatform.shortName} หักรวม{' '}
                                      <strong className="font-extrabold text-slate-950">
                                        {grabCut.toFixed(2)} บ.
                                      </strong>{' '}
                                      ({effectiveGpPctText}%) ·{' '}
                                      {isFried ? 'ต้นทุน+กล่อง' : 'ต้นทุน+แก้ว'}{' '}
                                      <strong className="font-extrabold text-slate-950">
                                        {shownCost.toFixed(2)} บ.
                                      </strong>
                                    </div>
                                    <div className="text-slate-600">
                                      ค่าคอม GP {settings.gpPercent}% = {gpBaseCut.toFixed(2)} บ. +
                                      VAT {settings.vatOnGpPercent}% = {gpVatCut.toFixed(2)} บ.
                                    </div>
                                  </div>
                                </div>
                                </div>
                              </div>

                              {/* Clean Recipe Toggle Button */}
                              <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                                <button
                                  type="button"
                                  onClick={() => setOpenRecipeId(isOpen ? null : m.menu.id)}
                                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                                >
                                  <span>
                                    {isOpen
                                      ? isFried
                                        ? 'ซ่อนสูตรทอด'
                                        : 'ซ่อนสูตรชง'
                                      : isReadOnly
                                        ? `ดู${isFried ? 'สูตรทอด' : 'สูตรชง'} (${m.menu.recipe.length} อย่าง)`
                                        : `ดู / แก้${isFried ? 'สูตรทอด' : 'สูตรชง'} (${m.menu.recipe.length} อย่าง)`}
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
                                    {menuImg && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewImage({ src: menuImg, name: m.menu.name })
                                        }
                                        className="block w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                                      >
                                        <img
                                          src={menuImg}
                                          alt={m.menu.name}
                                          loading="lazy"
                                          className="h-40 w-full object-cover"
                                        />
                                      </button>
                                    )}
                                    {m.menu.brewSteps && (
                                      <p className="rounded-lg bg-amber-50/70 p-2.5 text-xs text-amber-950">
                                        <strong>{isFried ? 'วิธีทำ:' : 'วิธีชง:'}</strong> {m.menu.brewSteps}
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

        {/* ================= TAB 2: ราคาของที่ซื้อ (Separated Catalog: น้ำ / ของทอด / ขนมปัง / ใช้ร่วมกัน) ================= */}
        {tab === 'costs' && (
          <div className="space-y-6">
            {/* Single Clean Hero Card: Disposable Per-Order Breakdown + Actions (Zero Duplication) */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black tracking-tight text-slate-950 sm:text-xl">
                    📦 สรุปอุปกรณ์ใช้แล้วทิ้งต่อ 1 ออเดอร์
                  </h2>
                  <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm">
                    คำนวณอัตโนมัติจากของที่ติ๊กเปิด (ไม่รวมกระทะ/อุปกรณ์ใช้ซ้ำ) ·{' '}
                    <strong className="text-emerald-700">✓ บิลจริง {purchaseCatalog.verifiedCount}</strong>
                    {' · '}
                    <strong className="text-amber-700">~ ค่าประมาณ {purchaseCatalog.estimatedCount}</strong>
                  </p>
                </div>
                {!isReadOnly && (
                  <div className="flex flex-wrap gap-2">
                    {!isUsingMakro ? (
                      <button
                        type="button"
                        onClick={onApplyMakroPreset}
                        className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 sm:text-sm"
                      >
                        ใช้ราคาแก้วแม็คโคร (3.21 / 2.82 บ.)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onRestoreHandoffCosts}
                        className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:text-sm"
                      >
                        กลับราคาประมาณแก้วเดิม
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenQuickAdd('ingredient')}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50/70 px-3.5 py-2 text-xs font-extrabold text-emerald-900 hover:bg-emerald-100 sm:text-sm"
                    >
                      <Plus className="h-4 w-4" />
                      เพิ่มวัตถุดิบ
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenQuickAdd('packaging')}
                      className="inline-flex items-center gap-1 rounded-xl border border-orange-300 bg-orange-50/70 px-3.5 py-2 text-xs font-extrabold text-orange-900 hover:bg-orange-100 sm:text-sm"
                    >
                      <Plus className="h-4 w-4" />
                      เพิ่มแพ็กเกจ
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  {
                    key: 'drink20',
                    emoji: '🥤',
                    title: 'น้ำ 20 oz',
                    data: disposablePerOrder.drink20,
                    cardClass: 'border-emerald-200 bg-emerald-50/60',
                    priceClass: 'text-emerald-700',
                  },
                  {
                    key: 'drink16',
                    emoji: '🥤',
                    title: 'น้ำ 16 oz',
                    data: disposablePerOrder.drink16,
                    cardClass: 'border-sky-200 bg-sky-50/60',
                    priceClass: 'text-sky-700',
                  },
                  {
                    key: 'fries',
                    emoji: '🍟',
                    title: 'เฟรนช์ฟรายส์',
                    data: disposablePerOrder.fries,
                    cardClass: 'border-orange-200 bg-orange-50/70',
                    priceClass: 'text-orange-700',
                  },
                  {
                    key: 'wonton',
                    emoji: '🥟',
                    title: 'เกี๊ยวทอด',
                    data: disposablePerOrder.wonton,
                    cardClass: 'border-amber-200 bg-amber-50/70',
                    priceClass: 'text-amber-800',
                  },
                  {
                    key: 'toast',
                    emoji: '🍞',
                    title: 'ขนมปังปิ้ง',
                    data: disposablePerOrder.toast,
                    cardClass: 'border-indigo-200 bg-indigo-50/70',
                    priceClass: 'text-indigo-700',
                  },
                ].map((box) => (
                  <div
                    key={box.key}
                    className={`rounded-2xl border p-3.5 ${box.cardClass}`}
                  >
                    <div className="text-sm font-extrabold text-slate-900">
                      {box.emoji} {box.title}
                    </div>
                    <div className={`mt-1 text-2xl font-black tracking-tight tabular-nums ${box.priceClass}`}>
                      {box.data.total.toFixed(2)} บ.
                    </div>
                    <ul className="mt-2.5 space-y-1 border-t border-slate-900/10 pt-2 text-xs font-medium text-slate-700 tabular-nums">
                      {box.data.lines.map((line) => (
                        <li key={`${box.key}-${line.id}`} className="flex justify-between gap-2">
                          <span className="truncate">{line.name}</span>
                          <span className="shrink-0 font-bold text-slate-950">
                            {line.cost.toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-slate-600 tabular-nums">
                <strong>หมายเหตุ:</strong> ของทอด/ขนมปังยังไม่รวมถุงหิ้ว
                {disposablePerOrder.carryBagCost > 0
                  ? ` (ถ้าสั่งแยกไม่สั่งน้ำ บวกถุงหิ้วเพิ่ม +${disposablePerOrder.carryBagCost.toFixed(2)} บ.)`
                  : ''}
                {disposablePerOrder.dipCupCost > 0
                  ? ` · ถ้าเฟรนช์ฟรายส์ใส่ซอส 2 ถ้วย บวกถ้วยน้ำจิ้มเพิ่ม +${disposablePerOrder.dipCupCost.toFixed(2)} บ.`
                  : ''}
              </p>
            </section>

            {/* Catalog Filter Pills + Search */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                {PURCHASE_CATALOG_FILTERS.map((f) => {
                  const isSelected = costFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCostFilter(f.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-extrabold transition ${
                        isSelected
                          ? f.activeClass
                          : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      <span>{f.emoji}</span>
                      <span>{f.label}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-extrabold tabular-nums ${
                          isSelected ? 'bg-white/25 text-white' : 'bg-white text-slate-700'
                        }`}
                      >
                        {purchaseCatalog.counts[f.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={costSearch}
                  onChange={(e) => setCostSearch(e.target.value)}
                  placeholder="ค้นหาวัตถุดิบหรือแพ็กเกจ เช่น เกี๊ยว, ซอสชีส, ฟิล์มซีล, กล่อง..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-9 pl-10 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
                {costSearch && (
                  <button
                    type="button"
                    onClick={() => setCostSearch('')}
                    aria-label="ล้างคำค้นหา"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {purchaseCatalog.totalFiltered === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-base font-bold text-slate-800">
                  ไม่พบรายการที่ตรงกับ "{costSearch}"
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCostSearch('');
                    setCostFilter('all');
                  }}
                  className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
                >
                  ล้างคำค้นหา
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* ===== SECTION A: หมวดน้ำ (DRINKS) ===== */}
                {(costFilter === 'all' || costFilter === 'drink') &&
                  (purchaseCatalog.drinkPkg.length > 0 || purchaseCatalog.drinkIng.length > 0) && (
                    <section className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 border-l-4 border-l-emerald-600 bg-emerald-50/90 px-4 py-3.5 text-emerald-950">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">🥤</span>
                          <div>
                            <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                              หมวดน้ำ (เครื่องดื่ม)
                            </h2>
                            <p className="text-xs font-semibold text-emerald-900/80">
                              แพ็กเกจ {purchaseCatalog.drinkPkg.length} รายการ · วัตถุดิบชงน้ำ{' '}
                              {purchaseCatalog.drinkIng.length} รายการ
                            </p>
                          </div>
                        </div>
                        <span className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-emerald-900 ring-1 ring-emerald-200 tabular-nums sm:text-sm">
                          20 oz = {packagingPerCup20.toFixed(2)} บ. · 16 oz ={' '}
                          {packagingPerCup16.toFixed(2)} บ.
                        </span>
                      </div>

                      {purchaseCatalog.drinkPkg.length > 0 && (
                        <div className="space-y-3">
                          <div>
                            <h3 className="text-base font-extrabold text-slate-950">
                              📦 แพ็กเกจจิ้งน้ำ (แก้ว · ฝา · ฟิล์มซีล · หลอด · ถุง · น้ำแข็ง)
                            </h3>
                            <p className="text-xs font-medium text-slate-600">
                              ติ๊กช่องหน้าชื่อเพื่อเลือกของที่ใช้งานจริง (เช่น ติ๊กใช้{' '}
                              <strong className="text-slate-900">ฝาแก้ว</strong> หรือ{' '}
                              <strong className="text-slate-900">ฟิล์มซีลฝาแก้ว</strong> อย่างใดอย่างหนึ่ง)
                            </p>
                          </div>
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            {purchaseCatalog.drinkPkg.map(({ item, info }) =>
                              renderPackagingCard(item, info)
                            )}
                          </div>
                        </div>
                      )}

                      {purchaseCatalog.drinkIng.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-base font-extrabold text-slate-950">
                            🧪 วัตถุดิบชงน้ำ
                          </h3>
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            {purchaseCatalog.drinkIng.map(({ item, info }) =>
                              renderIngredientCard(item, info)
                            )}
                          </div>
                        </div>
                      )}
                    </section>
                  )}

                {/* ===== SECTION B: หมวดของทอด (FRIES & WONTON) ===== */}
                {(costFilter === 'all' || costFilter === 'fried') &&
                  (purchaseCatalog.friedPkg.length > 0 || purchaseCatalog.friedIng.length > 0) && (
                    <section className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-orange-200 border-l-4 border-l-orange-500 bg-orange-50/90 px-4 py-3.5 text-orange-950">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">🍟</span>
                          <div>
                            <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                              หมวดของทอด (เฟรนช์ฟรายส์ &amp; เกี๊ยวทอด)
                            </h2>
                            <p className="text-xs font-semibold text-orange-900/80">
                              แพ็กเกจ {purchaseCatalog.friedPkg.length} รายการ · วัตถุดิบ &amp; ซอส{' '}
                              {purchaseCatalog.friedIng.length} รายการ
                            </p>
                          </div>
                        </div>
                        <span className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-orange-900 ring-1 ring-orange-200 tabular-nums sm:text-sm">
                          🍟 ฟรายส์ {disposablePerOrder.fries.total.toFixed(2)} บ. · 🥟 เกี๊ยว{' '}
                          {disposablePerOrder.wonton.total.toFixed(2)} บ.
                        </span>
                      </div>

                      {purchaseCatalog.friedPkg.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-base font-extrabold text-slate-950">
                            📦 อุปกรณ์ใช้แล้วทิ้งของทอด &amp; ขนมปัง (กล่อง · ถ้วยน้ำจิ้ม · กระดาษรองอบ · ไม้จิ้ม)
                          </h3>
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            {purchaseCatalog.friedPkg.map(({ item, info }) =>
                              renderPackagingCard(item, info)
                            )}
                          </div>
                        </div>
                      )}

                      {purchaseCatalog.friedIng.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-base font-extrabold text-slate-950">
                            🍟 วัตถุดิบของทอด (เฟรนช์ฟรายส์ · เกี๊ยวทอด · น้ำมัน &amp; ซอสใช้ร่วม)
                          </h3>
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            {purchaseCatalog.friedIng.map(({ item, info }) =>
                              renderIngredientCard(item, info)
                            )}
                          </div>
                        </div>
                      )}
                    </section>
                  )}

                {/* ===== SECTION C: หมวดขนมปังปิ้ง (TOAST) ===== */}
                {(costFilter === 'all' || costFilter === 'toast') &&
                  (purchaseCatalog.toastPkg.length > 0 ||
                    purchaseCatalog.toastIng.length > 0 ||
                    costFilter === 'toast') && (
                    <section className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 border-l-4 border-l-indigo-600 bg-indigo-50/90 px-4 py-3.5 text-indigo-950">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">🍞</span>
                          <div>
                            <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                              หมวดขนมปังปิ้ง
                            </h2>
                            <p className="text-xs font-semibold text-indigo-900/80">
                              วัตถุดิบเฉพาะขนมปังปิ้ง {purchaseCatalog.toastIng.length} รายการ
                              {purchaseCatalog.toastPkg.length > 0
                                ? ` · แพ็กเกจ ${purchaseCatalog.toastPkg.length} รายการ`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 ring-1 ring-indigo-200 tabular-nums sm:text-sm">
                          ♻️ ใช้แล้วทิ้งร่วม: {disposablePerOrder.toast.total.toFixed(2)} บ./กล่อง
                        </span>
                      </div>

                      {purchaseCatalog.toastPkg.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-base font-extrabold text-slate-950">
                            📦 แพ็กเกจจิ้งขนมปัง
                          </h3>
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            {purchaseCatalog.toastPkg.map(({ item, info }) =>
                              renderPackagingCard(item, info)
                            )}
                          </div>
                        </div>
                      )}

                      {purchaseCatalog.toastIng.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-base font-extrabold text-slate-950">
                            🧈 วัตถุดิบขนมปังปิ้ง (ขนมปัง · เนย · ฟิลลิ่ง)
                          </h3>
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            {purchaseCatalog.toastIng.map(({ item, info }) =>
                              renderIngredientCard(item, info)
                            )}
                          </div>
                        </div>
                      )}

                      {purchaseCatalog.toastReusableIng.length > 0 && (
                        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
                          <div className="text-sm font-extrabold text-teal-950">
                            ♻️ ของจากหมวดน้ำ/ของทอด ที่หยิบมาทำขนมปังปิ้งได้ทันที (ไม่ต้องซื้อเพิ่ม)
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {purchaseCatalog.toastReusableIng.map(({ item }) => (
                              <span
                                key={`toast-reuse-${item.id}`}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-900 ring-1 ring-teal-200 tabular-nums"
                              >
                                <span>{item.name}</span>
                                <span className="font-extrabold text-teal-700">
                                  ({formatIngredientQuickUnitCost(item, getIngredientUnitCost(item))})
                                </span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </section>
                  )}

                {/* ===== SECTION D: ของใช้ร่วมกัน (SHARED VIEW ONLY) ===== */}
                {costFilter === 'shared' && (
                  <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 border-l-4 border-l-teal-600 bg-teal-50/90 px-4 py-3.5 text-teal-950">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">♻️</span>
                        <div>
                          <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                            ของใช้ร่วมกันข้ามหมวด (ซื้อครั้งเดียว ใช้คุ้มหลายเมนู)
                          </h2>
                          <p className="text-xs font-semibold text-teal-900/80">
                            แพ็กเกจร่วม {purchaseCatalog.sharedPkg.length} รายการ · วัตถุดิบ/ซอสร่วม{' '}
                            {purchaseCatalog.sharedIng.length} รายการ
                          </p>
                        </div>
                      </div>
                    </div>

                    {purchaseCatalog.sharedPkg.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="text-base font-extrabold text-slate-950">
                          📦 แพ็กเกจจิ้งที่ใช้ร่วมกัน
                        </h3>
                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          {purchaseCatalog.sharedPkg.map(({ item, info }) =>
                            renderPackagingCard(item, info)
                          )}
                        </div>
                      </div>
                    )}

                    {purchaseCatalog.sharedIng.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="text-base font-extrabold text-slate-950">
                          🧪 วัตถุดิบ &amp; ซอสที่ใช้ร่วมกัน
                        </h3>
                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          {purchaseCatalog.sharedIng.map(({ item, info }) =>
                            renderIngredientCard(item, info)
                          )}
                        </div>
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: ทุนจม & จุดคุ้มทุน (Sunk CapEx + Hidden Costs + Break-Even) ================= */}
        {tab === 'capex' && (
          <div className="space-y-6">
            {/* Section 1: Hero Break-Even Summary (3 Big Numbers + Hidden Cost Toggle) */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div>
                <h2 className="text-xl font-black tracking-tight text-slate-950 sm:text-2xl">
                  ⚖️ ทุนจม + ต้นทุนแฝง &amp; จุดคืนทุน
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm">
                  เช็กชัดๆ ว่าลงทุนซื้ออุปกรณ์ไปทั้งหมดกี่บาท และต้องขายกี่ออเดอร์ถึงจะได้ทุนคืนครบ
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
                  <div className="text-sm font-extrabold text-slate-700">💸 ทุนจมรวม (อุปกรณ์ทั้งหมด)</div>
                  <div className="mt-1 text-3xl font-black tracking-tight text-slate-950 tabular-nums">
                    {breakEven.totalCapex.toLocaleString()} บ.
                  </div>
                  <div className="mt-1 text-xs font-semibold text-slate-600">
                    นับจากอุปกรณ์ที่ติ๊กเปิด {equipment.filter((e) => e.active).length} จาก{' '}
                    {equipment.length} รายการ
                  </div>
                </div>

                <div
                  className={`rounded-2xl border p-4 ${
                    breakEven.isProfitable
                      ? 'border-emerald-200 bg-emerald-50/80'
                      : 'border-rose-200 bg-rose-50/80'
                  }`}
                >
                  <div className="text-sm font-extrabold text-slate-800">
                    🎯 ต้องขายกี่ออเดอร์ถึงคืนทุน
                  </div>
                  <div
                    className={`mt-1 text-3xl font-black tracking-tight tabular-nums ${
                      breakEven.isProfitable ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {breakEven.isProfitable
                      ? `${breakEven.breakEvenCups.toLocaleString()} ออเดอร์`
                      : 'ยังขาดทุนอยู่'}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-slate-700 tabular-nums">
                    เฉลี่ยกำไร {weighted.avgActiveProfit >= 0 ? '+' : ''}
                    {weighted.avgActiveProfit.toFixed(2)} บ./ออเดอร์ ({activePlatform.shortName})
                  </div>
                </div>

                <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4">
                  <div className="text-sm font-extrabold text-slate-800">📅 คาดว่าจะคืนทุนใน</div>
                  <div className="mt-1 text-3xl font-black tracking-tight text-sky-700 tabular-nums">
                    {breakEven.isProfitable ? `${breakEven.breakEvenDays} วัน` : '—'}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-slate-700 tabular-nums">
                    ที่ยอดขาย {hiddenCosts.expectedCupsPerDay} ออเดอร์/วัน
                    {breakEven.isProfitable
                      ? ` (~${breakEven.breakEvenMonths.toFixed(1)} เดือน)`
                      : ''}
                  </div>
                </div>
              </div>

              {/* Big Clear Toggle Banner for Hidden Costs */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 transition ${
                  hiddenCosts.includeHiddenCosts
                    ? 'border-emerald-400 bg-emerald-50/90'
                    : 'border-amber-300 bg-amber-50/80'
                }`}
              >
                <div>
                  <div className="text-sm font-black text-slate-950 sm:text-base">
                    {hiddenCosts.includeHiddenCosts
                      ? '✅ กำลังหักต้นทุนแฝงในกำไรหน้าเมนูแล้ว'
                      : '💡 ยังไม่ได้หักต้นทุนแฝง (ค่าน้ำไฟ + ของเสีย + ค่าแรง) ในกำไรหน้าเมนู'}
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                    ต้นทุนแฝงเฉลี่ยตอนนี้:{' '}
                    <strong className="text-slate-950">+{totalHiddenAvg.toFixed(2)} บ./ออเดอร์</strong>{' '}
                    (ของเสีย {avgWastePerCup.toFixed(2)}
                    {includeUtilities ? ` + น้ำไฟ ${utilitiesPerCup.toFixed(2)}` : ''}
                    {hiddenCosts.includeLabor ? ` + ค่าแรง ${laborPerCup.toFixed(2)}` : ''})
                  </p>
                </div>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateHiddenCosts({ includeHiddenCosts: !hiddenCosts.includeHiddenCosts })
                    }
                    className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-black shadow-xs transition ${
                      hiddenCosts.includeHiddenCosts
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {hiddenCosts.includeHiddenCosts
                      ? 'เปิดหักอยู่ (กดเพื่อปิด)'
                      : 'กดเปิดหักต้นทุนแฝงจริง'}
                  </button>
                )}
              </div>
            </section>

            {/* Section 2: Hidden Costs Controls (Waste · Utilities · Labor) */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 border-l-4 border-l-indigo-600 bg-indigo-50/90 px-4 py-3.5 text-indigo-950">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">⚡</span>
                  <div>
                    <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                      ต้นทุนแฝงต่อออเดอร์ (น้ำ · ไฟ · ของเสีย · ค่าแรง)
                    </h2>
                    <p className="text-xs font-semibold text-indigo-900/80">
                      ปรับตามค่าใช้จ่ายจริงของร้าน จะคำนวณเฉลี่ยต่อออเดอร์ให้อัตโนมัติ
                    </p>
                  </div>
                </div>
                <span className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-sm font-black text-white tabular-nums">
                  รวมแฝง +{totalHiddenAvg.toFixed(2)} บ./ออเดอร์
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Card A: Expected Volume & Waste % */}
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-slate-950">
                      📊 ยอดขายต่อวัน &amp; เผื่อของเสีย (Waste)
                    </h3>
                    <span className="shrink-0 rounded-xl bg-slate-900 px-3 py-1 text-sm font-black text-white tabular-nums">
                      ของเสีย {avgWastePerCup.toFixed(2)} บ.
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-slate-700">ยอดขายคาดการณ์ต่อวัน</span>
                      <span className="text-base font-black text-emerald-700 tabular-nums">
                        {hiddenCosts.expectedCupsPerDay} ออเดอร์/วัน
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
                      className="mt-2 w-full accent-emerald-600"
                    />
                    <div className="mt-2.5 flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>
                        รวม{' '}
                        {(
                          hiddenCosts.expectedCupsPerDay * hiddenCosts.openDaysPerMonth
                        ).toLocaleString()}{' '}
                        ออเดอร์/เดือน
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span>เปิดเดือนละ</span>
                        <input
                          type="number"
                          min={1}
                          max={31}
                          value={hiddenCosts.openDaysPerMonth}
                          onChange={(e) =>
                            onUpdateHiddenCosts({
                              openDaysPerMonth: Math.max(
                                1,
                                Math.min(31, Number(e.target.value) || 1)
                              ),
                            })
                          }
                          className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-base font-black text-slate-950 tabular-nums"
                        />
                        <span>วัน</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-slate-900">
                        เผื่อของเสีย (หก / ชงเสีย / น้ำมันเสื่อม)
                      </span>
                      <span className="text-base font-black text-amber-800 tabular-nums">
                        {hiddenCosts.wastePercent}% (~{avgWastePerCup.toFixed(2)} บ.)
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
                    <div className="mt-1 flex justify-between text-xs font-semibold text-slate-500">
                      <span>0%</span>
                      <span>แนะนำ 5–10%</span>
                      <span>15%</span>
                    </div>
                  </div>
                </div>

                {/* Card B & C: Utilities & Labor */}
                <div className="space-y-4">
                  {/* Utilities Card */}
                  <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={includeUtilities}
                          disabled={isReadOnly}
                          onChange={(e) =>
                            onUpdateHiddenCosts({ includeUtilities: e.target.checked })
                          }
                          className="h-4 w-4 accent-emerald-600"
                        />
                        <span className="text-lg font-extrabold text-slate-950">
                          💡 ค่าน้ำ + ค่าไฟ + ค่าเช่า/อื่นๆ
                        </span>
                      </label>
                      <span
                        className={`shrink-0 rounded-xl px-3 py-1 text-sm font-black tabular-nums ${
                          includeUtilities
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {includeUtilities ? `${utilitiesPerCup.toFixed(2)} บ./ออเดอร์` : 'ปิดอยู่'}
                      </span>
                    </div>

                    {includeUtilities && (
                      <>
                        <div className="flex gap-2 text-xs font-extrabold">
                          <button
                            type="button"
                            onClick={() => onUpdateHiddenCosts({ utilitiesMode: 'monthly' })}
                            className={`flex-1 rounded-xl py-2 transition ${
                              hiddenCosts.utilitiesMode === 'monthly'
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            คิดจากบิลรายเดือน
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateHiddenCosts({ utilitiesMode: 'per_cup' })}
                            className={`flex-1 rounded-xl py-2 transition ${
                              hiddenCosts.utilitiesMode === 'per_cup'
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            กรอกต่อออเดอร์ตรงๆ
                          </button>
                        </div>

                        {hiddenCosts.utilitiesMode === 'monthly' ? (
                          <div className="grid grid-cols-3 gap-2.5">
                            <label>
                              <span className="text-xs font-bold text-slate-600">ค่าน้ำ/เดือน</span>
                              <input
                                type="number"
                                min={0}
                                step={50}
                                value={hiddenCosts.monthlyWater}
                                onChange={(e) =>
                                  onUpdateHiddenCosts({
                                    monthlyWater: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-2.5 py-2 text-right text-lg font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                              />
                            </label>
                            <label>
                              <span className="text-xs font-bold text-slate-600">ค่าไฟ/เดือน</span>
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
                                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-2.5 py-2 text-right text-lg font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                              />
                            </label>
                            <label>
                              <span className="text-xs font-bold text-slate-600">เช่า/อื่นๆ</span>
                              <input
                                type="number"
                                min={0}
                                step={100}
                                value={hiddenCosts.monthlyOtherFixed}
                                onChange={(e) =>
                                  onUpdateHiddenCosts({
                                    monthlyOtherFixed: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-2.5 py-2 text-right text-lg font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                              />
                            </label>
                          </div>
                        ) : (
                          <label className="block">
                            <span className="text-xs font-bold text-slate-600">
                              ค่าน้ำ-ค่าไฟต่อออเดอร์ (บาท)
                            </span>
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
                              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-right text-xl font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                            />
                          </label>
                        )}
                      </>
                    )}
                  </div>

                  {/* Labor Card */}
                  <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={hiddenCosts.includeLabor}
                          onChange={(e) =>
                            onUpdateHiddenCosts({ includeLabor: e.target.checked })
                          }
                          className="h-4 w-4 accent-emerald-600"
                        />
                        <span className="text-lg font-extrabold text-slate-950">
                          🧑‍🍳 นับค่าแรงด้วย
                        </span>
                      </label>
                      <span
                        className={`shrink-0 rounded-xl px-3 py-1 text-sm font-black tabular-nums ${
                          hiddenCosts.includeLabor
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {hiddenCosts.includeLabor ? `${laborPerCup.toFixed(2)} บ./ออเดอร์` : 'ปิดอยู่'}
                      </span>
                    </div>

                    {hiddenCosts.includeLabor && (
                      <>
                        <div className="flex gap-2 text-xs font-extrabold">
                          <button
                            type="button"
                            onClick={() => onUpdateHiddenCosts({ laborMode: 'daily' })}
                            className={`flex-1 rounded-xl py-2 transition ${
                              hiddenCosts.laborMode === 'daily'
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            คิดเป็นรายวัน
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateHiddenCosts({ laborMode: 'per_cup' })}
                            className={`flex-1 rounded-xl py-2 transition ${
                              hiddenCosts.laborMode === 'per_cup'
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            คิดต่อออเดอร์
                          </button>
                        </div>

                        {hiddenCosts.laborMode === 'daily' ? (
                          <label className="block">
                            <span className="text-xs font-bold text-slate-600">
                              ค่าแรงต่อวัน (บาท)
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={50}
                              value={hiddenCosts.dailyLabor}
                              onChange={(e) =>
                                onUpdateHiddenCosts({
                                  dailyLabor: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-right text-xl font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                            />
                          </label>
                        ) : (
                          <label className="block">
                            <span className="text-xs font-bold text-slate-600">
                              ค่าแรงต่อออเดอร์ (บาท)
                            </span>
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
                              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-right text-xl font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                            />
                          </label>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3: Sunk Equipment / CapEx List */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50/90 px-4 py-3.5 text-amber-950">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">🛠️</span>
                  <div>
                    <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                      รายการทุนจม / อุปกรณ์ลงทุนเริ่มต้น
                    </h2>
                    <p className="text-xs font-semibold text-amber-900/80">
                      ติ๊กเปิดเฉพาะของที่จ่ายเงินซื้อจริง (เช่น หม้อทอด, เครื่องซีล, เตาปิ้ง, เงินหมุนสต็อก)
                    </p>
                  </div>
                </div>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => onOpenQuickAdd('equipment')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-xs hover:bg-amber-700"
                  >
                    <Plus className="h-4 w-4" />
                    เพิ่มอุปกรณ์ทุนจม
                  </button>
                )}
              </div>

              {/* Plain-Thai Explanation of What Counts as Sunk Cost */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-700 shadow-xs sm:text-sm">
                <div className="font-extrabold text-slate-950">
                  💡 ทุนจมคืออะไร? ควรใส่อะไรบ้าง / ไม่ต้องใส่อะไร
                </div>
                <ul className="mt-2 space-y-1.5">
                  <li>
                    <strong className="text-emerald-700">✅ ควรใส่เป็นทุนจม:</strong>{' '}
                    เงินก้อนที่จ่ายซื้อครั้งเดียวแล้วใช้ซ้ำ เช่น หม้อทอดไฟฟ้า, กระทะ, เตาปิ้ง, เครื่องซีลฝาแก้ว, ถังน้ำแข็ง, ตาชั่ง, ขวดปั๊ม, เครื่องพิมพ์ +{' '}
                    <em>(ทางเลือก)</em> เงินหมุนสต็อกเปิดร้านล็อตแรก
                  </li>
                  <li>
                    <strong className="text-rose-700">❌ ไม่ต้องใส่ซ้ำในทุนจม:</strong>{' '}
                    ของกิน-น้ำและของใช้แล้วทิ้งที่ซื้อเติมเรื่อยๆ (นม, กาแฟ, เฟรนช์ฟรายส์, แก้ว, กล่อง, ถ้วยน้ำจิ้ม) เพราะระบบหักเป็นต้นทุนทุกออเดอร์ในแท็บ{' '}
                    <strong>ราคาของที่ซื้อ</strong> ไปแล้ว
                  </li>
                </ul>
                <p className="mt-2 rounded-xl bg-amber-50/80 px-3 py-2 text-xs font-semibold text-amber-950">
                  หมายเหตุ: รายการด้านล่างเป็นตัวอย่างตั้งต้นของระบบ — ติ๊กเอาอันที่ไม่ได้ซื้อออก ลบ หรือแก้เป็นราคาที่จ่ายจริงได้เลยครับ
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {equipment.map((eq) => (
                  <div
                    key={eq.id}
                    className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition sm:p-5 ${
                      eq.active ? '' : 'opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        {!isReadOnly && (
                          <input
                            type="checkbox"
                            checked={eq.active}
                            onChange={(e) =>
                              onUpdateEquipment(eq.id, { active: e.target.checked })
                            }
                            aria-label={`เปิดนับทุนจม ${eq.name}`}
                            className="mt-1.5 h-4 w-4 shrink-0 cursor-pointer accent-emerald-600"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          {isReadOnly ? (
                            <div className="text-lg font-extrabold leading-snug text-slate-950">
                              {eq.name}
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={eq.name}
                              onChange={(e) =>
                                onUpdateEquipment(eq.id, { name: e.target.value })
                              }
                              aria-label={`แก้ไขชื่ออุปกรณ์ ${eq.name}`}
                              className="w-full min-w-0 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-lg font-extrabold leading-snug text-slate-950 transition hover:border-slate-300 hover:bg-slate-50 focus:border-emerald-500 focus:bg-white focus:px-2 focus:outline-none"
                            />
                          )}
                          <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                            {eq.category}
                          </span>
                        </div>
                      </div>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`ลบรายการทุนจม "${eq.name}" ใช่ไหม?`)) {
                              onDeleteEquipment(eq.id);
                            }
                          }}
                          aria-label={`ลบ ${eq.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="mt-3">
                      {isReadOnly ? (
                        <div className="text-xl font-black text-slate-950 tabular-nums">
                          {eq.cost.toLocaleString()} บ.
                        </div>
                      ) : (
                        <label className="block">
                          <span className="text-xs font-bold text-slate-600">
                            ราคาที่จ่ายไป (บาท)
                          </span>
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
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-right text-xl font-black text-slate-950 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                          />
                        </label>
                      )}
                    </div>

                    {eq.note && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">{eq.note}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 4: ยิงแอด Grab & โปรโมชัน ================= */}
        {tab === 'promo' && (
          <div className="space-y-5">
            {isReadOnly && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
                <Lock className="h-4 w-4 shrink-0" />
                <span>
                  โหมดดูและทดลองคำนวณชั่วคราว — กดเทียบงบและค่าแอดได้อิสระโดยไม่แก้ไขข้อมูลจริงของร้าน
                </span>
              </div>
            )}

            {/* CARD 1 (PRIMARY HERO): Promo Advisor (Minimum Order Discount — Best Profit for Drink/Fried/Toast Shops) */}
            <section className="space-y-4 rounded-2xl border-2 border-emerald-300 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                    🏷️ แนะนำโปรส่วนลดสำหรับ {activePlatform.name} (คุ้มกว่ายิงแอด 31 บ.!)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    ตั้งส่วนลดแบบมี <strong>ยอดสั่งซื้อขั้นต่ำ + เพดานส่วนลดสูงสุด</strong> เพื่อติดป้ายโปรแดงดึงคลิกโดยไม่ขาดทุน
                  </p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                  หัก {activePlatform.shortName} {effectiveGpPctText}%
                </span>
              </div>

              {/* 3 One-Click Recommended Promo Presets */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => {
                    setPromoMode('percent');
                    setPromoDiscountVal(10);
                    setPromoMaxBaht(15);
                    setPromoMinOrder(90);
                  }}
                  className={`rounded-xl border-2 p-3 text-left transition ${
                    promoMode === 'percent' && promoDiscountVal === 10 && promoMinOrder === 90
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-extrabold text-emerald-800">⭐ กำไรดีสุด (แนะนำ!)</div>
                  <div className="mt-0.5 text-sm font-black">ลด 10% · สูงสุด ฿15</div>
                  <div className="text-[11px] text-slate-600">ขั้นต่ำ ฿90 (2 อย่างขึ้นไป)</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPromoMode('percent');
                    setPromoDiscountVal(15);
                    setPromoMaxBaht(20);
                    setPromoMinOrder(120);
                  }}
                  className={`rounded-xl border-2 p-3 text-left transition ${
                    promoMode === 'percent' && promoDiscountVal === 15 && promoMinOrder === 120
                      ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-extrabold text-amber-800">🔥 ป้ายลดแรง (บิลใหญ่)</div>
                  <div className="mt-0.5 text-sm font-black">ลด 15% · สูงสุด ฿20</div>
                  <div className="text-[11px] text-slate-600">ขั้นต่ำ ฿120 (3 อย่างขึ้นไป)</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPromoMode('baht');
                    setPromoDiscountVal(15);
                    setPromoMaxBaht(15);
                    setPromoMinOrder(100);
                  }}
                  className={`rounded-xl border-2 p-3 text-left transition ${
                    promoMode === 'baht' && promoDiscountVal === 15 && promoMinOrder === 100
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-950 shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-extrabold text-indigo-800">🎁 ลดเป็นบาท (เข้าใจง่าย)</div>
                  <div className="mt-0.5 text-sm font-black">ลด ฿15 ทันที</div>
                  <div className="text-[11px] text-slate-600">ขั้นต่ำ ฿100</div>
                </button>
              </div>

              {/* Editable Promo Parameters */}
              <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs tabular-nums">
                <label>
                  <span className="font-bold text-slate-600">
                    ส่วนลด ({promoMode === 'percent' ? '%' : 'บาท'})
                  </span>
                  <div className="mt-1 flex gap-1">
                    <input
                      type="number"
                      min={0}
                      value={promoDiscountVal === 0 ? '' : promoDiscountVal}
                      onChange={(e) =>
                        setPromoDiscountVal(e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center text-sm font-extrabold text-slate-900"
                    />
                    <select
                      value={promoMode}
                      onChange={(e) => setPromoMode(e.target.value as 'percent' | 'baht')}
                      className="rounded-lg border border-slate-300 bg-white px-1.5 py-1.5 text-xs font-bold"
                    >
                      <option value="percent">%</option>
                      <option value="baht">฿</option>
                    </select>
                  </div>
                </label>
                <label>
                  <span className="font-bold text-slate-600">ลดสูงสุด (บ.)</span>
                  <input
                    type="number"
                    min={0}
                    disabled={promoMode === 'baht'}
                    value={promoMode === 'baht' ? promoDiscountVal : promoMaxBaht === 0 ? '' : promoMaxBaht}
                    onChange={(e) =>
                      setPromoMaxBaht(e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center text-sm font-extrabold text-slate-900 disabled:bg-slate-100"
                  />
                </label>
                <label>
                  <span className="font-bold text-slate-600">ขั้นต่ำ (บ.)</span>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    value={promoMinOrder === 0 ? '' : promoMinOrder}
                    onChange={(e) =>
                      setPromoMinOrder(e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center text-sm font-extrabold text-slate-900"
                  />
                </label>
              </div>

              {/* Instant Live Profit Preview for 2-item and 3-item Orders */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 tabular-nums">
                {[
                  { label: `บิล ${adPlan.promoBill2.items} อย่าง (~${adPlan.promoBill2.bill} บ.)`, data: adPlan.promoBill2 },
                  { label: `บิล ${adPlan.promoBill3.items} อย่าง (~${adPlan.promoBill3.bill} บ.)`, data: adPlan.promoBill3 },
                ].map((box) => (
                  <div
                    key={box.label}
                    className={`rounded-2xl border-2 p-4 ${
                      box.data.isLoss
                        ? 'border-rose-300 bg-rose-50 text-rose-950'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{box.label}</span>
                      <span className="rounded-md bg-white/80 px-2 py-0.5 text-amber-800">
                        ลดให้ลูกค้า -{box.data.appliedDisc.toFixed(1)} บ.
                      </span>
                    </div>
                    <div
                      className={`mt-1 text-3xl font-black ${
                        box.data.isLoss ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {box.data.netProfit >= 0 ? '+' : ''}
                      {box.data.netProfit.toFixed(2)} บ./บิล
                    </div>
                    <div className="mt-1 text-[11px] opacity-80">
                      รับสุทธิ {box.data.netReceive.toFixed(2)} บ. · ต้นทุนรวม {box.data.totalCost.toFixed(2)} บ.
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* COLLAPSIBLE ADS COMPARISON (Collapsed by default since Grab 31฿/order isn't worth it for drinks) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <button
                type="button"
                onClick={() => setShowAdsSimulator((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left text-sm font-extrabold text-slate-800"
              >
                <span>
                  📣 เทียบตัวเลขการยิงแอดบน {activePlatform.name}{' '}
                  <span className="text-xs font-semibold text-amber-700">
                    ({activePlatform.id === 'grab' ? 'Grab ขั้นต่ำ 31 บ./บิล — ไม่แนะนำ' : 'กดเปิดเพื่อคำนวณ'})
                  </span>
                </span>
                {showAdsSimulator ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                )}
              </button>
            </div>

            {showAdsSimulator && (
              <>
            {/* CARD 0: Platform Rules & Real Warning (Grab / LINE MAN / ShopeeFood) */}
            <section
              className={`rounded-2xl border-2 p-4 sm:p-5 ${activePlatform.softBadgeClass}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-sm font-extrabold sm:text-base">
                    🛵 {activePlatform.name} ({activePlatform.merchantApp}) — {activePlatform.adModelTitle}
                  </div>
                  <p className="text-xs leading-relaxed opacity-90">
                    {activePlatform.adModelSummary}
                  </p>
                  <p className="rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-slate-900">
                    ⚠️ {activePlatform.adMinWarning}
                  </p>
                  <p className="text-xs font-semibold">
                    ⭐ โปรที่คุ้มสุดสำหรับร้านน้ำ: {activePlatform.promoTip}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAdBidMode('safe10');
                    setCustomCpoBaht(0);
                    setAdCupsPerOrder(2);
                    setShowExtraDiscount(true);
                    setExtraDiscountPct(10);
                  }}
                  className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-slate-800"
                >
                  ⚡ ลองจำลองโปรลด 10% (2 แก้ว ไม่ยิงแอด)
                </button>
              </div>
            </section>

            {/* CARD 1: 3 Big Button Rows -> Instant Numbers & Daily Profit */}
            <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                  📣 คำนวณยิงแอด &amp; โปรบน {activePlatform.name} (หัก GP+VAT {effectiveGpPctText}%)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  กรอกงบและค่าแอดต่อบิลด้านล่าง เว็บจะเช็กกำไรให้ครบทุกเมนูทันที
                </p>
              </div>

              {/* Row 1: Daily Budget Cap (Big Direct Input First + Quick-Pick Pills incl. 50 & 100) */}
              <div>
                <div className="text-xs font-bold text-slate-700 sm:text-sm">
                  1. กรอกงบที่จะจ่ายต่อวันได้เลย (บาท/วัน — ถ้าไม่มีออเดอร์จากแอด จ่าย 0 บาท)
                </div>

                {/* Big Prominent Direct Input + -50/+50 Stepper */}
                <div className="mt-2 flex items-center gap-2 tabular-nums">
                  <button
                    type="button"
                    onClick={() => setAdBudgetCap((v) => Math.max(0, v - 50))}
                    className="h-12 w-14 shrink-0 rounded-xl border border-slate-300 bg-slate-50 text-base font-extrabold text-slate-700 hover:bg-slate-100"
                    aria-label="ลดงบต่อวัน 50 บาท"
                  >
                    -50
                  </button>
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border-2 border-emerald-500 bg-white px-3.5 shadow-2xs focus-within:ring-2 focus-within:ring-emerald-200">
                    <input
                      type="number"
                      min={0}
                      step={10}
                      placeholder="เช่น 100"
                      value={adBudgetCap === 0 ? '' : adBudgetCap}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setAdBudgetCap(raw === '' ? 0 : Math.max(0, Number(raw) || 0));
                      }}
                      aria-label="กรอกงบโฆษณาต่อวัน (บาท)"
                      className="h-12 w-full min-w-0 flex-1 bg-transparent text-center text-2xl font-extrabold text-slate-900 placeholder:text-base placeholder:font-medium placeholder:text-slate-400 focus:outline-none"
                    />
                    <span className="shrink-0 text-sm font-bold text-slate-500">บ./วัน</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdBudgetCap((v) => v + 50)}
                    className="h-12 w-14 shrink-0 rounded-xl border border-slate-300 bg-slate-50 text-base font-extrabold text-slate-700 hover:bg-slate-100"
                    aria-label="เพิ่มงบต่อวัน 50 บาท"
                  >
                    +50
                  </button>
                </div>

                {/* Quick-Pick Presets (including 50 & 100) */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-bold tabular-nums">
                  <span className="text-slate-500">เลือกด่วน:</span>
                  {(
                    [
                      { val: 50, label: '50 บ.' },
                      { val: 100, label: '100 บ.' },
                      { val: 200, label: '200 บ.' },
                      { val: 300, label: '300 บ. ⭐' },
                      { val: 500, label: '500 บ.' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setAdBudgetCap(opt.val)}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        adBudgetCap === opt.val
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 2: Average Cups Per Order */}
              <div>
                <div className="text-xs font-bold text-slate-700 sm:text-sm">
                  2. ลูกค้าสั่งเฉลี่ยกี่แก้วต่อบิล?
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-bold sm:text-sm">
                  <button
                    type="button"
                    onClick={() => setAdCupsPerOrder(1)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                      adCupsPerOrder === 1
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-sm font-extrabold">สั่ง 1 แก้ว / บิล</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        adCupsPerOrder === 1 ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      ยอดบิลเฉลี่ย ~{Math.round(adPlan.avgPrice)} บ.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdCupsPerOrder(2)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                      adCupsPerOrder === 2
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                        : 'border-indigo-200 bg-indigo-50/70 text-indigo-950 hover:bg-indigo-100'
                    }`}
                  >
                    <div className="text-sm font-extrabold">เซตคู่ 2 แก้ว / บิล ⭐</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        adCupsPerOrder === 2 ? 'text-indigo-100' : 'text-indigo-700'
                      }`}
                    >
                      ช่วยหารค่าแอดลงครึ่งหนึ่ง!
                    </div>
                  </button>
                </div>
              </div>

              {/* Row 3: Bid Mode + Custom Baht-Per-Order Picker */}
              <div>
                <div className="text-xs font-bold text-slate-700 sm:text-sm">
                  3. อยากยอมจ่ายค่าแอดต่อออเดอร์กี่บาท? ({activePlatform.merchantApp})
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2 text-xs font-bold sm:grid-cols-2 sm:text-sm">
                  <button
                    type="button"
                    onClick={() => setAdBidMode('safe10')}
                    className={`rounded-xl border-2 px-3.5 py-3 text-left transition ${
                      adBidMode === 'safe10'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-sm font-extrabold text-emerald-800">
                      ✅ กำหนดเอง (เลือกจ่ายเองกี่บาท/บิล)
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-emerald-700">
                      ตอนนี้เลือกจ่าย {adPlan.activeManualBaht} บ./บิล (แนะนำไม่เกิน{' '}
                      {adPlan.recommendedCapBaht} บ.)
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdBidMode('auto32')}
                    className={`rounded-xl border-2 px-3.5 py-3 text-left transition ${
                      adBidMode === 'auto32'
                        ? 'border-rose-500 bg-rose-50 text-rose-950 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-sm font-extrabold text-rose-700">
                      ⚠️ ปล่อยอัตโนมัติ (แบบในคลิป)
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-rose-600">
                      ในคอมเมนต์โดนเก็บ ~30–41 บ./บิล (ลองกดดูผลได้!)
                    </div>
                  </button>
                </div>

                {/* Custom Baht-Per-Order Selector (active whenever กำหนดเอง is chosen) */}
                {adBidMode === 'safe10' && (
                  <div className="mt-3 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-extrabold text-slate-800">
                        เลือกจ่ายค่าแอดต่อออเดอร์เอง (บาท/บิล)
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold tabular-nums ${
                          adPlan.cpoPctOfBill <= 10.5
                            ? 'bg-emerald-100 text-emerald-800'
                            : adPlan.cpoPctOfBill <= 18
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        = {adPlan.cpoPctOfBill.toFixed(1)}% ของยอดบิล (ตก{' '}
                        {adPlan.adPerCup.toFixed(2)} บ./แก้ว)
                      </span>
                    </div>

                    {/* Touch-friendly -1 / Input / +1 */}
                    <div className="flex items-center gap-2 tabular-nums">
                      <button
                        type="button"
                        onClick={() =>
                          setCustomCpoBaht(Math.max(0, adPlan.activeManualBaht - 1))
                        }
                        className="h-11 w-12 shrink-0 rounded-xl border border-slate-300 bg-white text-base font-extrabold text-slate-700 hover:bg-slate-100"
                        aria-label="ลดค่าแอดต่อบิล 1 บาท"
                      >
                        -1
                      </button>
                      <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl border-2 border-emerald-300 bg-white px-3">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={1}
                          placeholder="0"
                          value={adPlan.activeManualBaht === 0 ? '' : adPlan.activeManualBaht}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setCustomCpoBaht(raw === '' ? 0 : Math.max(0, Number(raw) || 0));
                          }}
                          aria-label="ยอมจ่ายค่าแอดต่อออเดอร์ (บาท)"
                          className="h-11 w-full min-w-0 flex-1 bg-transparent text-center text-xl font-extrabold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                        />
                        <span className="shrink-0 text-xs font-bold text-slate-500">
                          บ./บิล
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCustomCpoBaht(Math.min(100, adPlan.activeManualBaht + 1))
                        }
                        className="h-11 w-12 shrink-0 rounded-xl border border-slate-300 bg-white text-base font-extrabold text-slate-700 hover:bg-slate-100"
                        aria-label="เพิ่มค่าแอดต่อบิล 1 บาท"
                      >
                        +1
                      </button>
                    </div>

                    {/* Quick-Pick Baht Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold tabular-nums">
                      <button
                        type="button"
                        onClick={() => setCustomCpoBaht(0)}
                        className={`rounded-lg px-2.5 py-1.5 transition ${
                          adPlan.activeManualBaht === 0
                            ? 'bg-slate-900 text-white shadow-2xs'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        0 บ. (ไม่ยิงแอด)
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomCpoBaht(null)}
                        className={`rounded-lg px-2.5 py-1.5 transition ${
                          adPlan.activeManualBaht === adPlan.recommendedCapBaht
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                        }`}
                      >
                        {adPlan.recommendedCapBaht} บ. (แนะนำ 10%)
                      </button>
                      {[5, 8, 10, 15, 20]
                        .filter((v) => v !== adPlan.recommendedCapBaht)
                        .map((val) => (
                          <button
                            key={`cpo-chip-${val}`}
                            type="button"
                            onClick={() => setCustomCpoBaht(val)}
                            className={`rounded-lg px-2.5 py-1.5 transition ${
                              adPlan.activeManualBaht === val
                                ? 'bg-slate-900 text-white shadow-2xs'
                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {val} บ.
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              {/* GIANT CRYSTAL-CLEAR ANSWER STRIP */}
              {(() => {
                const isZeroAd = adPlan.cpoPerOrder === 0;
                const isPartialLoss =
                  !adPlan.isOverallLoss && adPlan.safeCount < adPlan.menuRows.length;
                const losingCount = adPlan.menuRows.length - adPlan.safeCount;
                const isCustomOverpriced =
                  adBidMode === 'safe10' &&
                  adPlan.cpoPerOrder > adPlan.recommendedCapBaht;

                return (
                  <div
                    className={`rounded-2xl border-2 p-4 sm:p-5 ${
                      adPlan.isOverallLoss
                        ? 'border-rose-400 bg-rose-50'
                        : isPartialLoss
                          ? 'border-amber-400 bg-amber-50'
                          : 'border-emerald-400 bg-emerald-50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {adPlan.isOverallLoss ? (
                          <XCircle className="h-8 w-8 shrink-0 text-rose-600" />
                        ) : isPartialLoss ? (
                          <AlertTriangle className="h-8 w-8 shrink-0 text-amber-600" />
                        ) : (
                          <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-600" />
                        )}
                        <div>
                          <div
                            className={`text-lg font-extrabold sm:text-xl ${
                              adPlan.isOverallLoss
                                ? 'text-rose-800'
                                : isPartialLoss
                                  ? 'text-amber-900'
                                  : 'text-emerald-900'
                            }`}
                          >
                            {adPlan.isOverallLoss
                              ? adBidMode === 'auto32'
                                ? 'ขาดทุน! ห้ามปล่อยอัตโนมัติกับร้านน้ำ'
                                : extraDiscountPct > 0 && !isCustomOverpriced
                                  ? `ขาดทุน! เพราะลดราคา ${extraDiscountPct}% ซ้อนกับค่ายิงแอด`
                                  : `ขาดทุน! ยอมจ่ายค่าแอด ${adPlan.cpoPerOrder} บ./บิล สูงเกินกำไรร้าน`
                              : isZeroAd
                                ? isPartialLoss
                                  ? `ไม่ยิงแอด (จ่าย 0 บ.) — มี ${losingCount} เมนูที่ขาดทุน`
                                  : `ไม่เสียค่าแอด (จ่าย 0 บ./บิล) — กำไรปกติครบ ${adPlan.safeCount}/${adPlan.menuRows.length} เมนู`
                                : isPartialLoss
                                  ? `มี ${losingCount} เมนูที่ขาดทุน (รอด ${adPlan.safeCount}/${adPlan.menuRows.length} เมนู)`
                                  : `ยิงแอดได้ ไม่ขาดทุน! รอดครบทั้ง ${adPlan.menuRows.length}/${adPlan.menuRows.length} เมนู`}
                          </div>
                          <div className="text-xs text-slate-700">
                            {adPlan.isOverallLoss
                              ? adBidMode === 'auto32'
                                ? `โดนค่าแอด ${adPlan.cpoPerOrder} บ./บิล สูงกว่ากำไรต่อรายการ ~10–12 บ. — ต้องคุมค่าแอดเองหรือใช้โปรส่วนลดขั้นต่ำแทน!`
                                : extraDiscountPct > 0 && !isCustomOverpriced
                                  ? `หัก ${activePlatform.shortName} ${effectiveGpPctText}% + ลด ${extraDiscountPct}% + ค่าแอด ${adPlan.adPerCup.toFixed(2)} บ./รายการ แล้วติดลบเฉลี่ย ${adPlan.avgProfitPerCupWithAd.toFixed(2)} บ. — แนะนำปิดส่วนลด (0%) หรือปรับราคาป้ายก่อน`
                                  : `หัก ${activePlatform.shortName} ${effectiveGpPctText}%${extraDiscountPct > 0 ? ` + ลด ${extraDiscountPct}%` : ''} + ต้นทุน + ค่าแอด ${adPlan.adPerCup.toFixed(2)} บ./รายการ แล้วติดลบเฉลี่ย ${adPlan.avgProfitPerCupWithAd.toFixed(2)} บ.`
                              : `หัก ${activePlatform.shortName} ${effectiveGpPctText}%${extraDiscountPct > 0 ? ` + ลด ${extraDiscountPct}%` : ''} + ต้นทุน + ค่าแอด ${adPlan.adPerCup.toFixed(2)} บ./รายการ แล้ว เหลือกำไรเฉลี่ย +${adPlan.avgProfitPerCupWithAd.toFixed(2)} บ.`}
                          </div>
                        </div>
                      </div>

                      {adBidMode === 'auto32' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAdBidMode('safe10');
                            setCustomCpoBaht(null);
                          }}
                          className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-xs hover:bg-emerald-700 sm:w-auto"
                        >
                          ✅ เปลี่ยนเป็น &quot;กำหนดเอง {adPlan.recommendedCapBaht} บ./บิล&quot; ทันที
                        </button>
                      ) : isCustomOverpriced && (adPlan.isOverallLoss || isPartialLoss) ? (
                        <button
                          type="button"
                          onClick={() => setCustomCpoBaht(null)}
                          className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-xs hover:bg-emerald-700 sm:w-auto"
                        >
                          ✅ ลดค่าแอดกลับเป็น {adPlan.recommendedCapBaht} บ./บิล (แนะนำ ≤10%)
                        </button>
                      ) : (
                        extraDiscountPct > 0 &&
                        (adPlan.isOverallLoss || isPartialLoss) && (
                          <button
                            type="button"
                            onClick={() => setExtraDiscountPct(0)}
                            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-xs hover:bg-emerald-700 sm:w-auto"
                          >
                            {adPlan.isOverallLoss
                              ? '✅ ปิดส่วนลดเหลือ 0% (ยิงแอดอย่างเดียวตามคลิป)'
                              : '✅ ปิดส่วนลดเหลือ 0%'}
                          </button>
                        )
                      )}
                    </div>

                    {/* 3 Instant Plain-Thai Metric Tiles */}
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 tabular-nums">
                      <div className="rounded-xl bg-white p-3.5 shadow-2xs">
                        <div className="text-[11px] font-bold text-slate-500">
                          📱 ตั้งค่าในแอป {activePlatform.merchantApp}
                        </div>
                        <div className="mt-1 text-base font-extrabold text-slate-900">
                          งบ {adPlan.safeBudget.toLocaleString()} บ./วัน
                        </div>
                        <div
                          className={`mt-0.5 text-xs font-bold ${
                            adBidMode === 'auto32'
                              ? 'text-rose-600'
                              : isZeroAd
                                ? 'text-slate-600'
                                : adPlan.cpoPctOfBill <= 10.5
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                          }`}
                        >
                          {adBidMode === 'auto32'
                            ? 'ปล่อยอัตโนมัติ (~32 บ./บิล — เสี่ยงขาดทุน!)'
                            : isZeroAd
                              ? 'ไม่ยิงแอด (จ่าย 0 บ.)'
                              : `กำหนดเอง ${adPlan.cpoPerOrder} บ./บิล`}
                        </div>
                        {activePlatform.id === 'grab' &&
                          adBidMode === 'safe10' &&
                          adPlan.cpoPerOrder > 0 &&
                          adPlan.cpoPerOrder <= 30 && (
                            <div className="mt-1 rounded-md bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">
                              ⚠️ แอป GrabMerchant จริงล็อกขั้นต่ำ &gt; 30 บ. (31 บ./บิล) แนะนำใช้โปรลด 10% ขั้นต่ำ ฿90 แทน
                            </div>
                          )}
                      </div>

                      <div className="rounded-xl bg-white p-3.5 shadow-2xs">
                        <div className="text-[11px] font-bold text-slate-500">
                          💰 คาดการณ์จริงต่อวัน ({adPlan.weeklyRange})
                        </div>
                        <div
                          className={`mt-1 text-lg font-extrabold ${
                            adPlan.estDailyProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          กำไร {adPlan.estDailyProfit >= 0 ? '+' : ''}
                          {Math.round(adPlan.estDailyProfit).toLocaleString()} บ./วัน
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">
                          ~{adPlan.estOrdersPerDay} บิล/วัน · จ่ายแอดจริง{' '}
                          <strong className="text-slate-900">
                            ~{adPlan.estDailyAdSpend.toLocaleString()} บ.
                          </strong>
                          {adPlan.safeBudget > 0 && adPlan.estDailyAdSpend < adPlan.safeBudget
                            ? ' (ไม่ถึงเพดาน!)'
                            : ''}
                        </div>
                      </div>

                      <div className="rounded-xl bg-white p-3.5 shadow-2xs">
                        <div className="text-[11px] font-bold text-slate-500">
                          🎁 เครดิตฟรีร้านใหม่ {adPlan.freeCreditBaht} บ.
                        </div>
                        <div className="mt-1 text-lg font-extrabold text-indigo-700">
                          {isZeroAd
                            ? 'ยังเก็บเครดิตฟรีครบ 400 บ.'
                            : `ยิงฟรี ~${adPlan.freeOrdersCount} ออเดอร์แรก`}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">
                          {isZeroAd ? (
                            <>
                              ไม่เสียค่าแอด (<strong className="text-slate-900">0 บ./วัน</strong>)
                            </>
                          ) : (
                            <>
                              ใช้ได้ ~{adPlan.freeDaysCount} วัน · ไม่มีออเดอร์จ่าย{' '}
                              <strong className="text-slate-900">0 บ.</strong>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Optional Collapsible Extra Discount (OFF 0% by default per @aezs.tk) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <button
                  type="button"
                  onClick={() => setShowExtraDiscount((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 text-left text-xs font-bold text-slate-700 sm:text-sm"
                >
                  <span>
                    🏷️ ลองใส่ส่วนลดแคมเปญควบคู่ด้วยไหม?{' '}
                    <span className="font-semibold text-amber-700">
                      (
                      {extraDiscountPct === 0
                        ? 'ตอนนี้: ไม่ลด 0% — แนะนำตอนเริ่มยิงแอด'
                        : `ตอนนี้: ลดเพิ่ม ${extraDiscountPct}%`}
                      )
                    </span>
                  </span>
                  {showExtraDiscount ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                  )}
                </button>

                {showExtraDiscount && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs text-slate-500">
                      ตามคลิป @aezs.tk แนะนำให้ยิงแอดอย่างเดียวก่อน (ไม่ลด 0%) — แต่ถ้าอยากลองจัดโปรลดราคาควบคู่ กดเลือกด้านล่างได้เลยครับ
                    </p>
                    <div className="grid grid-cols-4 gap-2 text-xs font-bold sm:text-sm">
                      {([0, 10, 15, 20] as const).map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setExtraDiscountPct(pct)}
                          className={`rounded-xl py-2.5 transition ${
                            extraDiscountPct === pct
                              ? 'bg-amber-500 text-white shadow-xs'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {pct === 0 ? 'ไม่ลด 0%' : `ลด ${pct}%`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* CARD 2: Instant All-Menu Profit Checker (ALL menus at once!) */}
            <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    🥤 เช็กกำไรทุกเมนูพร้อมกันเมื่อยิงแอด ({adPlan.menuRows.length} เมนู)
                  </h2>
                  <p className="text-xs text-slate-500">
                    หัก {activePlatform.shortName} {effectiveGpPctText}% + ต้นทุนแก้ว + ค่าแอด{' '}
                    <strong>{adPlan.adPerCup.toFixed(2)} บ./แก้ว</strong>
                    {extraDiscountPct > 0 ? ` + ส่วนลด ${extraDiscountPct}%` : ''} เรียบร้อยแล้ว
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                    adPlan.safeCount === adPlan.menuRows.length
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  รอดไม่ขาดทุน {adPlan.safeCount}/{adPlan.menuRows.length} เมนู
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {adPlan.menuRows.map(({ metrics: m, profitWithAd, safePrice10 }) => {
                  const cupSize = m.menu.cupSize ?? '20oz';
                  const cupStyle = CUP_SIZE_STYLES[cupSize];
                  const isFried = m.menu.category === 'fried';
                  const isLoss = profitWithAd < 0;
                  return (
                    <div
                      key={`ad-row-${m.menu.id}`}
                      className={`flex flex-col justify-between gap-2 rounded-xl border p-3.5 ${
                        isLoss
                          ? 'border-rose-300 bg-rose-50/50'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                              isFried ? 'bg-orange-500 text-white' : cupStyle.solidBadge
                            }`}
                          >
                            {isFried ? '🍟 ของทอด' : cupStyle.label}
                          </span>
                          <span className="truncate text-base font-black text-slate-950 sm:text-lg">
                            {m.menu.name}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-sm font-extrabold tabular-nums ${
                            isLoss
                              ? 'bg-rose-600 text-white'
                              : profitWithAd >= 8
                                ? 'bg-emerald-600 text-white'
                                : 'bg-amber-500 text-white'
                          }`}
                        >
                          {profitWithAd >= 0 ? '+' : ''}
                          {profitWithAd.toFixed(2)} บ.
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                        <span>
                          ขายตอนนี้{' '}
                          <strong className="text-slate-900">
                            {m.effectiveSellingPrice ?? m.menu.sellingPrice} บ.
                          </strong>
                        </span>

                        {profitWithAd < 10 && safePrice10 !== null && (
                          isReadOnly ? (
                            <span className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                              อยากเหลือ +10 บ. → ขาย {safePrice10} บ.
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetPlatformPrice(m.menu, safePrice10)}
                              className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-900 transition hover:bg-emerald-200"
                            >
                              ปรับเป็น {safePrice10} บ. (+10 บ.)
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
              </>
            )}

            {/* CARD 2B: Easy Mode Combo Builder (Drink + Fried / 2-Cup Set) */}
            {easyComboResult && (
              <section className="space-y-4 rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      🍟+🥤 จัดเซตจับคู่ (น้ำ + ของทอด หรือ คู่ 2 แก้ว)
                    </h2>
                    <p className="text-xs text-slate-500">
                      ช่วยดันบิลลูกค้าให้ถึงขั้นต่ำโปร ฿90 บน {activePlatform.name} และเช็กกำไรทั้งเซตทันที
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      easyComboResult.reachesPromoMin90
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {easyComboResult.reachesPromoMin90
                      ? '✅ ถึงขั้นต่ำโปร ฿90 แล้ว!'
                      : `เพิ่มอีก ${90 - Math.max(0, comboPrice)} บ. ถึงขั้นต่ำ ฿90`}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="text-xs">
                    <span className="font-bold text-slate-700">รายการที่ 1</span>
                    <select
                      value={easyComboResult.item1.menu.id}
                      onChange={(e) => {
                        setComboItem1Id(e.target.value);
                        const found = metricsList.find((m) => m.menu.id === e.target.value);
                        const p2 = easyComboResult.item2.effectiveSellingPrice ?? easyComboResult.item2.menu.sellingPrice;
                        if (found) {
                          setComboPrice(
                            Math.max(40, (found.effectiveSellingPrice ?? found.menu.sellingPrice) + p2 - 5)
                          );
                        }
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-900"
                    >
                      {metricsList.map((m) => (
                        <option key={`c1-${m.menu.id}`} value={m.menu.id}>
                          {m.menu.name} ({m.effectiveSellingPrice ?? m.menu.sellingPrice} บ.)
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs">
                    <span className="font-bold text-slate-700">รายการที่ 2</span>
                    <select
                      value={easyComboResult.item2.menu.id}
                      onChange={(e) => {
                        setComboItem2Id(e.target.value);
                        const found = metricsList.find((m) => m.menu.id === e.target.value);
                        const p1 = easyComboResult.item1.effectiveSellingPrice ?? easyComboResult.item1.menu.sellingPrice;
                        if (found) {
                          setComboPrice(
                            Math.max(40, p1 + (found.effectiveSellingPrice ?? found.menu.sellingPrice) - 5)
                          );
                        }
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-900"
                    >
                      {metricsList.map((m) => (
                        <option key={`c2-${m.menu.id}`} value={m.menu.id}>
                          {m.menu.name} ({m.effectiveSellingPrice ?? m.menu.sellingPrice} บ.)
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="text-xs">
                    <span className="font-bold text-slate-700">ราคาขายเซตนี้ (บ.)</span>
                    <div className="mt-1 flex items-center gap-1.5 tabular-nums">
                      <button
                        type="button"
                        onClick={() => setComboPrice((p) => Math.max(1, p - 5))}
                        className="h-10 w-10 shrink-0 rounded-xl border border-slate-300 bg-slate-50 font-extrabold text-slate-700 hover:bg-slate-100"
                      >
                        -5
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={comboPrice === 0 ? '' : comboPrice}
                        onChange={(e) =>
                          setComboPrice(e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0))
                        }
                        className="h-10 w-full min-w-0 flex-1 rounded-xl border-2 border-indigo-300 bg-white text-center text-lg font-extrabold text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setComboPrice((p) => p + 5)}
                        className="h-10 w-10 shrink-0 rounded-xl border border-slate-300 bg-slate-50 font-extrabold text-slate-700 hover:bg-slate-100"
                      >
                        +5
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 tabular-nums ${
                    easyComboResult.isLoss
                      ? 'border-rose-300 bg-rose-50 text-rose-950'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  }`}
                >
                  <div className="space-y-1 text-xs">
                    <div className="font-bold">
                      ราคาแยกปกติ {easyComboResult.regularSum} บ. → ลูกค้าประหยัด{' '}
                      <strong className="text-indigo-700">{easyComboResult.customerSaves.toFixed(0)} บ.</strong>
                    </div>
                    <div className="opacity-80">
                      รับสุทธิหลังหัก {activePlatform.shortName} ({effectiveGpPctText}%)
                      {easyComboResult.promoDisc > 0 ? ` + โปรลด ${easyComboResult.promoDisc.toFixed(1)} บ.` : ''}:{' '}
                      <strong>{easyComboResult.netReceive.toFixed(2)} บ.</strong> · ต้นทุนรวมทั้งเซต{' '}
                      <strong>{easyComboResult.totalCost.toFixed(2)} บ.</strong>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 pt-1 font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={comboApply10Pct}
                        onChange={(e) => setComboApply10Pct(e.target.checked)}
                        className="h-3.5 w-3.5 accent-indigo-600"
                      />
                      <span>ลองคิดเผื่อลูกค้าใช้โปรลด 10% (สูงสุด ฿15 ขั้นต่ำ ฿90) ซ้อนด้วย</span>
                    </label>
                  </div>

                  <div className="text-right">
                    <div className="text-[11px] font-bold opacity-75">กำไรสุทธิทั้งเซต</div>
                    <div
                      className={`text-3xl font-black ${
                        easyComboResult.isLoss ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {easyComboResult.netProfit >= 0 ? '+' : ''}
                      {easyComboResult.netProfit.toFixed(2)} บ.
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* CARD 3: Platform-Specific Step Guide (GrabMerchant / WMA / Shopee Partner) */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowStepGuide((v) => !v)}
                  className="flex items-center gap-2 text-left text-sm font-extrabold text-slate-900 sm:text-base"
                >
                  <span>
                    📱 คู่มือตั้งค่าในแอป {activePlatform.merchantApp} ({activePlatform.name})
                  </span>
                  {showStepGuide ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                  )}
                </button>
                {activePlatform.id === 'grab' && (
                  <a
                    href={TIKTOK_AEZS_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <span>เปิดคลิปต้นฉบับ @aezs.tk</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              {showStepGuide && (
                <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
                  <ol className="space-y-2">
                    {activePlatform.steps.map((step, idx) => (
                      <li
                        key={`${activePlatform.id}-step-${idx}`}
                        className={`flex gap-3 rounded-xl p-3 ${
                          step.highlight
                            ? 'border-2 border-amber-300 bg-amber-50 text-amber-950'
                            : 'bg-slate-50 text-slate-800'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white ${
                            step.highlight ? 'bg-amber-600' : 'bg-emerald-600'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div>
                          <strong>{step.title}:</strong> {step.detail}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Fullscreen Menu Photo Lightbox */}
      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`รูปเมนู ${previewImage.name}`}
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h3 className="text-lg font-extrabold text-slate-900">{previewImage.name}</h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="ปิดรูป"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewImage.src}
              alt={previewImage.name}
              className="max-h-[75vh] w-full bg-slate-50 object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
