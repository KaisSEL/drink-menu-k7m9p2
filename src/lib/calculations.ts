import { DELIVERY_PLATFORMS } from '../data/platforms';
import type {
  CashReturnEntry,
  ComboSet,
  CupSize,
  DailyLogEntry,
  DeliveryPlatform,
  EquipmentItem,
  GrabAdsSimConfig,
  HiddenCostConfig,
  Ingredient,
  MenuAddOn,
  MenuCategory,
  MenuItem,
  PackagingItem,
  PromoSimConfig,
  RecipeLine,
  StoreSettings,
} from '../types/costing';

export interface IngredientUnitCostResult {
  usableBaseUnits: number;
  costPerBaseUnit: number;
  costPerTbsp?: number;
}

export interface AddOnMetric {
  addOn: MenuAddOn;
  netReceive: number;
  netProfit: number;
  isLoss: boolean;
}

export interface MenuMetrics {
  menu: MenuItem;
  effectiveSellingPrice: number;
  rawIngredientCost: number;
  packagingCost: number;
  extraCostPerCup: number;
  baselineTotalCost: number;
  netReceive: number;
  baselineNetProfit: number;
  baselineMarginPct: number;
  wasteCost: number;
  utilitiesPerCup: number;
  laborPerCup: number;
  totalHiddenCost: number;
  realTotalCost: number;
  realNetProfit: number;
  realMarginPct: number;
  activeTotalCost: number;
  activeNetProfit: number;
  activeMarginPct: number;
  targetSellingPrice: number;
  aezsFormulaPrice: number;
  hasEstimatedIngredient: boolean;
  lineCosts: { line: RecipeLine; ingredientName: string; cost: number; isEstimated: boolean }[];
  addOnMetrics: AddOnMetric[];
}

export interface BreakEvenResult {
  totalCapex: number;
  isProfitable: boolean;
  avgNetProfitPerCup: number;
  breakEvenCups: number;
  breakEvenDays: number;
  breakEvenMonths: number;
  chartPoints: { day: number; cumulativeProfit: number; capex: number }[];
}

export interface SingleCupPromoResult {
  listPrice: number;
  totalDiscount: number;
  merchantDiscount: number;
  customerPays: number;
  netReceive: number;
  activeCost: number;
  adCostPerCup: number;
  netProfit: number;
  marginPct: number;
  minSafeListPrice: number;
  recommendedListPrice: number;
  isLoss: boolean;
}

export interface ComboSimResult {
  combo: ComboSet;
  cupCount: number;
  regularPriceSum: number;
  rawIngredientCost: number;
  packagingCost: number;
  hiddenCost: number;
  totalSetCost: number;
  netReceive: number;
  adCostPerOrder: number;
  adCostPerCup: number;
  netProfitOrder: number;
  netProfitPerCup: number;
  singleCupAdComparisonProfit: number;
  adSavingsPerCupVsSingle: number;
  isLoss: boolean;
}

export interface GrabAdsDailyResult {
  aov: number;
  rawCpo: number;
  uncappedDailySpend: number;
  actualDailyAdSpend: number;
  isBudgetCapped: boolean;
  effectiveCpo: number;
  adCostPerCup: number;
  profitPerCupBeforeAds: number;
  adOrderProfitEach: number;
  adOrdersNetProfit: number;
  organicOrdersNetProfit: number;
  totalDailyProfit: number;
  monthlyProjectedProfit: number;
  adRevenue: number;
  totalDailyRevenue: number;
  roas: number;
  trialCreditDays: number;
  isAdOrderLosingMoney: boolean;
}

export interface WeightedAveragesResult {
  avgPrice: number;
  avgRawIngredientCost: number;
  avgActiveCost: number;
  avgBaselineProfit: number;
  avgRealProfit: number;
  avgActiveProfit: number;
  totalWeight: number;
}

export interface LaunchWeekProjection {
  weekNumber: number;
  label: string;
  days: number;
  adOrdersPerDay: number;
  organicOrdersPerDay: number;
  totalOrders: number;
  totalCups: number;
  revenue: number;
  grossAdSpend: number;
  creditUsed: number;
  cashAdSpend: number;
  netProfit: number;
  cumulativeNetProfit: number;
  capexRemaining: number;
}

export interface Launch30DayResult {
  weeks: LaunchWeekProjection[];
  totalOrders: number;
  totalCups: number;
  totalRevenue: number;
  totalGrossAdSpend: number;
  totalCreditUsed: number;
  totalCashAdSpend: number;
  totalNetProfit: number;
  totalCapex: number;
  recoveredCapexPct: number;
  breaksEvenWithin30Days: boolean;
}

export function getMenuSellingPrice(
  menu: MenuItem,
  platform?: DeliveryPlatform
): number {
  if (platform && platform !== 'grab') {
    const custom = menu.platformPrices?.[platform];
    if (typeof custom === 'number' && Number.isFinite(custom) && custom >= 0) {
      return custom;
    }
  }
  return menu.sellingPrice;
}

export function calculateWeightedAverages(
  metricsList: MenuMetrics[],
  includeHiddenCosts: boolean
): WeightedAveragesResult {
  if (metricsList.length === 0) {
    return {
      avgPrice: 0,
      avgRawIngredientCost: 0,
      avgActiveCost: 0,
      avgBaselineProfit: 0,
      avgRealProfit: 0,
      avgActiveProfit: 0,
      totalWeight: 0,
    };
  }

  const rawWeightSum = metricsList.reduce(
    (sum, m) => sum + Math.max(0, m.menu.salesMixPct ?? 0),
    0
  );
  const useWeights = rawWeightSum > 0;
  const totalWeight = useWeights ? rawWeightSum : metricsList.length;

  let wPrice = 0;
  let wRawIng = 0;
  let wActiveCost = 0;
  let wBaseProfit = 0;
  let wRealProfit = 0;
  let wActiveProfit = 0;

  for (const m of metricsList) {
    const w = useWeights ? Math.max(0, m.menu.salesMixPct ?? 0) : 1;
    wPrice += (m.effectiveSellingPrice ?? m.menu.sellingPrice) * w;
    wRawIng += m.rawIngredientCost * w;
    wActiveCost += (includeHiddenCosts ? m.realTotalCost : m.baselineTotalCost) * w;
    wBaseProfit += m.baselineNetProfit * w;
    wRealProfit += m.realNetProfit * w;
    wActiveProfit += (includeHiddenCosts ? m.realNetProfit : m.baselineNetProfit) * w;
  }

  return {
    avgPrice: wPrice / totalWeight,
    avgRawIngredientCost: wRawIng / totalWeight,
    avgActiveCost: wActiveCost / totalWeight,
    avgBaselineProfit: wBaseProfit / totalWeight,
    avgRealProfit: wRealProfit / totalWeight,
    avgActiveProfit: wActiveProfit / totalWeight,
    totalWeight: rawWeightSum,
  };
}

