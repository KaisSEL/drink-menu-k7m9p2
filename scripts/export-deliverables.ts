import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DEFAULT_APP_STATE } from '../src/data/defaultData.ts';
import {
  MAKRO_INGREDIENT_OVERRIDES,
  MAKRO_PACKAGING_OVERRIDES,
} from '../src/data/presets.ts';
import {
  calculateMenuMetrics,
  calculateShoppingList,
} from '../src/lib/calculations.ts';
import {
  buildMenuCsv,
  buildShoppingListCsv,
} from '../src/lib/exporters.ts';

const docsDir = resolve('docs');

// 1. Handoff Baseline Menu CSV
const handoffMetrics = DEFAULT_APP_STATE.menus.map((menu) =>
  calculateMenuMetrics(
    menu,
    DEFAULT_APP_STATE.ingredients,
    DEFAULT_APP_STATE.packaging,
    DEFAULT_APP_STATE.settings,
    DEFAULT_APP_STATE.hiddenCosts
  )
);
writeFileSync(
  resolve(docsDir, '04_GRABFOOD_MENU_AND_RECIPE_SHEET.csv'),
  buildMenuCsv(
    handoffMetrics,
    DEFAULT_APP_STATE.combos,
    DEFAULT_APP_STATE.settings,
    DEFAULT_APP_STATE.hiddenCosts.includeHiddenCosts
  ),
  'utf8'
);

// 2. Makro PRO Wholesale Menu CSV
const makroIngredients = DEFAULT_APP_STATE.ingredients.map((i) =>
  MAKRO_INGREDIENT_OVERRIDES[i.id] ? { ...i, ...MAKRO_INGREDIENT_OVERRIDES[i.id] } : i
);
const makroPackaging = DEFAULT_APP_STATE.packaging.map((p) =>
  MAKRO_PACKAGING_OVERRIDES[p.id] ? { ...p, ...MAKRO_PACKAGING_OVERRIDES[p.id] } : p
);
const makroMetrics = DEFAULT_APP_STATE.menus.map((menu) =>
  calculateMenuMetrics(
    menu,
    makroIngredients,
    makroPackaging,
    DEFAULT_APP_STATE.settings,
    DEFAULT_APP_STATE.hiddenCosts
  )
);
writeFileSync(
  resolve(docsDir, '04B_GRABFOOD_MENU_MAKRO_WHOLESALE.csv'),
  buildMenuCsv(
    makroMetrics,
    DEFAULT_APP_STATE.combos,
    DEFAULT_APP_STATE.settings,
    DEFAULT_APP_STATE.hiddenCosts.includeHiddenCosts
  ),
  'utf8'
);

// 3. Clean Importable JSON Snapshot + Published Online Read-Only Snapshot
const stateJson = JSON.stringify(DEFAULT_APP_STATE, null, 2);
writeFileSync(resolve(docsDir, '05_APP_STATE_HANDOFF.json'), stateJson, 'utf8');
writeFileSync(resolve('public', 'shop-data.json'), stateJson, 'utf8');

// 4. Makro 7-Day Weekly Shopping List CSV (30 cups/day = 210 cups, 7% waste buffer)
const weeklyMakroShopping = calculateShoppingList(
  DEFAULT_APP_STATE.menus,
  makroIngredients,
  makroPackaging,
  DEFAULT_APP_STATE.hiddenCosts.expectedCupsPerDay,
  7,
  DEFAULT_APP_STATE.hiddenCosts.wastePercent
);
writeFileSync(
  resolve(docsDir, '07_MAKRO_WEEKLY_SHOPPING_LIST.csv'),
  buildShoppingListCsv(weeklyMakroShopping),
  'utf8'
);

console.log(
  `Generated all deliverables. 7-day Makro cash needed: ฿${Math.round(
    weeklyMakroShopping.totalCashNeeded
  ).toLocaleString()} (actual usage: ฿${Math.round(
    weeklyMakroShopping.totalUsageValue
  ).toLocaleString()}).`
);
