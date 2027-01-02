import type { IngredientUnitCostResult } from '../lib/calculations';
import type { Ingredient, PackagingItem, PurchaseCatalogGroup } from '../types/costing';

export type PurchaseCatalogFilter = 'all' | 'drink' | 'fried' | 'toast' | 'shared';
export type PrimaryCatalogSection = 'drink' | 'fried' | 'toast';

export interface CatalogItemClassification {
  primarySection: PrimaryCatalogSection;
  groups: PurchaseCatalogGroup[];
  isShared: boolean;
}

export const PURCHASE_CATALOG_FILTERS: {
  id: PurchaseCatalogFilter;
  label: string;
  emoji: string;
  activeClass: string;
}[] = [
  { id: 'all', label: 'ทั้งหมด', emoji: '📋', activeClass: 'bg-slate-900 text-white shadow-xs' },
  { id: 'drink', label: 'หมวดน้ำ', emoji: '🥤', activeClass: 'bg-emerald-600 text-white shadow-xs' },
  { id: 'fried', label: 'ของทอด', emoji: '🍟', activeClass: 'bg-orange-500 text-white shadow-xs' },
  { id: 'toast', label: 'ขนมปังปิ้ง', emoji: '🍞', activeClass: 'bg-indigo-600 text-white shadow-xs' },
  { id: 'shared', label: 'ของใช้ร่วมกัน', emoji: '♻️', activeClass: 'bg-teal-600 text-white shadow-xs' },
];

export const PURCHASE_GROUP_BADGES: Record<
  PurchaseCatalogGroup,
  { label: string; emoji: string; badgeClass: string }