export function simulate30DayLaunch(params: {
  avgCupPrice: number;
  avgCupCost: number;
  settings: StoreSettings;
  grabAdsSim: GrabAdsSimConfig;
  totalCapex: number;
  openDaysPerMonth: number;
}): Launch30DayResult {
  const { avgCupPrice, avgCupCost, settings, grabAdsSim, totalCapex, openDaysPerMonth } = params;
  const rampStages = [
    { weekNumber: 1, label: 'สัปดาห์ที่ 1 (เปิดตัว + ใช้เครดิตฟรี)', days: 7, adFactor: 0.75, orgFactor: 0.25 },
    { weekNumber: 2, label: 'สัปดาห์ที่ 2 (เริ่มมีรีวิว + เซตคู่)', days: 7, adFactor: 1.0, orgFactor: 0.6 },
    { weekNumber: 3, label: 'สัปดาห์ที่ 3 (ลูกค้าซ้ำเริ่มโต)', days: 7, adFactor: 1.15, orgFactor: 1.0 },
    { weekNumber: 4, label: 'สัปดาห์ที่ 4 (ออเดอร์เสถียร)', days: 9, adFactor: 1.25, orgFactor: 1.4 },
  ];

  let remainingCredit = Math.max(0, grabAdsSim.freeTrialCredit);
  let cumulativeNetProfit = 0;
  let totalOrders = 0;
  let totalCups = 0;
  let totalRevenue = 0;
  let totalGrossAdSpend = 0;
  let totalCreditUsed = 0;
  let totalCashAdSpend = 0;

  const cupsPerOrder = Math.max(1, grabAdsSim.avgCupsPerOrder);
  const weeks: LaunchWeekProjection[] = rampStages.map((stage) => {
    const adOrdersPerDay = Math.round(grabAdsSim.adOrdersPerDay * stage.adFactor);
    const organicOrdersPerDay = Math.round(grabAdsSim.organicOrdersPerDay * stage.orgFactor);

    const daily = simulateGrabAdsDaily(
      {
        ...grabAdsSim,
        adOrdersPerDay,
        organicOrdersPerDay,
      },
      avgCupPrice,
      avgCupCost,
      settings,
      openDaysPerMonth
    );

    const weekOrders = (adOrdersPerDay + organicOrdersPerDay) * stage.days;
    const weekCups = weekOrders * cupsPerOrder;
    const weekRevenue = daily.totalDailyRevenue * stage.days;
    const grossAdSpend = daily.actualDailyAdSpend * stage.days;

    const creditUsed = Math.min(remainingCredit, grossAdSpend);
    remainingCredit -= creditUsed;
    const cashAdSpend = grossAdSpend - creditUsed;

    // daily.totalDailyProfit already deducted grossAdSpend; adding creditUsed back reflects real cash profit
    const netProfit = daily.totalDailyProfit * stage.days + creditUsed;
    cumulativeNetProfit += netProfit;
    const capexRemaining = Math.max(0, totalCapex - cumulativeNetProfit);

    totalOrders += weekOrders;
    totalCups += weekCups;
    totalRevenue += weekRevenue;
    totalGrossAdSpend += grossAdSpend;
    totalCreditUsed += creditUsed;
    totalCashAdSpend += cashAdSpend;

    return {
      weekNumber: stage.weekNumber,
      label: stage.label,
      days: stage.days,
      adOrdersPerDay,
      organicOrdersPerDay,
      totalOrders: weekOrders,
      totalCups: weekCups,
      revenue: weekRevenue,
      grossAdSpend,
      creditUsed,
      cashAdSpend,
      netProfit,
      cumulativeNetProfit,
      capexRemaining,
    };
  });

  const recoveredCapexPct =
    totalCapex > 0 ? Math.max(0, (cumulativeNetProfit / totalCapex) * 100) : 100;

  return {
    weeks,
    totalOrders,
    totalCups,
    totalRevenue,
    totalGrossAdSpend,
    totalCreditUsed,
    totalCashAdSpend,
    totalNetProfit: cumulativeNetProfit,
    totalCapex,
    recoveredCapexPct,
    breaksEvenWithin30Days: cumulativeNetProfit >= totalCapex,
  };
}

export function getEffectiveGpRate(gpPercent: number, vatOnGpPercent: number): number {
  const gp = Math.max(0, gpPercent) / 100;
  const vat = Math.max(0, vatOnGpPercent) / 100;
  return gp * (1 + vat);
}

export function getNetReceiveRate(settings: StoreSettings): number {
  const effectiveGp = getEffectiveGpRate(settings.gpPercent, settings.vatOnGpPercent);
  return Math.max(0.01, 1 - effectiveGp);
}

export function getIngredientUnitCost(ing: Ingredient): IngredientUnitCostResult {
  if (ing.packSize <= 0) {
    return {
      usableBaseUnits: 0,
      costPerBaseUnit: 0,
      costPerTbsp: ing.gramsPerTbsp ? 0 : undefined,
    };
  }

  let usableBaseUnits = ing.packSize;
  if (
    ing.densityGPerMl &&
    ing.densityGPerMl > 0 &&
    ing.packUnit === 'g' &&
    ing.calcUnit === 'ml'
  ) {
    usableBaseUnits = ing.packSize / ing.densityGPerMl;
  } else if (
    ing.yieldMlPerPiece &&
    ing.yieldMlPerPiece > 0 &&
    ing.packUnit === 'piece' &&
    ing.calcUnit === 'ml'
  ) {
    usableBaseUnits = ing.packSize * ing.yieldMlPerPiece;
  }

  const costPerBaseUnit = usableBaseUnits > 0 ? Math.max(0, ing.packPrice) / usableBaseUnits : 0;
  const costPerTbsp =
    ing.gramsPerTbsp && ing.gramsPerTbsp > 0 ? costPerBaseUnit * ing.gramsPerTbsp : undefined;

  return { usableBaseUnits, costPerBaseUnit, costPerTbsp };
}

export function getRecipeLineCost(line: RecipeLine, ing: Ingredient | undefined): number {
  if (!ing || line.amount <= 0) return 0;
  const unitInfo = getIngredientUnitCost(ing);
  if (line.unit === 'tbsp') {
    return line.amount * (unitInfo.costPerTbsp ?? 0);
  }
  return line.amount * unitInfo.costPerBaseUnit;
}

export function getPackagingItemUnitCost(item: PackagingItem): number {
  if (!item.active || item.packQty <= 0) return 0;
  return Math.max(0, item.packPrice) / item.packQty;
}

export type FoodPackagingGroup = 'fries' | 'wonton' | 'toast';

export function inferFoodGroupFromMenu(
  menu: Pick<MenuItem, 'category' | 'name'>
): FoodPackagingGroup | undefined {
  if (menu.category === 'other') return 'toast';
  if (menu.category === 'fried') {
    const lower = menu.name.toLowerCase();
    if (lower.includes('เกี๊ยว')) return 'wonton';
    return 'fries';
  }
  return undefined;
}

