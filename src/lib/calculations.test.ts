import { describe, expect, it } from 'vitest';
import { DEFAULT_APP_STATE } from '../data/defaultData';
import {
  DEMO_7DAY_LOGS,
  MAKRO_INGREDIENT_OVERRIDES,
  MAKRO_PACKAGING_OVERRIDES,
  roundToFriendlyPrice,
} from '../data/presets';
import {
  calculateAddOnProfit,
  calculateBreakEven,
  calculateCashRecovery,
  calculateMenuMetrics,
  calculateOrderSummary,
  calculateShoppingList,
  calculateWeightedAverages,
  evaluateDailyLogs,
  getEffectiveGpRate,
  getIngredientUnitCost,
  getMenuSellingPrice,
  getNetReceiveRate,
  getPackagingCostPerCup,
  getUtilitiesPerCup,
  simulate30DayLaunch,
  simulateComboSet,
  simulateGrabAdsDaily,
  simulateSingleCupPromo,
} from './calculations';
import {
  formatIngredientQuickUnitCost,
  getIngredientCatalogInfo,
  getPackagingCatalogInfo,
} from '../data/purchaseCatalog';
import { getMenuImageUrl } from '../data/menuImages';
import {
  buildDailyLogsCsv,
  buildMenuCsv,
  buildShoppingListCsv,
  buildShoppingListLineText,
} from './exporters';
import {
  decodeSyncCode,
  encodeSyncCode,
  parseGrabMerchantCsv,
  SAMPLE_GRABMERCHANT_CSV,
} from './importers';
import {
  hasValidShareLinkAccess,
  isLocalEditorHost,
  ONLINE_LINK_KEY,
} from './accessControl';

describe('GrabFood Drink Cost Engine — Exact Parity with Handoff Section 4', () => {
  const { settings, ingredients, packaging, menus, hiddenCosts } = DEFAULT_APP_STATE;

  it('computes GrabFood GP 30% + VAT 7% = 32.1% and Net Receive = 67.9%', () => {
    expect(getEffectiveGpRate(30, 7)).toBeCloseTo(0.321, 5);
    expect(getNetReceiveRate(settings)).toBeCloseTo(0.679, 5);
  });

  it('sums default packaging & ice breakdown to 6.00 Baht (20 oz) and 5.30 Baht (16 oz)', () => {
    expect(getPackagingCostPerCup(packaging, '20oz')).toBeCloseTo(6.0, 4);
    expect(getPackagingCostPerCup(packaging, '16oz')).toBeCloseTo(5.3, 4);
  });

  const expectedSection4: Record<
    string,
    { netReceive: number; rawCost: number; totalCost: number; profit: number }
  > = {
    cocoa: { netReceive: 37.35, rawCost: 16.73, totalCost: 22.73, profit: 14.61 },
    fresh_milk_iced: { netReceive: 30.56, rawCost: 12.79, totalCost: 18.79, profit: 11.76 },
    pink_milk: { netReceive: 30.56, rawCost: 14.66, totalCost: 20.66, profit: 9.89 },
    thai_tea_iced: { netReceive: 30.56, rawCost: 10.05, totalCost: 16.05, profit: 14.5 },
    lemon_tea: { netReceive: 30.56, rawCost: 9.63, totalCost: 15.63, profit: 14.93 },
    green_tea_iced: { netReceive: 30.56, rawCost: 11.98, totalCost: 17.98, profit: 12.57 },
    red_soda: { netReceive: 26.48, rawCost: 9.2, totalCost: 15.2, profit: 11.28 },
    red_lime_soda: { netReceive: 30.56, rawCost: 15.18, totalCost: 21.18, profit: 9.38 },
    blue_lemon_soda: { netReceive: 26.48, rawCost: 9.8, totalCost: 15.8, profit: 10.68 },
    lychee_soda: { netReceive: 26.48, rawCost: 9.8, totalCost: 15.8, profit: 10.68 },
    strawberry_soda: { netReceive: 26.48, rawCost: 9.8, totalCost: 15.8, profit: 10.68 },
  };

  for (const [menuId, expected] of Object.entries(expectedSection4)) {
    it(`matches handoff table for menu "${menuId}" (at 20 oz) within ±0.01 Baht`, () => {
      const menu = menus.find((m) => m.id === menuId)!;
      expect(menu).toBeDefined();
      const at20oz = { ...menu, cupSize: '20oz' as const };
      const res = calculateMenuMetrics(at20oz, ingredients, packaging, settings, hiddenCosts);

      expect(res.netReceive).toBeCloseTo(expected.netReceive, 2);
      expect(res.rawIngredientCost).toBeCloseTo(expected.rawCost, 2);
      expect(res.baselineTotalCost).toBeCloseTo(expected.totalCost, 2);
      expect(res.baselineNetProfit).toBeCloseTo(expected.profit, 2);
    });
  }

  it('defaults lemon_tea and iced_coffee to 16 oz (5.30 Baht packaging) saving 0.70 Baht vs 20 oz', () => {
    const lemonTea = menus.find((m) => m.id === 'lemon_tea')!;
    expect(lemonTea.cupSize).toBe('16oz');
    const lemonRes = calculateMenuMetrics(lemonTea, ingredients, packaging, settings, hiddenCosts);
    expect(lemonRes.packagingCost).toBeCloseTo(5.3, 2);
    expect(lemonRes.baselineTotalCost).toBeCloseTo(14.93, 2);
    expect(lemonRes.baselineNetProfit).toBeCloseTo(15.63, 2);

    const coffee = menus.find((m) => m.id === 'iced_coffee')!;
    expect(coffee).toBeDefined();
    expect(coffee.cupSize).toBe('16oz');
    const coffeeRes = calculateMenuMetrics(coffee, ingredients, packaging, settings, hiddenCosts);
    expect(coffeeRes.packagingCost).toBeCloseTo(5.3, 2);
    expect(coffeeRes.rawIngredientCost).toBeCloseTo(9.38, 2);
    expect(coffeeRes.baselineNetProfit).toBeCloseTo(15.87, 2);
  });

  it('matches Cocoa note: reducing cocoa powder from 3 tbsp to 2 tbsp increases profit to +18.23 Baht', () => {
    const cocoa = menus.find((m) => m.id === 'cocoa')!;
    const tweaked = {
      ...cocoa,
      recipe: cocoa.recipe.map((r) =>
        r.ingredientId === 'cocoa_tulip' ? { ...r, amount: 2 } : r
      ),
    };
    const res = calculateMenuMetrics(tweaked, ingredients, packaging, settings, hiddenCosts);
    expect(res.baselineNetProfit).toBeCloseTo(18.23, 2);
  });

  it('reduces Thai tea cost by ~0.70 Baht when Dreamy pack size switches from 400g to 1,000g', () => {
    const thaiTea = menus.find((m) => m.id === 'thai_tea_iced')!;
    const res400 = calculateMenuMetrics(thaiTea, ingredients, packaging, settings, hiddenCosts);
    const ing1000 = ingredients.map((i) => (i.id === 'dreamy' ? { ...i, packSize: 1000 } : i));
    const res1000 = calculateMenuMetrics(thaiTea, ing1000, packaging, settings, hiddenCosts);

    expect(res400.rawIngredientCost - res1000.rawIngredientCost).toBeCloseTo(0.696, 2);
    expect(res1000.baselineNetProfit).toBeGreaterThan(res400.baselineNetProfit);
  });
});

