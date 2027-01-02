export type IngredientCategory =
  | 'dairy'
  | 'powder'
  | 'syrup'
  | 'sugar'
  | 'fresh'
  | 'mixer'
  | 'topping';

export type PackUnit = 'g' | 'ml' | 'piece';
export type CalcUnit = 'g' | 'ml' | 'piece';
export type RecipeUnit = 'ml' | 'g' | 'tbsp' | 'piece';
export type MenuCategory =
  | 'cocoa'
  | 'milk'
  | 'tea'
  | 'soda'
  | 'coffee'
  | 'fried'
  | 'other';
export type MenuMainGroup = 'all' | 'drink' | 'fried' | 'other';
export type CupSize = '16oz' | '20oz';
export type PackagingScope = 'all' | '16oz' | '20oz' | 'fried';
export type PurchaseCatalogGroup = 'drink' | 'fries' | 'wonton' | 'toast';
export type DeliveryPlatform = 'grab' | 'lineman' | 'shopeefood';

export interface StoreSettings {
  platform?: DeliveryPlatform; // default 'grab'
  gpPercent: number; // default 30 (Grab/LINE MAN), 32 (ShopeeFood)
  vatOnGpPercent: number; // default 7
  targetProfitPerCup: number; // default 15
  aezsAdBufferPct: number; // default 10 (from @aezs.tk formula)
}

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  packPrice: number;
  packSize: number;
  packUnit: PackUnit;
  calcUnit: CalcUnit;
  densityGPerMl?: number; // e.g., 1.3 for sweetened condensed milk
  yieldMlPerPiece?: number; // e.g., 17.5 for fresh lime
  gramsPerTbsp?: number; // for powder/sugar recipes using tbsp
  isEstimated: boolean;
  usageGroups?: PurchaseCatalogGroup[];
  note?: string;
}

export interface PackagingItem {
  id: string;
  name: string;
  packPrice: number;
  packQty: number;
  unitLabel: string;
  active: boolean;
  isEstimated: boolean;
  appliesTo?: PackagingScope;
  usageGroups?: PurchaseCatalogGroup[];
  note?: string;
}

export interface RecipeLine {
  ingredientId: string;
  amount: number;
  unit: RecipeUnit;
}

export interface MenuAddOn {
  id: string;
  name: string;
  extraPrice: number;
  extraCost: number;
  enabled: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  imageUrl?: string;
  sellingPrice: number;
  platformPrices?: Partial<Record<DeliveryPlatform, number>>;
  cupSize?: CupSize;
  active?: boolean;
  salesMixPct?: number;
  waterNote?: string;
  brewSteps?: string;
  extraCostPerCup?: number;
  addOns?: MenuAddOn[];
  recipe: RecipeLine[];
  note?: string;
}

export interface HiddenCostConfig {
  includeHiddenCosts: boolean;
  wastePercent: number; // 0-15% of ingredient cost
  includeUtilities?: boolean; // default true when omitted
  utilitiesMode: 'monthly' | 'per_cup';
  monthlyWater: number;
  monthlyElectric: number;
  monthlyOtherFixed: number;
  utilitiesPerCupDirect: number;
  includeLabor: boolean;
  laborMode: 'daily' | 'per_cup';
  dailyLabor: number;
  laborPerCupDirect: number;
  expectedCupsPerDay: number;
  openDaysPerMonth: number;
}

export interface EquipmentItem {
  id: string;
  name: string;
  cost: number;
  category: string;
  active: boolean;
  note?: string;
}

export interface PromoSimConfig {
  menuId: string;
  listPrice: number;
  discountMode: 'percent' | 'baht';
  discountValue: number;
  merchantSharePct: number; // 0-100%
  gpBasis: 'list_price' | 'after_discount';
  adCostPerCup: number;
  targetProfit: number;
}

export interface ComboSet {
  id: string;
  name: string;
  menuIds: string[];
  listPrice: number;
  merchantDiscountBaht: number;
  adCostPerOrder: number;
}

export interface GrabAdsSimConfig {
  dailyBudgetCap: number; // e.g., 300/day per @aezs.tk
  freeTrialCredit: number; // e.g., 400 free new-merchant credit
  cpoMode: 'manual_pct' | 'manual_baht' | 'auto_cpo';
  manualCpoPct: number; // default 10%
  manualCpoBaht: number; // default 8 baht
  autoCpoBaht: number; // default 32 baht (real warning from comments: 30-41 baht)
  adOrdersPerDay: number;
  organicOrdersPerDay: number;
  avgCupsPerOrder: number;
  avgMerchantDiscountPerCup: number;
  deliverySubsidyPerOrder?: number; // e.g., GrabUnlimited co-funded free delivery 5-10 baht/order
}

export interface DailyLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  cupsByMenu: Record<string, number>;
  quickCupsTotal?: number; // for 5-second quick daily summary without menu-by-menu counts
  grossSalesOverride?: number;
  merchantPromoBaht: number;
  adSpendBaht: number;
  adCreditUsedBaht: number;
  extraWasteBaht: number;
  note?: string;
}

export interface CashReturnEntry {
  id: string;
  date: string; // YYYY-MM-DD
  platform: DeliveryPlatform | 'offline';
  ordersCount: number;
  netReceivedBaht: number;
  restockCostBaht?: number;
  note?: string;
}

export type ActivityCategory = 'menu' | 'ingredient' | 'packaging' | 'settings' | 'note';

export interface ActivityLogEntry {
  id: string;
  timestamp: string; // ISO string
  category: ActivityCategory;
  summary: string;
  deviceLabel?: string;
  coalesceKey?: string;
}

export interface AppState {
  version: number;
  settings: StoreSettings;
  ingredients: Ingredient[];
  packaging: PackagingItem[];
  menus: MenuItem[];
  hiddenCosts: HiddenCostConfig;
  equipment: EquipmentItem[];
  promoSim: PromoSimConfig;
  combos: ComboSet[];
  grabAdsSim: GrabAdsSimConfig;
  launchChecklist?: Record<string, boolean>;
  dailyLogs?: DailyLogEntry[];
  cashReturns?: CashReturnEntry[];
  activityLogs?: ActivityLogEntry[];
}