export function getPackagingItemsForOrder(
  items: PackagingItem[],
  cupSize: CupSize = '20oz',
  menuCategory?: MenuCategory,
  foodGroup?: FoodPackagingGroup
): PackagingItem[] {
  const isFoodMenu = menuCategory === 'fried' || menuCategory === 'other' || Boolean(foodGroup);
  const resolvedFoodGroup: FoodPackagingGroup | undefined =
    foodGroup ??
    (menuCategory === 'other' ? 'toast' : menuCategory === 'fried' ? 'fries' : undefined);

  return items.filter((item) => {
    if (!item.active || item.packQty <= 0) return false;
    const scope = item.appliesTo ?? 'all';
    if (isFoodMenu) {
      if (scope !== 'fried') return false;
      if (resolvedFoodGroup && item.usageGroups && item.usageGroups.length > 0) {
        return item.usageGroups.includes(resolvedFoodGroup);
      }
      return true;
    }
    if (scope === 'fried') return false;
    if (scope !== 'all' && scope !== cupSize) return false;
    return true;
  });
}

export function getPackagingCostPerCup(
  items: PackagingItem[],
  cupSize: CupSize = '20oz',
  menuCategory?: MenuCategory,
  foodGroup?: FoodPackagingGroup
): number {
  return getPackagingItemsForOrder(items, cupSize, menuCategory, foodGroup).reduce(
    (sum, item) => sum + getPackagingItemUnitCost(item),
    0
  );
}

export function getUtilitiesPerCup(hidden: HiddenCostConfig): number {
  if (hidden.includeUtilities === false) return 0;
  if (hidden.utilitiesMode === 'per_cup') {
    return Math.max(0, hidden.utilitiesPerCupDirect);
  }
  const monthlyCups = Math.max(1, hidden.expectedCupsPerDay * hidden.openDaysPerMonth);
  const totalMonthly =
    Math.max(0, hidden.monthlyWater) +
    Math.max(0, hidden.monthlyElectric) +
    Math.max(0, hidden.monthlyOtherFixed);
  return totalMonthly / monthlyCups;
}

export function getLaborPerCup(hidden: HiddenCostConfig): number {
  if (!hidden.includeLabor) return 0;
  if (hidden.laborMode === 'per_cup') {
    return Math.max(0, hidden.laborPerCupDirect);
  }
  const cupsPerDay = Math.max(1, hidden.expectedCupsPerDay);
  return Math.max(0, hidden.dailyLabor) / cupsPerDay;
}

export function calculateAddOnProfit(
  addOn: MenuAddOn,
  settings: StoreSettings
): AddOnMetric {
  const netReceive = Math.max(0, addOn.extraPrice) * getNetReceiveRate(settings);
  const netProfit = netReceive - Math.max(0, addOn.extraCost);
  return {
    addOn,
    netReceive,
    netProfit,
    isLoss: netProfit < 0,
  };
}

export function calculateMenuMetrics(
  menu: MenuItem,
  ingredients: Ingredient[],
  packaging: PackagingItem[],
  settings: StoreSettings,
  hidden: HiddenCostConfig
): MenuMetrics {
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));
  const netReceiveRate = getNetReceiveRate(settings);

  let rawIngredientCost = 0;
  let hasEstimatedIngredient = false;
  const lineCosts = menu.recipe.map((line) => {
    const ing = ingMap.get(line.ingredientId);
    const cost = getRecipeLineCost(line, ing);
    rawIngredientCost += cost;
    if (ing?.isEstimated) {
      hasEstimatedIngredient = true;
    }
    return {
      line,
      ingredientName: ing?.name ?? line.ingredientId,
      cost,
      isEstimated: Boolean(ing?.isEstimated),
    };
  });

  const effectiveSellingPrice = getMenuSellingPrice(menu, settings.platform);
  const packagingCost = getPackagingCostPerCup(
    packaging,
    menu.cupSize ?? '20oz',
    menu.category,
    inferFoodGroupFromMenu(menu)
  );
  const extraCostPerCup = Math.max(0, menu.extraCostPerCup ?? 0);
  const baselineTotalCost = rawIngredientCost + packagingCost + extraCostPerCup;
  const netReceive = effectiveSellingPrice * netReceiveRate;
  const baselineNetProfit = netReceive - baselineTotalCost;
  const baselineMarginPct =
    effectiveSellingPrice > 0 ? (baselineNetProfit / effectiveSellingPrice) * 100 : 0;

  const wasteCost = rawIngredientCost * (Math.max(0, hidden.wastePercent) / 100);
  const utilitiesPerCup = getUtilitiesPerCup(hidden);
  const laborPerCup = getLaborPerCup(hidden);
  const totalHiddenCost = wasteCost + utilitiesPerCup + laborPerCup;

  const realTotalCost = baselineTotalCost + totalHiddenCost;
  const realNetProfit = netReceive - realTotalCost;
  const realMarginPct =
    effectiveSellingPrice > 0 ? (realNetProfit / effectiveSellingPrice) * 100 : 0;

  const activeTotalCost = hidden.includeHiddenCosts ? realTotalCost : baselineTotalCost;
  const activeNetProfit = netReceive - activeTotalCost;
  const activeMarginPct =
    effectiveSellingPrice > 0 ? (activeNetProfit / effectiveSellingPrice) * 100 : 0;

  const targetSellingPrice = (activeTotalCost + settings.targetProfitPerCup) / netReceiveRate;

  // @aezs.tk TikTok formula: ((ต้นทุนรวมค่าแรง) * 2) * (1 + adBuffer%) / netReceiveRate
  const aezsAdMultiplier = 1 + Math.max(0, settings.aezsAdBufferPct) / 100;
  const aezsFormulaPrice = (realTotalCost * 2 * aezsAdMultiplier) / netReceiveRate;

  const addOnMetrics = (menu.addOns ?? []).map((ao) => calculateAddOnProfit(ao, settings));

  return {
    menu,
    effectiveSellingPrice,
    rawIngredientCost,
    packagingCost,
    extraCostPerCup,
    baselineTotalCost,
    netReceive,
    baselineNetProfit,
    baselineMarginPct,
    wasteCost,
    utilitiesPerCup,
    laborPerCup,
    totalHiddenCost,
    realTotalCost,
    realNetProfit,
    realMarginPct,
    activeTotalCost,
    activeNetProfit,
    activeMarginPct,
    targetSellingPrice,
    aezsFormulaPrice,
    hasEstimatedIngredient,
    lineCosts,
    addOnMetrics,
  };
}