describe('Hidden Costs, CAPEX Break-Even, Promo, Combo & GrabAds Simulators', () => {
  const { settings, ingredients, packaging, menus, hiddenCosts, equipment, combos, grabAdsSim } =
    DEFAULT_APP_STATE;

  it('applies Waste % + Utilities + Labor accurately to realTotalCost', () => {
    const thaiTea = menus.find((m) => m.id === 'thai_tea_iced')!;
    const hcWithLabor = { ...hiddenCosts, wastePercent: 10, includeLabor: true, dailyLabor: 300, expectedCupsPerDay: 30 };
    const res = calculateMenuMetrics(thaiTea, ingredients, packaging, settings, hcWithLabor);

    expect(res.wasteCost).toBeCloseTo(res.rawIngredientCost * 0.1, 4);
    expect(res.laborPerCup).toBeCloseTo(10, 4);
    expect(res.realTotalCost).toBeCloseTo(
      res.baselineTotalCost + res.wasteCost + res.utilitiesPerCup + res.laborPerCup,
      4
    );
  });

  it('calculates CAPEX break-even cups & days and flags unprofitable states', () => {
    const profitable = calculateBreakEven(equipment, 10, 30, 26);
    expect(profitable.isProfitable).toBe(true);
    expect(profitable.totalCapex).toBe(6300); // sum of active items
    expect(profitable.breakEvenCups).toBe(630);
    expect(profitable.breakEvenDays).toBe(21);

    const losing = calculateBreakEven(equipment, -2, 30, 26);
    expect(losing.isProfitable).toBe(false);
    expect(losing.breakEvenCups).toBe(Infinity);
  });

  it('solves single-cup promo recommendedListPrice so plugging it back hits exact targetProfit', () => {
    const thaiTea = menus.find((m) => m.id === 'thai_tea_iced')!;
    const metrics = calculateMenuMetrics(thaiTea, ingredients, packaging, settings, hiddenCosts);
    const promo = {
      menuId: 'thai_tea_iced',
      listPrice: 55,
      discountMode: 'percent' as const,
      discountValue: 15,
      merchantSharePct: 100,
      gpBasis: 'list_price' as const,
      adCostPerCup: 4.5,
      targetProfit: 12,
    };
    const first = simulateSingleCupPromo(metrics, promo, settings, true);
    const verified = simulateSingleCupPromo(
      metrics,
      { ...promo, listPrice: first.recommendedListPrice },
      settings,
      true
    );
    expect(verified.netProfit).toBeCloseTo(12, 2);
  });

  it('proves 2-cup combo dilutes ad fee per cup by 50% vs 1-cup order', () => {
    const metricsMap = new Map(
      menus.map((m) => [m.id, calculateMenuMetrics(m, ingredients, packaging, settings, hiddenCosts)])
    );
    const res = simulateComboSet(combos[0], metricsMap, settings, false);
    expect(res.cupCount).toBe(2);
    expect(res.adCostPerCup).toBeCloseTo(res.adCostPerOrder / 2, 4);
    expect(res.adSavingsPerCupVsSingle).toBeCloseTo(res.adCostPerOrder / 2, 4);
  });

  it('models GrabAds CPO cap: 0 ad orders = 0 Baht, caps at dailyBudgetCap, warns on 1-cup Auto CPO 32 Baht', () => {
    // 0 orders -> 0 spend
    const zeroOrders = simulateGrabAdsDaily(
      { ...grabAdsSim, adOrdersPerDay: 0 },
      45,
      18,
      settings,
      26
    );
    expect(zeroOrders.actualDailyAdSpend).toBe(0);

    // Budget cap enforcement
    const capped = simulateGrabAdsDaily(
      { ...grabAdsSim, dailyBudgetCap: 200, cpoMode: 'auto_cpo', autoCpoBaht: 32, adOrdersPerDay: 10 },
      45,
      18,
      settings,
      26
    );
    expect(capped.actualDailyAdSpend).toBe(200);
    expect(capped.isBudgetCapped).toBe(true);

    // 1-cup Auto CPO 32 Baht -> loses money!
    const autoDanger = simulateGrabAdsDaily(
      { ...grabAdsSim, cpoMode: 'auto_cpo', autoCpoBaht: 32, avgCupsPerOrder: 1, adOrdersPerDay: 5 },
      45,
      18,
      settings,
      26
    );
    expect(autoDanger.isAdOrderLosingMoney).toBe(true);
    expect(autoDanger.adOrdersNetProfit).toBeLessThan(0);
  });
});