> = {
  drink: {
    label: 'น้ำ',
    emoji: '🥤',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  fries: {
    label: 'เฟรนช์ฟรายส์',
    emoji: '🍟',
    badgeClass: 'bg-orange-100 text-orange-800',
  },
  wonton: {
    label: 'เกี๊ยวทอด',
    emoji: '🥟',
    badgeClass: 'bg-amber-100 text-amber-900',
  },
  toast: {
    label: 'ขนมปังปิ้ง',
    emoji: '🍞',
    badgeClass: 'bg-indigo-100 text-indigo-800',
  },
};

export interface SharedEquipmentGuideItem {
  title: string;
  usedFor: PurchaseCatalogGroup[];
  detail: string;
}

export const SHARED_EQUIPMENT_GUIDE: SharedEquipmentGuideItem[] = [
  {
    title: 'หม้อทอดไฟฟ้า / กระทะทอด + ตะแกรงสะเด็ดน้ำมัน + ที่คีบ',
    usedFor: ['fries', 'wonton'],
    detail: 'ทอดเฟรนช์ฟรายส์และเกี๊ยวทอดสลับกันได้ในหม้อเดียว แค่กรองเศษแป้งหลังทอด',
  },
  {
    title: 'ตาชั่งดิจิทัล',
    usedFor: ['drink', 'fries', 'wonton', 'toast'],
    detail: 'ชั่งกรัมเฟรนช์ฟรายส์/เกี๊ยวต่อกล่อง และชั่งผงชงน้ำให้ต้นทุนเป๊ะทุกออเดอร์',
  },
  {
    title: 'เตาปิ้ง / เตาติ๊ง + พายปาดเนย + มีดหั่นขนมปัง',
    usedFor: ['toast', 'fries', 'wonton'],
    detail: 'ปิ้งขนมปังหน้าเนย/ฟิลลิ่ง และเตาติ๊งยังใช้อุ่นของทอดให้กรอบก่อนส่งได้ด้วย',
  },
  {
    title: 'ขวดบีบซอส + ถ้วยตวง + ช้อนตวง',
    usedFor: ['drink', 'fries', 'wonton', 'toast'],
    detail: 'คุมปริมาณซอสชีส/ซอสมะเขือเทศ/มายองเนส/นมข้นหวานให้เท่ากันทุกกล่องและทุกแก้ว',
  },
];

function derivePrimarySection(groups: PurchaseCatalogGroup[]): PrimaryCatalogSection {
  if (groups.includes('drink')) return 'drink';
  if (groups.includes('fries') || groups.includes('wonton')) return 'fried';
  return 'toast';
}

const DRINK_TOAST_SHARED_IDS = new Set([
  'sweetened_cond',
  'white_sugar',
  'cocoa_tulip',
  'ovaltine_powder',
]);
const FRIES_ONLY_IDS = new Set(['fries_frozen']);
const WONTON_ONLY_IDS = new Set(['wonton_wrapper', 'plum_sauce']);
const FRIED_SHARED_IDS = new Set(['frying_oil', 'cheese_powder', 'ketchup_bulk', 'cheese_sauce']);
const FRIED_TOAST_SHARED_IDS = new Set(['mayonnaise_bulk']);
const TOAST_ONLY_IDS = new Set([
  'blueberry_filling',
  'chocolate_filling',
  'toast_bread',
  'toast_butter',
]);

export function getIngredientCatalogInfo(ing: Ingredient): CatalogItemClassification {
  if (ing.usageGroups && ing.usageGroups.length > 0) {
    const groups = Array.from(new Set(ing.usageGroups));
    return {
      primarySection: derivePrimarySection(groups),
      groups,
      isShared: groups.length > 1,
    };
  }

  if (DRINK_TOAST_SHARED_IDS.has(ing.id)) {
    return { primarySection: 'drink', groups: ['drink', 'toast'], isShared: true };
  }
  if (FRIES_ONLY_IDS.has(ing.id)) {
    return { primarySection: 'fried', groups: ['fries'], isShared: false };
  }
  if (WONTON_ONLY_IDS.has(ing.id)) {
    return { primarySection: 'fried', groups: ['wonton'], isShared: false };
  }
  if (FRIED_SHARED_IDS.has(ing.id)) {
    return { primarySection: 'fried', groups: ['fries', 'wonton'], isShared: true };
  }
  if (FRIED_TOAST_SHARED_IDS.has(ing.id)) {
    return { primarySection: 'fried', groups: ['fries', 'wonton', 'toast'], isShared: true };
  }
  if (TOAST_ONLY_IDS.has(ing.id)) {
    return { primarySection: 'toast', groups: ['toast'], isShared: false };
  }

  const lower = ing.name.toLowerCase();

  if (['ข้นหวาน', 'น้ำตาลทรายขาว', 'โกโก้', 'โอวัลติน'].some((kw) => lower.includes(kw))) {
    return { primarySection: 'drink', groups: ['drink', 'toast'], isShared: true };
  }
  if (['เฟรนช์ฟราย', 'เฟรนฟราย', 'มันฝรั่ง'].some((kw) => lower.includes(kw))) {
    return { primarySection: 'fried', groups: ['fries'], isShared: false };
  }
  if (['เกี๊ยว', 'น้ำจิ้มบ๊วย', 'น้ำจิ้มไก่'].some((kw) => lower.includes(kw))) {
    return { primarySection: 'fried', groups: ['wonton'], isShared: false };
  }
  if (lower.includes('มายองเนส')) {
    return { primarySection: 'fried', groups: ['fries', 'wonton', 'toast'], isShared: true };
  }
  if (
    ['น้ำมันปาล์ม', 'น้ำมันทอด', 'ผงเขย่า', 'ซอสมะเขือเทศ', 'ซอสพริก', 'ซอสชีส', 'ชีสดิป'].some(
      (kw) => lower.includes(kw)
    )
  ) {
    return { primarySection: 'fried', groups: ['fries', 'wonton'], isShared: true };
  }
  if (
    [
      'ขนมปัง',
      'เนย',
      'มาการีน',
      'ฟิลลิ่ง',
      'บลูเบอร์รี่',
      'ช็อกโกแลต',
      'แยม',
      'สังขยา',
      'พริกเผา',
      'หมูหยอง',
    ].some((kw) => lower.includes(kw))
  ) {
    return { primarySection: 'toast', groups: ['toast'], isShared: false };
  }

  return { primarySection: 'drink', groups: ['drink'], isShared: false };
}

export function getPackagingCatalogInfo(pkg: PackagingItem): CatalogItemClassification {
  if (pkg.usageGroups && pkg.usageGroups.length > 0) {
    const groups = Array.from(new Set(pkg.usageGroups));
    return {
      primarySection: derivePrimarySection(groups),
      groups,
      isShared: groups.length > 1,
    };
  }

  const lower = pkg.name.toLowerCase();

  if (
    pkg.id === 'fried_box' ||
    ['กล่องกระดาษ', 'กระดาษซับมัน', 'ส้อม', 'ไม้จิ้ม'].some((kw) => lower.includes(kw))
  ) {
    return { primarySection: 'fried', groups: ['fries', 'wonton', 'toast'], isShared: true };
  }
  if (pkg.id === 'carry_bag' || lower.includes('ถุงหิ้ว')) {
    return {
      primarySection: 'drink',
      groups: ['drink', 'fries', 'wonton', 'toast'],
      isShared: true,
    };
  }
  if (
    pkg.appliesTo === 'fried' ||
    pkg.id === 'fried_sauce' ||
    ['ของทอด', 'ซอส', 'น้ำจิ้ม'].some((kw) => lower.includes(kw))
  ) {
    return { primarySection: 'fried', groups: ['fries', 'wonton'], isShared: true };
  }
  if (['ขนมปัง', 'ถุงเบเกอรี่'].some((kw) => lower.includes(kw))) {
    return { primarySection: 'toast', groups: ['toast'], isShared: false };
  }

  return { primarySection: 'drink', groups: ['drink'], isShared: false };
}

export function formatIngredientQuickUnitCost(
  ing: Ingredient,
  unitInfo: IngredientUnitCostResult
): string {
  if (unitInfo.costPerTbsp !== undefined) {
    return `ช้อนละ ${unitInfo.costPerTbsp.toFixed(2)} บ.`;
  }
  if (ing.calcUnit === 'piece') {
    return `ชิ้นละ ${unitInfo.costPerBaseUnit.toFixed(2)} บ.`;
  }
  if (ing.calcUnit === 'g') {
    return `100 ก. = ${(unitInfo.costPerBaseUnit * 100).toFixed(2)} บ.`;
  }
  return `30 มล. = ${(unitInfo.costPerBaseUnit * 30).toFixed(2)} บ.`;
}

export function getFriedIngredientSortOrder(info: CatalogItemClassification): number {
  const hasFries = info.groups.includes('fries');
  const hasWonton = info.groups.includes('wonton');
  if (hasFries && !hasWonton) return 0; // Fries only
  if (hasWonton && !hasFries) return 1; // Wonton only
  return 2; // Shared oil / sauces
}