export function calculateBreakEven(
  equipment: EquipmentItem[],
  avgNetProfitPerCup: number,
  expectedCupsPerDay: number,
  openDaysPerMonth: number
): BreakEvenResult {
  const totalCapex = equipment.reduce(
    (sum, item) => sum + (item.active ? Math.max(0, item.cost) : 0),
    0
  );
  const safeCupsPerDay = Math.max(1, expectedCupsPerDay);
  const safeDaysPerMonth = Math.max(1, openDaysPerMonth);

  if (avgNetProfitPerCup <= 0) {
    return {
      totalCapex,
      isProfitable: false,
      avgNetProfitPerCup,
      breakEvenCups: Infinity,
      breakEvenDays: Infinity,
      breakEvenMonths: Infinity,
      chartPoints: Array.from({ length: 7 }, (_, i) => ({
        day: i * 10,
        cumulativeProfit: i * 10 * safeCupsPerDay * avgNetProfitPerCup,
        capex: totalCapex,
      })),
    };
  }

  const breakEvenCups = totalCapex > 0 ? Math.ceil(totalCapex / avgNetProfitPerCup) : 0;
  const breakEvenDays = breakEvenCups > 0 ? Math.ceil(breakEvenCups / safeCupsPerDay) : 0;
  const breakEvenMonths = breakEvenDays / safeDaysPerMonth;

  const maxDay = Math.min(180, Math.max(30, Math.ceil(breakEvenDays * 1.45)));
  const step = Math.max(1, Math.round(maxDay / 12));
  const chartPoints: { day: number; cumulativeProfit: number; capex: number }[] = [];

  for (let d = 0; d <= maxDay; d += step) {
    chartPoints.push({
      day: d,
      cumulativeProfit: d * safeCupsPerDay * avgNetProfitPerCup,
      capex: totalCapex,
    });
  }
  if (chartPoints[chartPoints.length - 1]?.day !== maxDay) {
    chartPoints.push({
      day: maxDay,
      cumulativeProfit: maxDay * safeCupsPerDay * avgNetProfitPerCup,
      capex: totalCapex,
    });
  }

  return {
    totalCapex,
    isProfitable: true,
    avgNetProfitPerCup,
    breakEvenCups,
    breakEvenDays,
    breakEvenMonths,
    chartPoints,
  };
}

export interface CashRecoveryResult {
  totalPaid: number;
  totalReturned: number;
  totalRestockReserve: number;
  totalRealProfitReturned: number;
  hasEstimatedRestock: boolean;
  totalLoggedOrders: number;
  remainingToRecover: number;
  netSurplus: number;
  recoveryPct: number;
  isRecovered: boolean;
  remainingOrders: number;
  remainingDays: number;
}

export function calculateCashRecovery(
  equipment: EquipmentItem[],
  cashReturns: CashReturnEntry[],
  avgProfitPerOrder: number,
  expectedOrdersPerDay: number,
  avgCostPerOrder = 0
): CashRecoveryResult {
  const totalPaid = equipment.reduce(
    (sum, item) => sum + (item.active ? Math.max(0, item.cost) : 0),
    0
  );
  const totalReturned = cashReturns.reduce(
    (sum, r) => sum + Math.max(0, r.netReceivedBaht),
    0
  );
  let totalRestockReserve = 0;
  let hasEstimatedRestock = false;
  const safeAvgCost = Math.max(0, avgCostPerOrder || 0);
  for (const r of cashReturns) {
    if (
      typeof r.restockCostBaht === 'number' &&
      Number.isFinite(r.restockCostBaht) &&
      r.restockCostBaht >= 0
    ) {
      totalRestockReserve += r.restockCostBaht;
    } else {
      const est = Math.max(0, r.ordersCount) * safeAvgCost;
      totalRestockReserve += est;
      if (r.ordersCount > 0 && safeAvgCost > 0) {
        hasEstimatedRestock = true;
      }
    }
  }
  const totalRealProfitReturned = totalReturned - totalRestockReserve;

  const totalLoggedOrders = cashReturns.reduce(
    (sum, r) => sum + Math.max(0, r.ordersCount),
    0
  );
  const remainingToRecover = Math.max(0, totalPaid - totalReturned);
  const netSurplus = totalReturned - totalPaid;
  const recoveryPct =
    totalPaid > 0 ? Math.min(100, (totalReturned / totalPaid) * 100) : 100;
  const isRecovered = totalPaid > 0 && totalReturned >= totalPaid;
  const remainingOrders =
    remainingToRecover <= 0
      ? 0
      : avgProfitPerOrder > 0
        ? Math.ceil(remainingToRecover / avgProfitPerOrder)
        : Infinity;
  const remainingDays =
    remainingOrders === 0
      ? 0
      : Number.isFinite(remainingOrders) && expectedOrdersPerDay > 0
        ? Math.ceil(remainingOrders / expectedOrdersPerDay)
        : Infinity;

  return {
    totalPaid,
    totalReturned,
    totalRestockReserve,
    totalRealProfitReturned,
    hasEstimatedRestock,
    totalLoggedOrders,
    remainingToRecover,
    netSurplus,
    recoveryPct,
    isRecovered,
    remainingOrders,
    remainingDays,
  };
}

function solvePromoListPrice(
  costPlusAd: number,
  profitGoal: number,
  promo: PromoSimConfig,
  netReceiveRate: number
): number {
  const needed = costPlusAd + profitGoal;
  const share = Math.max(0, Math.min(100, promo.merchantSharePct)) / 100;

  if (promo.discountMode === 'percent') {
    const discFraction = (Math.max(0, promo.discountValue) / 100) * share;
    const denom =
      promo.gpBasis === 'list_price'
        ? netReceiveRate - discFraction
        : (1 - discFraction) * netReceiveRate;
    if (denom <= 0.01) return Infinity;
    return needed / denom;
  } else {
    const merchantDiscBaht = Math.max(0, promo.discountValue) * share;
    if (promo.gpBasis === 'list_price') {
      return (needed + merchantDiscBaht) / netReceiveRate;
    } else {
      return needed / netReceiveRate + merchantDiscBaht;
    }
  }
}

