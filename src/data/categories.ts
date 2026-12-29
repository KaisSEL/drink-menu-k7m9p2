import type { CupSize, MenuCategory, MenuMainGroup } from '../types/costing';

export const MENU_CATEGORY_ORDER: MenuCategory[] = [
  'tea',
  'coffee',
  'cocoa',
  'milk',
  'soda',
  'fried',
  'other',
];

export const DRINK_SUBCATEGORIES: MenuCategory[] = [
  'tea',
  'coffee',
  'cocoa',
  'milk',
  'soda',
];

export function getMenuMainGroup(category: MenuCategory): Exclude<MenuMainGroup, 'all'> {
  if (category === 'fried') return 'fried';
  if (category === 'other') return 'other';
  return 'drink';
}

export const MENU_MAIN_GROUPS: {
  id: MenuMainGroup;
  label: string;
  emoji: string;
  activeClass: string;
}[] = [
  { id: 'all', label: 'ทั้งหมด', emoji: '📋', activeClass: 'bg-slate-900 text-white shadow-xs' },
  { id: 'drink', label: 'เครื่องดื่ม', emoji: '🥤', activeClass: 'bg-emerald-600 text-white shadow-xs' },
  { id: 'fried', label: 'ของทอด', emoji: '🍟', activeClass: 'bg-orange-500 text-white shadow-xs' },
  { id: 'other', label: 'ขนมปัง / อื่นๆ', emoji: '🍞', activeClass: 'bg-indigo-600 text-white shadow-xs' },
];

export interface CategoryMeta {
  label: string;
  shortLabel: string;
  emoji: string;
  pillActiveClass: string;
  headerBgClass: string;
}

export const MENU_CATEGORY_META: Record<MenuCategory, CategoryMeta> = {
  tea: {
    label: 'หมวดชา',
    shortLabel: 'ชา',
    emoji: '🍵',
    pillActiveClass: 'bg-emerald-600 text-white',
    headerBgClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
  },
  coffee: {
    label: 'หมวดกาแฟ',
    shortLabel: 'กาแฟ',
    emoji: '☕',
    pillActiveClass: 'bg-amber-800 text-white',
    headerBgClass: 'bg-amber-50/90 border-amber-200 text-amber-950',
  },
  cocoa: {
    label: 'หมวดโกโก้',
    shortLabel: 'โกโก้',
    emoji: '🍫',
    pillActiveClass: 'bg-stone-800 text-white',
    headerBgClass: 'bg-stone-100 border-stone-200 text-stone-900',
  },
  milk: {
    label: 'หมวดนมสด',
    shortLabel: 'นมสด',
    emoji: '🥛',
    pillActiveClass: 'bg-pink-600 text-white',
    headerBgClass: 'bg-pink-50 border-pink-200 text-pink-950',
  },
  soda: {
    label: 'หมวดโซดา',
    shortLabel: 'โซดา',
    emoji: '🫧',
    pillActiveClass: 'bg-sky-600 text-white',
    headerBgClass: 'bg-sky-50 border-sky-200 text-sky-950',
  },
  fried: {
    label: 'หมวดของทอด',
    shortLabel: 'ของทอด',
    emoji: '🍟',
    pillActiveClass: 'bg-orange-500 text-white',
    headerBgClass: 'bg-orange-50 border-orange-200 text-orange-950',
  },
  other: {
    label: 'หมวดขนมปัง / อื่นๆ',
    shortLabel: 'ขนมปัง/อื่นๆ',
    emoji: '🍞',
    pillActiveClass: 'bg-indigo-600 text-white',
    headerBgClass: 'bg-indigo-50 border-indigo-200 text-indigo-950',
  },
};

export interface CupSizeStyle {
  label: string;
  solidBadge: string;
  cardTopBorder: string;
  bannerBg: string;
  softTag: string;
}

export const CUP_SIZE_STYLES: Record<CupSize, CupSizeStyle> = {
  '16oz': {
    label: '16 oz',
    solidBadge: 'bg-sky-600 text-white hover:bg-sky-700',
    cardTopBorder: 'border-t-4 border-t-sky-500',
    bannerBg: 'bg-sky-600 text-white',
    softTag: 'bg-sky-50 text-sky-900 border-sky-200',
  },
  '20oz': {
    label: '20 oz',
    solidBadge: 'bg-amber-500 text-white hover:bg-amber-600',
    cardTopBorder: 'border-t-4 border-t-amber-500',
    bannerBg: 'bg-amber-500 text-white',
    softTag: 'bg-amber-50 text-amber-950 border-amber-200',
  },
};