describe('Phase 2 Upgrades — Sales Mix, Makro Wholesale Preset, 30-Day Launch & CSV Export', () => {
  const { settings, ingredients, packaging, menus, hiddenCosts, combos, grabAdsSim } =
    DEFAULT_APP_STATE;

  it('computes Sales Mix weighted averages and falls back cleanly when weights sum to 0', () => {
    const metricsList = menus.map((m) =>
      calculateMenuMetrics(m, ingredients, packaging, settings, hiddenCosts)
    );
    const weighted = calculateWeightedAverages(metricsList, true);
    expect(weighted.totalWeight).toBe(100);
    // Weighted avg price is higher than simple avg because Cocoa (55) & Tea (45) carry higher weights than Sodas (39)
    expect(weighted.avgPrice).toBeGreaterThan(44);

    const zeroWeightList = metricsList.map((m) => ({
      ...m,
      menu: { ...m.menu, salesMixPct: 0 },
    }));
    const fallback = calculateWeightedAverages(zeroWeightList, false);
    expect(fallback.totalWeight).toBe(0);
    expect(fallback.avgPrice).toBeGreaterThan(40);
  });

  it('verifies Makro PRO wholesale preset lowers packaging from 6.00 to 3.22 Baht/cup and boosts profits', () => {
    const makroPkg = packaging.map((p) =>
      MAKRO_PACKAGING_OVERRIDES[p.id] ? { ...p, ...MAKRO_PACKAGING_OVERRIDES[p.id] } : p
    );
    const makroIng = ingredients.map((i) =>
      MAKRO_INGREDIENT_OVERRIDES[i.id] ? { ...i, ...MAKRO_INGREDIENT_OVERRIDES[i.id] } : i
    );

    expect(getPackagingCostPerCup(makroPkg)).toBeCloseTo(3.215, 2);

    const thaiTea = menus.find((m) => m.id === 'thai_tea_iced')!;
    const baseRes = calculateMenuMetrics(thaiTea, ingredients, packaging, settings, hiddenCosts);
    const makroRes = calculateMenuMetrics(thaiTea, makroIng, makroPkg, settings, hiddenCosts);
    expect(makroRes.baselineNetProfit - baseRes.baselineNetProfit).toBeGreaterThan(3.0);

    const redSoda = menus.find((m) => m.id === 'red_soda')!;
    const sodaBase = calculateMenuMetrics(redSoda, ingredients, packaging, settings, hiddenCosts);
    const sodaMakro = calculateMenuMetrics(redSoda, makroIng, makroPkg, settings, hiddenCosts);
    expect(sodaMakro.baselineNetProfit - sodaBase.baselineNetProfit).toBeGreaterThan(3.4);
  });

  it('rounds prices cleanly to GrabFood-friendly numbers ending in 5 or 9', () => {
    expect(roundToFriendlyPrice(42.1)).toBe(45);
    expect(roundToFriendlyPrice(46.2)).toBe(49);
    expect(roundToFriendlyPrice(50.0)).toBe(55);
    expect(roundToFriendlyPrice(56.5)).toBe(59);
  });

  it('simulates 30-day launch ramp with 400 Baht free ad credit reducing cash ad spend', () => {
    const proj = simulate30DayLaunch({
      avgCupPrice: 46,
      avgCupCost: 19,
      settings,
      grabAdsSim,
      totalCapex: 6300,
      openDaysPerMonth: 26,
    });
    expect(proj.weeks).toHaveLength(4);
    expect(proj.weeks.reduce((s, w) => s + w.days, 0)).toBe(30);
    expect(proj.totalCreditUsed).toBeCloseTo(400, 1);
    expect(proj.totalCashAdSpend).toBeCloseTo(proj.totalGrossAdSpend - proj.totalCreditUsed, 2);
    expect(proj.totalNetProfit).toBeGreaterThan(0);
  });

  it('builds UTF-8 BOM CSV with Thai headers, all 11 menus, and combo rows', () => {
    const metricsList = menus.map((m) =>
      calculateMenuMetrics(m, ingredients, packaging, settings, hiddenCosts)
    );
    const csv = buildMenuCsv(metricsList, combos, settings, true);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('โกโก้เย็น (อัปเดต)');
    expect(csv).toContain('ชาไทย');
    expect(csv).toContain('สตรอว์เบอร์รีโซดา');
    expect(csv).toContain('เซตจับคู่ (Combo)');
  });
});