export function simulateSingleCupPromo(
  menuMetrics: MenuMetrics,
  promo: PromoSimConfig,
  settings: StoreSettings,
  includeHiddenCosts: boolean
): SingleCupPromoResult {
  const netReceiveRate = getNetReceiveRate(settings);
  const listPrice = Math.max(0, promo.listPrice);
  const activeCost = includeHiddenCosts ? menuMetrics.realTotalCost : menuMetrics.baselineTotalCost;
  const share = Math.max(0, Math.min(100, promo.merchantSharePct)) / 100;

  const totalDiscount =
    promo.discountMode === 'percent'
      ? listPrice * (Math.max(0, promo.discountValue) / 100)
      : Math.max(0, promo.discountValue);

  const merchantDiscount = totalDiscount * share;
  const customerPays = Math.max(0, listPrice - totalDiscount);

  const netReceive =
    promo.gpBasis === 'list_price'
      ? listPrice * netReceiveRate - merchantDiscount
      : Math.max(0, listPrice - merchantDiscount) * netReceiveRate;

  const adCostPerCup = Math.max(0, promo.adCostPerCup);
  const netProfit = netReceive - activeCost - adCostPerCup;
  const marginPct = customerPays > 0 ? (netProfit / customerPays) * 100 : 0;

  const minSafeListPrice = solvePromoListPrice(activeCost + adCostPerCup, 0, promo, netReceiveRate);
  const recommendedListPrice = solvePromoListPrice(
    activeCost + adCostPerCup,
    promo.targetProfit,
    promo,
    netReceiveRate
  );

  return {
    listPrice,
    totalDiscount,
    merchantDiscount,
    customerPays,
    netReceive,
    activeCost,
    adCostPerCup,
    netProfit,
    marginPct,
    minSafeListPrice,
    recommendedListPrice,
    isLoss: netProfit < 0,
  };
}

export function simulateComboSet(
  combo: ComboSet,
  metricsMap: Map<string, MenuMetrics>,
  settings: StoreSettings,
  includeHiddenCosts: boolean
): ComboSimResult {
  const netReceiveRate = getNetReceiveRate(settings);
  const items = combo.menuIds
    .map((id) => metricsMap.get(id))
    .filter((m): m is MenuMetrics => Boolean(m));

  const cupCount = Math.max(1, items.length);
  const regularPriceSum = items.reduce((s, m) => s + m.menu.sellingPrice, 0);
  const rawIngredientCost = items.reduce((s, m) => s + m.rawIngredientCost, 0);
  const packagingCost = items.reduce((s, m) => s + m.packagingCost, 0);
  const hiddenCost = includeHiddenCosts ? items.reduce((s, m) => s + m.totalHiddenCost, 0) : 0;
  const totalSetCost = rawIngredientCost + packagingCost + hiddenCost;

  const netReceive = combo.listPrice * netReceiveRate - Math.max(0, combo.merchantDiscountBaht);
  const adCostPerOrder = Math.max(0, combo.adCostPerOrder);
  const adCostPerCup = adCostPerOrder / cupCount;

  const netProfitOrder = netReceive - totalSetCost - adCostPerOrder;
  const netProfitPerCup = netProfitOrder / cupCount;

  // Comparison: if the 1st menu in combo was ordered alone with the same full per-order ad fee
  const firstMenu = items[0];
  const singleCupProfitBeforeAd = firstMenu
    ? includeHiddenCosts
      ? firstMenu.realNetProfit
      : firstMenu.baselineNetProfit
    : 0;
  const singleCupAdComparisonProfit = singleCupProfitBeforeAd - adCostPerOrder;
  const adSavingsPerCupVsSingle = adCostPerOrder - adCostPerCup;

  return {
    combo,
    cupCount,
    regularPriceSum,
    rawIngredientCost,
    packagingCost,
    hiddenCost,
    totalSetCost,
    netReceive,
    adCostPerOrder,
    adCostPerCup,
    netProfitOrder,
    netProfitPerCup,
    singleCupAdComparisonProfit,
    adSavingsPerCupVsSingle,
    isLoss: netProfitOrder < 0,
  };
}

export function simulateGrabAdsDaily(
  ads: GrabAdsSimConfig,
  avgCupPrice: number,
  avgCupCost: number,
  settings: StoreSettings,
  openDaysPerMonth: number
): GrabAdsDailyResult {
  const netReceiveRate = getNetReceiveRate(settings);
  const cupsPerOrder = Math.max(1, ads.avgCupsPerOrder);
  const aov = avgCupPrice * cupsPerOrder;

  let rawCpo = 0;
  if (ads.cpoMode === 'manual_pct') {
    rawCpo = aov * (Math.max(0, ads.manualCpoPct) / 100);
  } else if (ads.cpoMode === 'manual_baht') {
    rawCpo = Math.max(0, ads.manualCpoBaht);
  } else {
    rawCpo = Math.max(0, ads.autoCpoBaht);
  }

  const adOrders = Math.max(0, ads.adOrdersPerDay);
  const organicOrders = Math.max(0, ads.organicOrdersPerDay);

  const uncappedDailySpend = adOrders * rawCpo;
  const dailyBudgetCap = Math.max(0, ads.dailyBudgetCap);
  const actualDailyAdSpend = Math.min(dailyBudgetCap, uncappedDailySpend);
  const isBudgetCapped = uncappedDailySpend > dailyBudgetCap && dailyBudgetCap > 0;
  const effectiveCpo = adOrders > 0 ? actualDailyAdSpend / adOrders : 0;
  const adCostPerCup = effectiveCpo / cupsPerOrder;

  const profitPerCupBeforeAds =
    avgCupPrice * netReceiveRate - avgCupCost - Math.max(0, ads.avgMerchantDiscountPerCup);
  const deliverySubsidy = Math.max(0, ads.deliverySubsidyPerOrder ?? 0);
  const orderProfitBeforeAds = profitPerCupBeforeAds * cupsPerOrder - deliverySubsidy;

  const adOrdersNetProfit = adOrders * orderProfitBeforeAds - actualDailyAdSpend;
  const adOrderProfitEach = adOrders > 0 ? adOrdersNetProfit / adOrders : orderProfitBeforeAds - rawCpo;
  const organicOrdersNetProfit = organicOrders * orderProfitBeforeAds;
  const totalDailyProfit = adOrdersNetProfit + organicOrdersNetProfit;
  const monthlyProjectedProfit = totalDailyProfit * Math.max(1, openDaysPerMonth);

  const adRevenue = adOrders * aov;
  const totalDailyRevenue = (adOrders + organicOrders) * aov;
  const roas = actualDailyAdSpend > 0 ? adRevenue / actualDailyAdSpend : 0;
  const trialCreditDays =
    actualDailyAdSpend > 0 ? Math.max(0, ads.freeTrialCredit) / actualDailyAdSpend : Infinity;

  const isAdOrderLosingMoney = adOrders > 0 ? adOrdersNetProfit < 0 : adOrderProfitEach < 0;

  return {
    aov,
    rawCpo,
    uncappedDailySpend,
    actualDailyAdSpend,
    isBudgetCapped,
    effectiveCpo,
    adCostPerCup,
    profitPerCupBeforeAds,
    adOrderProfitEach,
    adOrdersNetProfit,
    organicOrdersNetProfit,
    totalDailyProfit,
    monthlyProjectedProfit,
    adRevenue,
    totalDailyRevenue,
    roas,
    trialCreditDays,
    isAdOrderLosingMoney,
  };
}

export interface ShoppingListLine {
  id: string;
  name: string;
  kind: 'ingredient' | 'packaging';
  requiredDisplay: string;
  packDescription: string;
  packPrice: number;
  exactPacks: number;
  packsToBuy: number;
  cashToBuy: number;
  usageValue: number;
  isEstimated: boolean;
}

export interface ShoppingListResult {
  daysToStock: number;
  cupsPerDay: number;
  totalCups: number;
  wastePercent: number;
  ingredientLines: ShoppingListLine[];
  packagingLines: ShoppingListLine[];
  totalIngredientCash: number;
  totalPackagingCash: number;
  totalCashNeeded: number;
  totalUsageValue: number;
}

export function calculateShoppingList(
  menus: MenuItem[],
  ingredients: Ingredient[],
  packaging: PackagingItem[],
  cupsPerDay: number,
  daysToStock: number,
  wastePercent: number
): ShoppingListResult {
  const safeDays = Math.max(1, daysToStock);
  const safeCupsPerDay = Math.max(1, cupsPerDay);
  const totalCups = safeDays * safeCupsPerDay;
  const wasteMult = 1 + Math.max(0, wastePercent) / 100;

  const activeMenus = menus.filter((m) => m.active !== false);
  if (activeMenus.length === 0) {
    return {
      daysToStock: safeDays,
      cupsPerDay: safeCupsPerDay,
      totalCups: 0,
      wastePercent: Math.max(0, wastePercent),
      ingredientLines: [],
      packagingLines: [],
      totalIngredientCash: 0,
      totalPackagingCash: 0,
      totalCashNeeded: 0,
      totalUsageValue: 0,
    };
  }

  const weightSum = activeMenus.reduce((s, m) => s + Math.max(0, m.salesMixPct ?? 0), 0);
  const useWeights = weightSum > 0;
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));
  const reqBaseByIng = new Map<string, number>();
  let cups16 = 0;
  let cups20 = 0;
  let friedBoxes = 0;

  for (const menu of activeMenus) {
    const share = useWeights
      ? Math.max(0, menu.salesMixPct ?? 0) / weightSum
      : 1 / Math.max(1, activeMenus.length);
    const expectedMenuCups = totalCups * share;
    if (menu.category === 'fried') {
      friedBoxes += expectedMenuCups;
    } else if ((menu.cupSize ?? '20oz') === '16oz') {
      cups16 += expectedMenuCups;
    } else {
      cups20 += expectedMenuCups;
    }

    for (const line of menu.recipe) {
      const ing = ingMap.get(line.ingredientId);
      if (!ing || line.amount <= 0) continue;
      let baseQtyPerCup = line.amount;
      if (line.unit === 'tbsp') {
        baseQtyPerCup = line.amount * (ing.gramsPerTbsp ?? 0);
      }
      const prev = reqBaseByIng.get(ing.id) ?? 0;
      reqBaseByIng.set(ing.id, prev + expectedMenuCups * baseQtyPerCup * wasteMult);
    }
  }

  const ingredientLines: ShoppingListLine[] = [];
  for (const ing of ingredients) {
    const requiredBase = reqBaseByIng.get(ing.id) ?? 0;
    if (requiredBase <= 0) continue;

    const unitInfo = getIngredientUnitCost(ing);
    const exactPacks =
      unitInfo.usableBaseUnits > 0 ? requiredBase / unitInfo.usableBaseUnits : 0;
    const packsToBuy = exactPacks > 0 ? Math.ceil(exactPacks) : 0;
    const cashToBuy = packsToBuy * Math.max(0, ing.packPrice);
    const usageValue = exactPacks * Math.max(0, ing.packPrice);

    const unitText =
      ing.calcUnit === 'ml' ? 'มล.' : ing.calcUnit === 'piece' ? 'ตัก/ชิ้น' : 'ก.';
    const packUnitText =
      ing.packUnit === 'piece'
        ? ing.calcUnit === 'piece'
          ? 'ตัก/ชิ้น'
          : 'ลูก'
        : ing.packUnit === 'g'
          ? 'ก.'
          : 'มล.';

    ingredientLines.push({
      id: ing.id,
      name: ing.name,
      kind: 'ingredient',
      requiredDisplay: `${Math.ceil(requiredBase).toLocaleString()} ${unitText}`,
      packDescription: `${ing.packSize.toLocaleString()} ${packUnitText} / ฿${ing.packPrice}`,
      packPrice: ing.packPrice,
      exactPacks,
      packsToBuy,
      cashToBuy,
      usageValue,
      isEstimated: ing.isEstimated,
    });
  }

  ingredientLines.sort((a, b) => b.cashToBuy - a.cashToBuy);

  const totalDrinkCups = cups16 + cups20;
  const packagingLines: ShoppingListLine[] = [];
  for (const pkg of packaging) {
    if (!pkg.active || pkg.packQty <= 0) continue;
    const scope = pkg.appliesTo ?? 'all';
    const targetPkgCups =
      scope === 'fried'
        ? friedBoxes
        : scope === '16oz'
          ? cups16
          : scope === '20oz'
            ? cups20
            : totalDrinkCups;
    if (targetPkgCups <= 0) continue;

    const requiredQty = targetPkgCups * wasteMult;
    const exactPacks = requiredQty / pkg.packQty;
    const packsToBuy = Math.ceil(exactPacks);
    const cashToBuy = packsToBuy * Math.max(0, pkg.packPrice);
    const usageValue = exactPacks * Math.max(0, pkg.packPrice);

    packagingLines.push({
      id: pkg.id,
      name: pkg.name,
      kind: 'packaging',
      requiredDisplay: `${Math.ceil(requiredQty).toLocaleString()} ${pkg.unitLabel}`,
      packDescription: `${pkg.packQty.toLocaleString()} ${pkg.unitLabel} / ฿${pkg.packPrice}`,
      packPrice: pkg.packPrice,
      exactPacks,
      packsToBuy,
      cashToBuy,
      usageValue,
      isEstimated: pkg.isEstimated,
    });
  }

  const totalIngredientCash = ingredientLines.reduce((s, l) => s + l.cashToBuy, 0);
  const totalPackagingCash = packagingLines.reduce((s, l) => s + l.cashToBuy, 0);
  const totalCashNeeded = totalIngredientCash + totalPackagingCash;
  const totalUsageValue =
    ingredientLines.reduce((s, l) => s + l.usageValue, 0) +
    packagingLines.reduce((s, l) => s + l.usageValue, 0);

  return {
    daysToStock: safeDays,
    cupsPerDay: safeCupsPerDay,
    totalCups,
    wastePercent: Math.max(0, wastePercent),
    ingredientLines,
    packagingLines,
    totalIngredientCash,
    totalPackagingCash,
    totalCashNeeded,
    totalUsageValue,
  };
}

export interface DailyLogEvaluated {
  entry: DailyLogEntry;
  totalCups: number;
  grossSales: number;
  grabGpBaht: number;
  netGrabPayout: number;
  cogsBaht: number;
  cashAdSpend: number;
  creditUsed: number;
  netCashProfit: number;
  cumulativeProfit: number;
  adPctOfSales: number;
  isAdOverLimit: boolean;
}