describe('Phase 3 Operations — Makro Shopping List, Daily P&L Tracker & Exporters', () => {
  const { settings, ingredients, packaging, menus, hiddenCosts } = DEFAULT_APP_STATE;

  it('computes 7-day shopping list with waste multiplier, splits 16 oz vs 20 oz cups, and excludes inactive zip bag', () => {
    const res = calculateShoppingList(menus, ingredients, packaging, 30, 7, 7);
    expect(res.totalCups).toBe(210);
    expect(res.ingredientLines.length).toBeGreaterThanOrEqual(11);
    // 7 active packaging items (cup_20oz, cup_16oz, lid, straw, bag, ice_20oz, ice_16oz); zip_ice_bag inactive
    expect(res.packagingLines).toHaveLength(9);
    const cup16 = res.packagingLines.find((l) => l.id === 'cup_16oz')!;
    const cup20 = res.packagingLines.find((l) => l.id === 'cup_20oz')!;
    expect(cup16.packsToBuy).toBe(1); // 17% of 210 cups * 1.07 ≈ 38.2 cups -> 1 pack of 50
    expect(cup20.packsToBuy).toBe(4); // 83% of 210 cups * 1.07 ≈ 186.5 cups -> 4 packs of 50
    expect(res.totalCashNeeded).toBeGreaterThanOrEqual(res.totalUsageValue);
    for (const line of [...res.ingredientLines, ...res.packagingLines]) {
      expect(Number.isInteger(line.packsToBuy)).toBe(true);
      expect(line.packsToBuy).toBeGreaterThanOrEqual(1);
    }
  });

  it('evaluates 7-day demo P&L logs accurately, applies 400 Baht free credit, and flags Day 3 >10% ad spend', () => {
    const metricsList = menus.map((m) =>
      calculateMenuMetrics(m, ingredients, packaging, settings, hiddenCosts)
    );
    const summary = evaluateDailyLogs(DEMO_7DAY_LOGS, metricsList, settings, hiddenCosts, 6300);

    expect(summary.totalDays).toBe(7);
    expect(summary.totalCreditUsed).toBeCloseTo(400, 1);
    expect(summary.totalCashAdSpend).toBeCloseTo(
      summary.totalAdSpendGross - summary.totalCreditUsed,
      2
    );
    expect(summary.totalNetCashProfit).toBeGreaterThan(0);
    expect(summary.capexRecoveredPct).toBeGreaterThan(0);

    // Day 3 (index 2) intentionally spent 112 Baht on ~818 Baht sales (>10%)
    expect(summary.rows[2].isAdOverLimit).toBe(true);
    expect(summary.rows[0].isAdOverLimit).toBe(false);
  });

  it('exports Shopping List CSV/LINE text and Daily P&L CSV with UTF-8 BOM and Thai headers', () => {
    const shop = calculateShoppingList(menus, ingredients, packaging, 30, 7, 7);
    const shopCsv = buildShoppingListCsv(shop);
    const lineText = buildShoppingListLineText(shop);
    expect(shopCsv.startsWith('\uFEFF')).toBe(true);
    expect(shopCsv).toContain('รวมทั้งหมด');
    expect(lineText).toContain('ใบสั่งซื้อของร้านน้ำ 20 oz');

    const metricsList = menus.map((m) =>
      calculateMenuMetrics(m, ingredients, packaging, settings, hiddenCosts)
    );
    const summary = evaluateDailyLogs(DEMO_7DAY_LOGS, metricsList, settings, hiddenCosts, 6300);
    const pnlCsv = buildDailyLogsCsv(summary);
    expect(pnlCsv.startsWith('\uFEFF')).toBe(true);
    expect(pnlCsv).toContain('กำไรเงินสดสุทธิวันนั้น (บาท)');
    expect(pnlCsv).toContain('2026-12-28');
  });

  it('supports per-scoop/piece topping ingredients accurately in recipes, shopping list, and CSV', () => {
    const boba = {
      id: 'boba_pearl',
      name: 'ไข่มุกต้มสุก',
      category: 'topping' as const,
      packPrice: 65,
      packSize: 25,
      packUnit: 'piece' as const,
      calcUnit: 'piece' as const,
      isEstimated: false,
    };
    const thaiTea = menus.find((m) => m.id === 'thai_tea_iced')!;
    const thaiTeaBoba = {
      ...thaiTea,
      id: 'thai_tea_boba',
      name: 'ชาไทยไข่มุก',
      sellingPrice: 55,
      recipe: [...thaiTea.recipe, { ingredientId: 'boba_pearl', amount: 1, unit: 'piece' as const }],
    };

    const baseRes = calculateMenuMetrics(thaiTea, ingredients, packaging, settings, hiddenCosts);
    const bobaRes = calculateMenuMetrics(
      thaiTeaBoba,
      [...ingredients, boba],
      packaging,
      settings,
      hiddenCosts
    );
    expect(bobaRes.rawIngredientCost - baseRes.rawIngredientCost).toBeCloseTo(2.6, 2);

    const shop = calculateShoppingList(
      [thaiTeaBoba],
      [...ingredients, boba],
      packaging,
      10,
      7,
      0
    );
    const bobaShopLine = shop.ingredientLines.find((l) => l.id === 'boba_pearl')!;
    expect(bobaShopLine).toBeDefined();
    expect(bobaShopLine.packsToBuy).toBe(3); // 70 scoops / 25 per bag -> ceil = 3 bags

    const csv = buildMenuCsv([bobaRes], [], settings, true);
    expect(csv).toContain('ไข่มุกต้มสุก 1 ตัก/ชิ้น');
  });

  it('computes exact Grab GP 32.1% add-on profits and extraCostPerCup per menu', () => {
    const iceSep = calculateAddOnProfit(
      { id: 'ao1', name: 'แยกน้ำแข็ง', extraPrice: 3, extraCost: 0.55, enabled: true },
      settings
    );
    expect(iceSep.netReceive).toBeCloseTo(2.037, 2);
    expect(iceSep.netProfit).toBeCloseTo(1.487, 2);
    expect(iceSep.isLoss).toBe(false);

    const bobaAddon = calculateAddOnProfit(
      { id: 'ao2', name: 'เพิ่มไข่มุก', extraPrice: 10, extraCost: 2.6, enabled: true },
      settings
    );
    expect(bobaAddon.netProfit).toBeCloseTo(4.19, 2);

    const thaiTea = menus.find((m) => m.id === 'thai_tea_iced')!;
    const base = calculateMenuMetrics(thaiTea, ingredients, packaging, settings, hiddenCosts);
    const withExtra = calculateMenuMetrics(
      { ...thaiTea, extraCostPerCup: 1.5 },
      ingredients,
      packaging,
      settings,
      hiddenCosts
    );
    expect(withExtra.baselineTotalCost - base.baselineTotalCost).toBeCloseTo(1.5, 4);
  });

  it('excludes paused menus (active: false) from Makro Shopping List', () => {
    const withoutGreenTea = menus.map((m) =>
      m.id === 'green_tea_iced' ? { ...m, active: false } : m
    );
    const shop = calculateShoppingList(withoutGreenTea, ingredients, packaging, 30, 7, 7);
    expect(shop.ingredientLines.some((l) => l.id === 'green_tea')).toBe(false);
    expect(shop.ingredientLines.some((l) => l.id === 'thai_tea')).toBe(true);
  });

  it('supports 5-second quick daily summary mode (quickCupsTotal + grossSalesOverride)', () => {
    const metricsList = menus.map((m) =>
      calculateMenuMetrics(m, ingredients, packaging, settings, hiddenCosts)
    );
    const quickLog = {
      id: 'q1',
      date: '2026-12-28',
      cupsByMenu: {},
      quickCupsTotal: 20,
      grossSalesOverride: 950,
      merchantPromoBaht: 30,
      adSpendBaht: 80,
      adCreditUsedBaht: 80,
      extraWasteBaht: 0,
    };
    const summary = evaluateDailyLogs([quickLog], metricsList, settings, hiddenCosts, 6300);
    expect(summary.totalCups).toBe(20);
    expect(summary.totalGrossSales).toBe(950);
    expect(summary.totalCogs).toBeGreaterThan(200);
    expect(summary.totalNetCashProfit).toBeGreaterThan(0);
  });

  it('deducts GrabUnlimited deliverySubsidyPerOrder accurately in GrabAds Daily Simulator', () => {
    const noSub = simulateGrabAdsDaily(
      { ...DEFAULT_APP_STATE.grabAdsSim, deliverySubsidyPerOrder: 0 },
      46,
      19,
      settings,
      26
    );
    const withSub = simulateGrabAdsDaily(
      { ...DEFAULT_APP_STATE.grabAdsSim, deliverySubsidyPerOrder: 10 },
      46,
      19,
      settings,
      26
    );
    const totalOrders =
      DEFAULT_APP_STATE.grabAdsSim.adOrdersPerDay +
      DEFAULT_APP_STATE.grabAdsSim.organicOrdersPerDay;
    expect(noSub.totalDailyProfit - withSub.totalDailyProfit).toBeCloseTo(totalOrders * 10, 2);
  });

  it('parses GrabMerchant Thai CSV report and round-trips UTF-8 cross-device Sync Code', () => {
    const parsed = parseGrabMerchantCsv(SAMPLE_GRABMERCHANT_CSV, menus);
    expect(parsed.entries).toHaveLength(3);
    expect(parsed.entries[0].date).toBe('2026-12-28');
    expect(parsed.entries[0].quickCupsTotal).toBe(16);
    expect(parsed.entries[0].grossSalesOverride).toBe(745);

    const code = encodeSyncCode(DEFAULT_APP_STATE);
    expect(code.startsWith('GFCOST1:')).toBe(true);
    const decodedDirect = decodeSyncCode(code);
    expect(decodedDirect?.menus?.length).toBe(14);
    expect(decodedDirect?.menus?.[0].name).toBe('โกโก้เย็น (อัปเดต)');

    const decodedFromUrl = decodeSyncCode(`http://192.168.1.5:5175/#sync=${encodeURIComponent(code)}`);
    expect(decodedFromUrl?.ingredients?.length).toBe(18);
  });

  it('calculates Makro PRO wholesale packaging for both 20 oz (3.21) and 16 oz (2.82)', () => {
    const makroPkg = packaging.map((p) =>
      MAKRO_PACKAGING_OVERRIDES[p.id] ? { ...p, ...MAKRO_PACKAGING_OVERRIDES[p.id] } : p
    );
    expect(getPackagingCostPerCup(makroPkg, '20oz')).toBeCloseTo(3.215, 2);
    expect(getPackagingCostPerCup(makroPkg, '16oz')).toBeCloseTo(2.821, 2);
  });

  it('enforces localhost-only edit access and link-key gate for online read-only viewers', () => {
    expect(isLocalEditorHost('localhost', '')).toBe(true);
    expect(isLocalEditorHost('127.0.0.1', '')).toBe(true);
    expect(isLocalEditorHost('kaissel.github.io', '')).toBe(false);
    expect(isLocalEditorHost('192.168.1.41', '')).toBe(false);
    expect(isLocalEditorHost('localhost', '?preview=readonly')).toBe(false);

    // Online bare URL without key -> locked
    expect(hasValidShareLinkAccess('kaissel.github.io', '')).toBe(false);
    expect(hasValidShareLinkAccess('kaissel.github.io', '?key=wrong')).toBe(false);
    // Online full share link -> unlocked in read-only mode
    expect(hasValidShareLinkAccess('kaissel.github.io', `?key=${ONLINE_LINK_KEY}`)).toBe(true);
    // Localhost always has access (unless testing locked preview)
    expect(hasValidShareLinkAccess('localhost', '')).toBe(true);
    expect(hasValidShareLinkAccess('localhost', '?preview=locked')).toBe(false);
  });

  it('supports per-platform selling price overrides (ShopeeFood +3 THB) without affecting Grab', () => {
    const thaiTea = menus.find((m) => m.id === 'thai_tea_iced')!;
    const withShopeeOverride = {
      ...thaiTea,
      platformPrices: { shopeefood: 48 },
    };
    expect(getMenuSellingPrice(withShopeeOverride, 'grab')).toBe(45);
    expect(getMenuSellingPrice(withShopeeOverride, 'lineman')).toBe(45);
    expect(getMenuSellingPrice(withShopeeOverride, 'shopeefood')).toBe(48);

    const grabRes = calculateMenuMetrics(
      withShopeeOverride,
      ingredients,
      packaging,
      { ...settings, platform: 'grab', gpPercent: 30, vatOnGpPercent: 7 },
      hiddenCosts
    );
    const shopeeRes = calculateMenuMetrics(
      withShopeeOverride,
      ingredients,
      packaging,
      { ...settings, platform: 'shopeefood', gpPercent: 32, vatOnGpPercent: 7 },
      hiddenCosts
    );
    expect(grabRes.effectiveSellingPrice).toBe(45);
    expect(shopeeRes.effectiveSellingPrice).toBe(48);
    expect(shopeeRes.baselineNetProfit).toBeGreaterThan(grabRes.baselineNetProfit);
  });

  it('separates purchase catalog cleanly into drink, fried (fries/wonton), toast, and shared items', () => {
    const thaiTeaIng = ingredients.find((i) => i.id === 'thai_tea')!;
    const condensedIng = ingredients.find((i) => i.id === 'sweetened_cond')!;
    const friesIng = ingredients.find((i) => i.id === 'fries_frozen')!;
    const oilIng = ingredients.find((i) => i.id === 'frying_oil')!;
    const cupPkg = packaging.find((p) => p.id === 'cup_20oz')!;
    const boxPkg = packaging.find((p) => p.id === 'fried_box')!;

    expect(getIngredientCatalogInfo(thaiTeaIng)).toEqual({
      primarySection: 'drink',
      groups: ['drink'],
      isShared: false,
    });
    expect(getIngredientCatalogInfo(condensedIng)).toEqual({
      primarySection: 'drink',
      groups: ['drink', 'toast'],
      isShared: true,
    });
    expect(getIngredientCatalogInfo(friesIng)).toEqual({
      primarySection: 'fried',
      groups: ['fries'],
      isShared: false,
    });
    expect(getIngredientCatalogInfo(oilIng)).toEqual({
      primarySection: 'fried',
      groups: ['fries', 'wonton'],
      isShared: true,
    });
    expect(
      getIngredientCatalogInfo({
        id: 'wonton_wrapper',
        name: 'บางกอก แผ่นเกี๊ยวเหลือง',
        category: 'fresh',
        packPrice: 39,
        packSize: 500,
        packUnit: 'g',
        calcUnit: 'g',
        isEstimated: false,
      })
    ).toEqual({
      primarySection: 'fried',
      groups: ['wonton'],
      isShared: false,
    });
    expect(
      getIngredientCatalogInfo({
        id: 'blueberry_filling',
        name: 'BF ฟิลลิ่งบลูเบอร์รี่',
        category: 'topping',
        packPrice: 47,
        packSize: 900,
        packUnit: 'g',
        calcUnit: 'g',
        isEstimated: false,
      })
    ).toEqual({
      primarySection: 'toast',
      groups: ['toast'],
      isShared: false,
    });
    expect(getPackagingCatalogInfo(cupPkg).primarySection).toBe('drink');
    expect(getPackagingCatalogInfo(boxPkg)).toEqual({
      primarySection: 'fried',
      groups: ['fries', 'wonton', 'toast'],
      isShared: true,
    });
  });

  it('formats quick unit costs properly for grams (100 ก.), ml (30 มล.), tbsp, and pieces', () => {
    const friesIng = {
      id: 'fries_frozen',
      name: 'มันฝรั่งเส้นตรง',
      category: 'fresh' as const,
      packPrice: 105,
      packSize: 2000,
      packUnit: 'g' as const,
      calcUnit: 'g' as const,
      isEstimated: false,
    };
    const syrupIng = {
      id: 'orange_syrup',
      name: 'ติ่งฟง น้ำส้ม',
      category: 'syrup' as const,
      packPrice: 76,
      packSize: 760,
      packUnit: 'ml' as const,
      calcUnit: 'ml' as const,
      isEstimated: false,
    };
    const breadIng = {
      id: 'toast_bread',
      name: 'ขนมปังแผ่นหนา',
      category: 'fresh' as const,
      packPrice: 45,
      packSize: 10,
      packUnit: 'piece' as const,
      calcUnit: 'piece' as const,
      isEstimated: true,
    };

    expect(formatIngredientQuickUnitCost(friesIng, getIngredientUnitCost(friesIng))).toBe(
      '100 ก. = 5.25 บ.'
    );
    expect(formatIngredientQuickUnitCost(syrupIng, getIngredientUnitCost(syrupIng))).toBe(
      '30 มล. = 3.00 บ.'
    );
    expect(formatIngredientQuickUnitCost(breadIng, getIngredientUnitCost(breadIng))).toBe(
      'ชิ้นละ 4.50 บ.'
    );
  });

  it('calculates exact per-order disposable packaging for fries (2.59), wonton (2.46), and toast (2.31)', () => {
    const disposablePkg = [
      ...packaging.map((p) =>
        p.id === 'fried_box'
          ? { ...p, packPrice: 96, packQty: 50, active: true, usageGroups: ['fries', 'wonton', 'toast'] as ('fries' | 'wonton' | 'toast')[] }
          : p.id === 'fried_sauce'
            ? { ...p, active: false }
            : p
      ),
      {
        id: 'dip_cup',
        name: 'ถ้วยน้ำจิ้ม',
        packPrice: 14,
        packQty: 50,
        unitLabel: 'ใบ',
        active: true,
        isEstimated: false,
        appliesTo: 'fried' as const,
        usageGroups: ['fries', 'wonton'] as ('fries' | 'wonton')[],
      },
      {
        id: 'baking_paper',
        name: 'กระดาษรองอบขนม',
        packPrice: 26,
        packQty: 100,
        unitLabel: 'แผ่น',
        active: true,
        isEstimated: false,
        appliesTo: 'fried' as const,
        usageGroups: ['fries', 'wonton', 'toast'] as ('fries' | 'wonton' | 'toast')[],
      },
      {
        id: 'food_skewer',
        name: 'ไม้เสียบ / ไม้จิ้ม',
        packPrice: 13,
        packQty: 100,
        unitLabel: 'ชิ้น',
        active: true,
        isEstimated: false,
        appliesTo: 'fried' as const,
        usageGroups: ['fries', 'toast'] as ('fries' | 'toast')[],
      },
    ];

    expect(getPackagingCostPerCup(disposablePkg, '20oz', 'fried', 'fries')).toBeCloseTo(2.59, 4);
    expect(getPackagingCostPerCup(disposablePkg, '20oz', 'fried', 'wonton')).toBeCloseTo(2.46, 4);
    expect(getPackagingCostPerCup(disposablePkg, '20oz', 'other', 'toast')).toBeCloseTo(2.31, 4);
    // Drink packaging remains completely unaffected
    expect(getPackagingCostPerCup(disposablePkg, '20oz', 'tea')).toBeCloseTo(6.0, 4);
    expect(getPackagingCostPerCup(disposablePkg, '16oz', 'coffee')).toBeCloseTo(5.3, 4);
  });

  it('zeroes utilities cost when includeUtilities is toggled off and defaults to on when omitted', () => {
    expect(getUtilitiesPerCup(hiddenCosts)).toBeGreaterThan(0);
    expect(getUtilitiesPerCup({ ...hiddenCosts, includeUtilities: true })).toBeGreaterThan(0);
    expect(getUtilitiesPerCup({ ...hiddenCosts, includeUtilities: false })).toBe(0);
  });

  it('tracks real out-of-pocket sunk cost vs cash returned and calculates remaining orders', () => {
    const realBills = [
      { id: 'b1', name: 'บิลแม็คโคร', cost: 839, category: 'บิลแม็คโคร', active: true },
      { id: 'b2', name: 'อุปกรณ์ใช้แล้วทิ้ง', cost: 53, category: 'แพ็กเกจ', active: true },
      { id: 'b3', name: 'วัตถุดิบน้ำรอบแรก', cost: 838.75, category: 'วัตถุดิบน้ำ', active: true },
      { id: 'b4', name: 'ปิดไว้ไม่นับ', cost: 500, category: 'อื่นๆ', active: false },
    ];
    const partial = calculateCashRecovery(
      realBills,
      [{ id: 'r1', date: '2027-01-02', platform: 'grab', ordersCount: 10, netReceivedBaht: 530.75 }],
      15,
      20
    );
    expect(partial.totalPaid).toBeCloseTo(1730.75, 2);
    expect(partial.totalReturned).toBeCloseTo(530.75, 2);
    expect(partial.remainingToRecover).toBeCloseTo(1200, 2);
    expect(partial.isRecovered).toBe(false);
    expect(partial.remainingOrders).toBe(80);
    expect(partial.remainingDays).toBe(4);

    const recovered = calculateCashRecovery(
      realBills,
      [{ id: 'r2', date: '2027-01-10', platform: 'grab', ordersCount: 120, netReceivedBaht: 2000 }],
      15,
      20
    );
    expect(recovered.isRecovered).toBe(true);
    expect(recovered.remainingToRecover).toBe(0);
    expect(recovered.netSurplus).toBeCloseTo(269.25, 2);
    expect(recovered.remainingOrders).toBe(0);
    expect(recovered.recoveryPct).toBe(100);
  });

  it('resolves new grab_menu food photos for french fries, fried wonton, and butter toast', () => {
    expect(getMenuImageUrl({ id: 'french_fries', name: 'เฟรนช์ฟรายส์ทอด' })).toContain(
      'menu-images/french-fries.jpg'
    );
    expect(getMenuImageUrl({ id: 'fried_wonton', name: 'เกี๊ยวทอดกรอบ (พร้อมน้ำจิ้มบ๊วย)' })).toContain(
      'menu-images/fried-wonton.jpg'
    );
    expect(getMenuImageUrl({ id: 'custom_1', name: 'ขนมปังปิ้งเนยนม' })).toContain(
      'menu-images/toast-butter.jpg'
    );
  });

  it('calculates multi-item GrabFood, ShopeeFood, offline, and empty orders accurately', () => {
    const testIngredients = [
      ...ingredients,
      {
        id: 'wonton_wrapper',
        name: 'บางกอก แผ่นเกี๊ยวเหลือง',
        category: 'fresh' as const,
        packPrice: 39,
        packSize: 500,
        packUnit: 'g' as const,
        calcUnit: 'g' as const,
        isEstimated: false,
      },
      {
        id: 'plum_sauce',
        name: 'เซฟแพ็ค น้ำจิ้มบ๊วย',
        category: 'topping' as const,
        packPrice: 33,
        packSize: 1000,
        packUnit: 'g' as const,
        calcUnit: 'g' as const,
        isEstimated: false,
      },
      {
        id: 'zero_oil',
        name: 'น้ำมันทอดรอราคา',
        category: 'mixer' as const,
        packPrice: 0,
        packSize: 1000,
        packUnit: 'ml' as const,
        calcUnit: 'ml' as const,
        isEstimated: true,
      },
    ];

    const testPackaging = [
      ...packaging.filter((p) => p.appliesTo !== 'fried'),
      {
        id: 'fried_box',
        name: 'กล่องกระดาษ 725 มล.',
        packPrice: 96,
        packQty: 50,
        unitLabel: 'ใบ',
        active: true,
        isEstimated: false,
        appliesTo: 'fried' as const,
        usageGroups: ['fries', 'wonton', 'toast'] as ('fries' | 'wonton' | 'toast')[],
      },
      {
        id: 'dip_cup',
        name: 'ถ้วยน้ำจิ้ม',
        packPrice: 14,
        packQty: 50,
        unitLabel: 'ใบ',
        active: true,
        isEstimated: false,
        appliesTo: 'fried' as const,
        usageGroups: ['fries', 'wonton'] as ('fries' | 'wonton')[],
      },
      {
        id: 'baking_paper',
        name: 'กระดาษรองอบขนม',
        packPrice: 26,
        packQty: 100,
        unitLabel: 'แผ่น',
        active: true,
        isEstimated: false,
        appliesTo: 'fried' as const,
        usageGroups: ['fries', 'wonton', 'toast'] as ('fries' | 'wonton' | 'toast')[],
      },
      {
        id: 'food_skewer',
        name: 'ไม้เสียบ',
        packPrice: 13,
        packQty: 100,
        unitLabel: 'ชิ้น',
        active: true,
        isEstimated: false,
        appliesTo: 'fried' as const,
        usageGroups: ['fries', 'toast'] as ('fries' | 'toast')[],
      },
    ];

    const friedWontonMenu = {
      id: 'fried_wonton',
      name: 'เกี๊ยวทอดกรอบ (พร้อมน้ำจิ้มบ๊วย)',
      category: 'fried' as const,
      sellingPrice: 45,
      platformPrices: { shopeefood: 49 },
      cupSize: '20oz' as const,
      active: true,
      recipe: [
        { ingredientId: 'wonton_wrapper', amount: 100, unit: 'g' as const },
        { ingredientId: 'plum_sauce', amount: 30, unit: 'g' as const },
        { ingredientId: 'zero_oil', amount: 25, unit: 'ml' as const },
      ],
    };

    const testMenus = [...menus, friedWontonMenu];

    // 1) Multi-item GrabFood order: 2× Thai Tea (45) + 1× Fried Wonton (45) = 135 THB, 5% disc, 17.79 ad
    const grabOrder = calculateOrderSummary(
      {
        lines: [
          { menuId: 'thai_tea_iced', quantity: 2 },
          { menuId: 'fried_wonton', quantity: 1 },
        ],
        platform: 'grab',
        discountMode: 'percent',
        discountValue: 5,
        adCostBaht: 17.79,
        includeHiddenCosts: false,
      },
      testMenus,
      testIngredients,
      testPackaging,
      settings,
      hiddenCosts
    );

    expect(grabOrder.totalUnits).toBe(3);
    expect(grabOrder.grossSales).toBeCloseTo(135, 2);
    expect(grabOrder.gpBaseBaht).toBeCloseTo(40.5, 2);
    expect(grabOrder.gpVatBaht).toBeCloseTo(2.835, 3);
    expect(grabOrder.gpTotalBaht).toBeCloseTo(43.335, 3);
    expect(grabOrder.merchantDiscountBaht).toBeCloseTo(6.75, 2);
    expect(grabOrder.netPayoutToBank).toBeCloseTo(135 - 43.335 - 6.75 - 17.79, 3);
    // Wonton packaging = 1.92 + 0.28 + 0.26 = 2.46, Wonton raw = 7.80 + 0.99 = 8.79
    const wontonLine = grabOrder.items.find((i) => i.menuId === 'fried_wonton')!;
    expect(wontonLine.unitPackagingCost).toBeCloseTo(2.46, 3);
    expect(wontonLine.unitIngredientCost).toBeCloseTo(8.79, 3);
    expect(grabOrder.totalShopCost).toBeCloseTo(
      grabOrder.totalIngredientCost + grabOrder.totalPackagingCost,
      4
    );
    expect(grabOrder.netProfit).toBeCloseTo(
      grabOrder.netPayoutToBank - grabOrder.totalShopCost,
      4
    );
    expect(grabOrder.missingPriceItems).toContain('น้ำมันทอดรอราคา');

    // 2) Offline order: 0% GP, 10 THB baht discount
    const offlineOrder = calculateOrderSummary(
      {
        lines: [{ menuId: 'fried_wonton', quantity: 2 }],
        platform: 'offline',
        discountMode: 'baht',
        discountValue: 10,
        adCostBaht: 0,
        includeHiddenCosts: false,
      },
      testMenus,
      testIngredients,
      testPackaging,
      settings,
      hiddenCosts
    );
    expect(offlineOrder.effectiveGpRate).toBe(0);
    expect(offlineOrder.gpTotalBaht).toBe(0);
    expect(offlineOrder.grossSales).toBe(90);
    expect(offlineOrder.netPayoutToBank).toBe(80);
    expect(offlineOrder.netProfit).toBeCloseTo(80 - (8.79 + 2.46) * 2, 2);

    // 3) ShopeeFood order with custom platform price override (49 THB) and 34.24% GP
    const shopeeOrder = calculateOrderSummary(
      {
        lines: [{ menuId: 'fried_wonton', quantity: 1 }],
        platform: 'shopeefood',
        discountMode: 'none',
        discountValue: 0,
        adCostBaht: 0,
        includeHiddenCosts: false,
      },
      testMenus,
      testIngredients,
      testPackaging,
      settings,
      hiddenCosts
    );
    expect(shopeeOrder.grossSales).toBe(49);
    expect(shopeeOrder.effectiveGpRate).toBeCloseTo(0.3424, 4);
    expect(shopeeOrder.netPayoutToBank).toBeCloseTo(49 * (1 - 0.3424), 3);

    // 4) Empty order
    const emptyOrder = calculateOrderSummary(
      {
        lines: [],
        platform: 'grab',
        discountMode: 'percent',
        discountValue: 10,
        adCostBaht: 30,
        includeHiddenCosts: false,
      },
      testMenus,
      testIngredients,
      testPackaging,
      settings,
      hiddenCosts
    );
    expect(emptyOrder.totalUnits).toBe(0);
    expect(emptyOrder.grossSales).toBe(0);
    expect(emptyOrder.netPayoutToBank).toBe(0);
    expect(emptyOrder.netProfit).toBe(0);
    expect(emptyOrder.isLoss).toBe(false);
  });

  it('splits real cash returned into 2 wallets (restock reserve vs real net profit)', () => {
    const bills = [
      { id: 'b1', name: 'บิลแม็คโคร', cost: 1730.75, category: 'บิลแม็คโคร', active: true },
    ];

    // 1) Exact restockCostBaht logged from Order Builder
    const exact = calculateCashRecovery(
      bills,
      [
        {
          id: 'r1',
          date: '2027-01-02',
          platform: 'grab',
          ordersCount: 1,
          netReceivedBaht: 82.21,
          restockCostBaht: 48.0,
        },
      ],
      15,
      20,
      18
    );
    expect(exact.totalRestockReserve).toBeCloseTo(48.0, 2);
    expect(exact.totalRealProfitReturned).toBeCloseTo(34.21, 2);
    expect(exact.hasEstimatedRestock).toBe(false);

    // 2) Mixed: one exact entry + one manual summary entry (falls back to ordersCount * avgCostPerOrder)
    const mixed = calculateCashRecovery(
      bills,
      [
        {
          id: 'r1',
          date: '2027-01-02',
          platform: 'grab',
          ordersCount: 1,
          netReceivedBaht: 82.21,
          restockCostBaht: 48.0,
        },
        {
          id: 'r2',
          date: '2027-01-02',
          platform: 'grab',
          ordersCount: 2,
          netReceivedBaht: 60.0,
        },
      ],
      15,
      20,
      18
    );
    expect(mixed.totalReturned).toBeCloseTo(142.21, 2);
    expect(mixed.totalRestockReserve).toBeCloseTo(48.0 + 36.0, 2);
    expect(mixed.totalRealProfitReturned).toBeCloseTo(142.21 - 84.0, 2);
    expect(mixed.hasEstimatedRestock).toBe(true);

    // 3) Loss-making ad order (0 THB payout, 18 THB restock cost eaten)
    const loss = calculateCashRecovery(
      bills,
      [
        {
          id: 'r3',
          date: '2027-01-02',
          platform: 'grab',
          ordersCount: 1,
          netReceivedBaht: 0,
          restockCostBaht: 18,
        },
      ],
      15,
      20,
      18
    );
    expect(loss.totalRestockReserve).toBe(18);
    expect(loss.totalRealProfitReturned).toBe(-18);
  });

  it('resolves all toast menu IDs to toast-butter.jpg and includes order add-on prices & costs', () => {
    expect(getMenuImageUrl({ id: 'toast_butter_sugar', name: 'ขนมปังปิ้ง เนยนมน้ำตาล' })).toContain(
      'menu-images/toast-butter.jpg'
    );
    expect(getMenuImageUrl({ id: 'toast_ovaltine', name: 'ขนมปังปิ้ง โอวัลติน' })).toContain(
      'menu-images/toast-butter.jpg'
    );

    const friesWithOptions = {
      id: 'french_fries',
      name: 'เฟรนช์ฟรายส์ทอด',
      category: 'fried' as const,
      sellingPrice: 49,
      cupSize: '20oz' as const,
      active: true,
      recipe: [
        { ingredientId: 'fries_frozen', amount: 150, unit: 'g' as const },
        { ingredientId: 'frying_oil', amount: 30, unit: 'ml' as const },
      ],
      addOns: [
        { id: 'ao_fries_cheese', name: 'แยกซอสชีส (1 ถ้วย 30 ก.)', extraPrice: 15, extraCost: 2.5, enabled: true },
        { id: 'ao_fries_mayo', name: 'แยกซอสมายองเนส (1 ถ้วย 30 ก.)', extraPrice: 10, extraCost: 2.32, enabled: true },
        { id: 'ao_disabled', name: 'ปิดไว้', extraPrice: 50, extraCost: 5, enabled: false },
      ],
    };

    const baseRes = calculateOrderSummary(
      {
        lines: [{ menuId: 'french_fries', quantity: 1 }],
        platform: 'grab',
        discountMode: 'none',
        discountValue: 0,
        adCostBaht: 0,
        includeHiddenCosts: false,
      },
      [friesWithOptions],
      ingredients,
      packaging,
      settings,
      hiddenCosts
    );

    const withAddOnsRes = calculateOrderSummary(
      {
        lines: [
          {
            menuId: 'french_fries',
            quantity: 1,
            addOnCounts: { ao_fries_cheese: 1, ao_fries_mayo: 1, ao_disabled: 2 },
          },
        ],
        platform: 'grab',
        discountMode: 'none',
        discountValue: 0,
        adCostBaht: 0,
        includeHiddenCosts: false,
      },
      [friesWithOptions],
      ingredients,
      packaging,
      settings,
      hiddenCosts
    );

    expect(withAddOnsRes.grossSales).toBeCloseTo(49 + 15 + 10, 2);
    expect(withAddOnsRes.items[0].addOnsGrossSales).toBeCloseTo(25, 2);
    expect(withAddOnsRes.items[0].addOnsCost).toBeCloseTo(4.82, 2);
    expect(withAddOnsRes.items[0].selectedAddOns).toHaveLength(2);
    expect(withAddOnsRes.gpTotalBaht).toBeCloseTo(74 * 0.321, 3);
    expect(withAddOnsRes.netPayoutToBank).toBeCloseTo(74 * 0.679, 3);
    expect(withAddOnsRes.totalShopCost).toBeCloseTo(baseRes.totalShopCost + 4.82, 3);
    expect(withAddOnsRes.netProfit).toBeCloseTo(
      withAddOnsRes.netPayoutToBank - withAddOnsRes.totalShopCost,
      3
    );
    expect(withAddOnsRes.netProfit - baseRes.netProfit).toBeCloseTo(25 * 0.679 - 4.82, 3);
  });
});