export interface DailyLogsSummary {
  rows: DailyLogEvaluated[];
  totalDays: number;
  totalCups: number;
  totalGrossSales: number;
  totalNetGrabPayout: number;
  totalCogs: number;
  totalAdSpendGross: number;
  totalCreditUsed: number;
  totalCashAdSpend: number;
  totalNetCashProfit: number;
  avgProfitPerCup: number;
  avgAdPctOfSales: number;
  totalCapex: number;
  capexRecoveredPct: number;
  capexRemaining: number;
}

export function evaluateDailyLogs(
  logs: DailyLogEntry[],
  metricsList: MenuMetrics[],
  settings: StoreSettings,
  hiddenCosts: HiddenCostConfig,
  totalCapex: number
): DailyLogsSummary {
  const netReceiveRate = getNetReceiveRate(settings);
  const gpRate = getEffectiveGpRate(settings.gpPercent, settings.vatOnGpPercent);
  const metricsMap = new Map(metricsList.map((m) => [m.menu.id, m]));
  const activeForWeight = metricsList.filter((m) => m.menu.active !== false);
  const weightedFallback = calculateWeightedAverages(
    activeForWeight.length > 0 ? activeForWeight : metricsList,
    hiddenCosts.includeHiddenCosts
  );

  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  let cumulativeProfit = 0;

  const rows: DailyLogEvaluated[] = sorted.map((entry) => {
    let totalCups = 0;
    let calcGross = 0;
    let cogsBaht = 0;

    for (const [menuId, rawCount] of Object.entries(entry.cupsByMenu)) {
      const count = Math.max(0, rawCount || 0);
      if (count <= 0) continue;
      const m = metricsMap.get(menuId);
      totalCups += count;
      if (m) {
        calcGross += count * m.menu.sellingPrice;
        cogsBaht +=
          count * (hiddenCosts.includeHiddenCosts ? m.realTotalCost : m.baselineTotalCost);
      }
    }

    // 5-second quick summary mode fallback when per-menu counts aren't entered
    if (totalCups === 0 && (entry.quickCupsTotal ?? 0) > 0) {
      totalCups = Math.max(0, entry.quickCupsTotal ?? 0);
      calcGross = totalCups * weightedFallback.avgPrice;
      cogsBaht = totalCups * weightedFallback.avgActiveCost;
    }

    const grossSales =
      entry.grossSalesOverride && entry.grossSalesOverride > 0
        ? entry.grossSalesOverride
        : calcGross;
    const grabGpBaht = grossSales * gpRate;
    const promo = Math.max(0, entry.merchantPromoBaht || 0);
    const netGrabPayout = grossSales * netReceiveRate - promo;

    const adGross = Math.max(0, entry.adSpendBaht || 0);
    const creditUsed = Math.min(adGross, Math.max(0, entry.adCreditUsedBaht || 0));
    const cashAdSpend = adGross - creditUsed;
    const extraWaste = Math.max(0, entry.extraWasteBaht || 0);

    const netCashProfit = netGrabPayout - cogsBaht - cashAdSpend - extraWaste;
    cumulativeProfit += netCashProfit;

    const adPctOfSales = grossSales > 0 ? (adGross / grossSales) * 100 : 0;

    return {
      entry,
      totalCups,
      grossSales,
      grabGpBaht,
      netGrabPayout,
      cogsBaht,
      cashAdSpend,
      creditUsed,
      netCashProfit,
      cumulativeProfit,
      adPctOfSales,
      isAdOverLimit: adPctOfSales > 10.001,
    };
  });

  const totalCups = rows.reduce((s, r) => s + r.totalCups, 0);
  const totalGrossSales = rows.reduce((s, r) => s + r.grossSales, 0);
  const totalNetGrabPayout = rows.reduce((s, r) => s + r.netGrabPayout, 0);
  const totalCogs = rows.reduce((s, r) => s + r.cogsBaht, 0);
  const totalAdSpendGross = rows.reduce((s, r) => s + (r.entry.adSpendBaht || 0), 0);
  const totalCreditUsed = rows.reduce((s, r) => s + r.creditUsed, 0);
  const totalCashAdSpend = rows.reduce((s, r) => s + r.cashAdSpend, 0);
  const totalNetCashProfit = cumulativeProfit;

  const avgProfitPerCup = totalCups > 0 ? totalNetCashProfit / totalCups : 0;
  const avgAdPctOfSales = totalGrossSales > 0 ? (totalAdSpendGross / totalGrossSales) * 100 : 0;
  const capexRecoveredPct =
    totalCapex > 0 ? Math.max(0, (totalNetCashProfit / totalCapex) * 100) : 100;
  const capexRemaining = Math.max(0, totalCapex - totalNetCashProfit);

  return {
    rows,
    totalDays: rows.length,
    totalCups,
    totalGrossSales,
    totalNetGrabPayout,
    totalCogs,
    totalAdSpendGross,
    totalCreditUsed,
    totalCashAdSpend,
    totalNetCashProfit,
    avgProfitPerCup,
    avgAdPctOfSales,
    totalCapex,
    capexRecoveredPct,
    capexRemaining,
  };
}

export interface OrderLineInput {
  menuId: string;
  quantity: number;
  addOnCounts?: Record<string, number>;
}

export interface OrderCalcInput {
  lines: OrderLineInput[];
  platform: DeliveryPlatform | 'offline';
  discountMode: 'none' | 'percent' | 'baht';
  discountValue: number;
  merchantSharePct?: number;
  adCostBaht: number;
  extraFeeBaht?: number;
  includeHiddenCosts: boolean;
}

export interface OrderLineAddOnEvaluated {
  id: string;
  name: string;
  count: number;
  extraPrice: number;
  extraCost: number;
}

export interface OrderLineEvaluated {
  menuId: string;
  menuName: string;
  category: MenuCategory;
  cupSize: CupSize;
  quantity: number;
  unitPrice: number;
  lineGrossSales: number;
  unitIngredientCost: number;
  unitPackagingCost: number;
  unitHiddenCost: number;
  unitActiveCost: number;
  lineCost: number;
  selectedAddOns: OrderLineAddOnEvaluated[];
  addOnsGrossSales: number;
  addOnsCost: number;
  hasMissingPrice: boolean;
  missingPriceNames: string[];
}

export interface OrderSummaryResult {
  items: OrderLineEvaluated[];
  totalUnits: number;
  grossSales: number;
  gpPercent: number;
  vatPercent: number;
  effectiveGpRate: number;
  gpBaseBaht: number;
  gpVatBaht: number;
  gpTotalBaht: number;
  totalDiscountBaht: number;
  merchantDiscountBaht: number;
  adCostBaht: number;
  extraFeeBaht: number;
  netPayoutToBank: number;
  totalIngredientCost: number;
  totalPackagingCost: number;
  totalHiddenCost: number;
  totalShopCost: number;
  netProfit: number;
  marginPct: number;
  isLoss: boolean;
  missingPriceItems: string[];
}

export function calculateOrderSummary(
  input: OrderCalcInput,
  menus: MenuItem[],
  ingredients: Ingredient[],
  packaging: PackagingItem[],
  settings: StoreSettings,
  hiddenCosts: HiddenCostConfig
): OrderSummaryResult {
  const menuMap = new Map(menus.map((m) => [m.id, m]));
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));

  let gpPercent = 0;
  let vatPercent = 0;
  if (input.platform !== 'offline') {
    const activePlatform = settings.platform ?? 'grab';
    if (input.platform === activePlatform) {
      gpPercent = settings.gpPercent;
      vatPercent = settings.vatOnGpPercent;
    } else {
      const pInfo = DELIVERY_PLATFORMS[input.platform];
      gpPercent = pInfo.defaultGpPercent;
      vatPercent = pInfo.defaultVatPercent;
    }
  }
  const effectiveGpRate = getEffectiveGpRate(gpPercent, vatPercent);

  const orderSettings: StoreSettings = {
    ...settings,
    platform: input.platform === 'offline' ? settings.platform : input.platform,
    gpPercent,
    vatOnGpPercent: vatPercent,
  };

  const items: OrderLineEvaluated[] = [];
  const missingSet = new Set<string>();

  let totalUnits = 0;
  let grossSales = 0;
  let totalIngredientCost = 0;
  let totalPackagingCost = 0;
  let totalHiddenCost = 0;
  let totalShopCost = 0;

  for (const line of input.lines) {
    const qty = Math.max(0, Math.floor(line.quantity || 0));
    if (qty <= 0) continue;
    const menu = menuMap.get(line.menuId);
    if (!menu) continue;

    const metrics = calculateMenuMetrics(
      menu,
      ingredients,
      packaging,
      orderSettings,
      hiddenCosts
    );
    const unitPrice =
      input.platform === 'offline'
        ? menu.sellingPrice
        : getMenuSellingPrice(menu, input.platform);

    const enabledAddOns = (menu.addOns ?? []).filter((a) => a.enabled);
    const selectedAddOns: OrderLineAddOnEvaluated[] = [];
    let addOnsGrossSales = 0;
    let addOnsCost = 0;
    if (line.addOnCounts && enabledAddOns.length > 0) {
      for (const addOn of enabledAddOns) {
        const cnt = Math.max(0, Math.floor(line.addOnCounts[addOn.id] || 0));
        if (cnt <= 0) continue;
        const ePrice = Math.max(0, addOn.extraPrice || 0);
        const eCost = Math.max(0, addOn.extraCost || 0);
        selectedAddOns.push({
          id: addOn.id,
          name: addOn.name,
          count: cnt,
          extraPrice: ePrice,
          extraCost: eCost,
        });
        addOnsGrossSales += ePrice * cnt;
        addOnsCost += eCost * cnt;
      }
    }

    const lineGrossSales = unitPrice * qty + addOnsGrossSales;
    const unitIngredientCost = metrics.rawIngredientCost + metrics.extraCostPerCup;
    const unitPackagingCost = metrics.packagingCost;
    const unitHiddenCost = input.includeHiddenCosts ? metrics.totalHiddenCost : 0;
    const unitActiveCost = input.includeHiddenCosts
      ? metrics.realTotalCost
      : metrics.baselineTotalCost;
    const lineCost = unitActiveCost * qty + addOnsCost;

    const cupSize = menu.cupSize ?? '20oz';
    const lineMissing = new Set<string>();
    for (const rLine of menu.recipe) {
      const ing = ingMap.get(rLine.ingredientId);
      if (ing && ing.packPrice <= 0) {
        lineMissing.add(ing.name);
        missingSet.add(ing.name);
      }
    }
    const reqPkgs = getPackagingItemsForOrder(
      packaging,
      cupSize,
      menu.category,
      inferFoodGroupFromMenu(menu)
    );
    for (const pkg of reqPkgs) {
      if (pkg.packPrice <= 0) {
        lineMissing.add(pkg.name);
        missingSet.add(pkg.name);
      }
    }

    const missingPriceNames = Array.from(lineMissing);
    items.push({
      menuId: menu.id,
      menuName: menu.name,
      category: menu.category,
      cupSize,
      quantity: qty,
      unitPrice,
      lineGrossSales,
      unitIngredientCost,
      unitPackagingCost,
      unitHiddenCost,
      unitActiveCost,
      lineCost,
      selectedAddOns,
      addOnsGrossSales,
      addOnsCost,
      hasMissingPrice: missingPriceNames.length > 0,
      missingPriceNames,
    });

    totalUnits += qty;
    grossSales += lineGrossSales;
    totalIngredientCost += unitIngredientCost * qty + addOnsCost;
    totalPackagingCost += unitPackagingCost * qty;
    totalHiddenCost += unitHiddenCost * qty;
    totalShopCost += lineCost;
  }

  const gpBaseBaht = grossSales * (gpPercent / 100);
  const gpVatBaht = gpBaseBaht * (vatPercent / 100);
  const gpTotalBaht = gpBaseBaht + gpVatBaht;

  const rawDiscount =
    input.discountMode === 'percent'
      ? grossSales * (Math.max(0, input.discountValue || 0) / 100)
      : input.discountMode === 'baht'
        ? Math.max(0, input.discountValue || 0)
        : 0;
  const totalDiscountBaht = Math.min(grossSales, rawDiscount);
  const share = Math.min(100, Math.max(0, input.merchantSharePct ?? 100)) / 100;
  const merchantDiscountBaht = totalDiscountBaht * share;

  const adCostBaht = grossSales > 0 ? Math.max(0, input.adCostBaht || 0) : 0;
  const extraFeeBaht = grossSales > 0 ? Math.max(0, input.extraFeeBaht || 0) : 0;
  const netPayoutToBank =
    grossSales - gpTotalBaht - merchantDiscountBaht - adCostBaht - extraFeeBaht;
  const netProfit = netPayoutToBank - totalShopCost;
  const marginPct = grossSales > 0 ? (netProfit / grossSales) * 100 : 0;
  const isLoss = totalUnits > 0 && netProfit < 0;

  return {
    items,
    totalUnits,
    grossSales,
    gpPercent,
    vatPercent,
    effectiveGpRate,
    gpBaseBaht,
    gpVatBaht,
    gpTotalBaht,
    totalDiscountBaht,
    merchantDiscountBaht,
    adCostBaht,
    extraFeeBaht,
    netPayoutToBank,
    totalIngredientCost,
    totalPackagingCost,
    totalHiddenCost,
    totalShopCost,
    netProfit,
    marginPct,
    isLoss,
    missingPriceItems: Array.from(missingSet),
  };
}
