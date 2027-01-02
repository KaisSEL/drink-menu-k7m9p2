/// <reference types="vite/client" />
import type { MenuItem } from '../types/costing';

const MENU_ID_TO_IMAGE: Record<string, string> = {
  cocoa: 'cocoa.jpg',
  cocoa_iced: 'cocoa.jpg',
  ovaltine_iced: 'ovaltine.jpg',
  fresh_milk_iced: 'fresh-milk.jpg',
  pink_milk: 'pink-milk.jpg',
  pink_milk_iced: 'pink-milk.jpg',
  thai_tea_iced: 'thai-tea.jpg',
  green_tea_iced: 'green-tea.jpg',
  lemon_tea: 'lemon-tea.jpg',
  lemon_tea_iced: 'lemon-tea.jpg',
  iced_coffee: 'americano.jpg',
  americano_iced: 'americano.jpg',
  latte_iced: 'latte.jpg',
  espresso_iced: 'espresso.jpg',
  cappuccino_iced: 'cappuccino.jpg',
  mocha_iced: 'mocha.jpg',
  red_soda: 'red-soda.jpg',
  red_lime_soda: 'red-lime-soda.jpg',
  blue_lemon_soda: 'blue-hawaii-soda.jpg',
  blue_hawaii_soda: 'blue-hawaii-soda.jpg',
  orange_soda: 'orange-soda.jpg',
  lychee_soda: 'lychee-soda.jpg',
  strawberry_soda: 'strawberry-soda.jpg',
  french_fries: 'french-fries.jpg',
  fried_wonton: 'fried-wonton.jpg',
  wonton_fried: 'fried-wonton.jpg',
  toast_butter: 'toast-butter.jpg',
  toast_butter_milk: 'toast-butter.jpg',
  toast_butter_sugar: 'toast-butter.jpg',
  toast_blueberry: 'toast-butter.jpg',
  toast_chocolate: 'toast-butter.jpg',
  toast_ovaltine: 'toast-butter.jpg',
};

const NAME_KEYWORD_TO_IMAGE: Array<[string[], string]> = [
  [['แดงมะนาว'], 'red-lime-soda.jpg'],
  [['แดงโซดา'], 'red-soda.jpg'],
  [['บลูเลม่อน', 'บลูฮาวาย', 'บลูเลมอน'], 'blue-hawaii-soda.jpg'],
  [['ส้มโซดา'], 'orange-soda.jpg'],
  [['ลิ้นจี่'], 'lychee-soda.jpg'],
  [['สตรอว์เบอร์', 'สตรอเบอรี่', 'สตรอเบอร์'], 'strawberry-soda.jpg'],
  [['ชามะนาว'], 'lemon-tea.jpg'],
  [['ชาเขียว'], 'green-tea.jpg'],
  [['ชาไทย'], 'thai-tea.jpg'],
  [['อเมริกาโน'], 'americano.jpg'],
  [['ลาเต้'], 'latte.jpg'],
  [['เอสเพรสโซ'], 'espresso.jpg'],
  [['คาปูชิโน'], 'cappuccino.jpg'],
  [['มอคค่า'], 'mocha.jpg'],
  [['นมชมพู'], 'pink-milk.jpg'],
  [['นมสด'], 'fresh-milk.jpg'],
  [['โกโก้'], 'cocoa.jpg'],
  [['โอวัลติน'], 'ovaltine.jpg'],
  [['เฟรนช์ฟราย', 'เฟรนฟราย', 'มันฝรั่งทอด'], 'french-fries.jpg'],
  [['เกี๊ยวทอด', 'เกี๊ยวกรอบ', 'เกี๊ยว'], 'fried-wonton.jpg'],
  [['ขนมปังปิ้ง', 'ขนมปัง', 'ปังปิ้ง'], 'toast-butter.jpg'],
];

export function getMenuImageUrl(menu: Pick<MenuItem, 'id' | 'name' | 'imageUrl'>): string | null {
  if (menu.imageUrl) {
    return menu.imageUrl;
  }

  const base = import.meta.env.BASE_URL || '/';
  const direct = MENU_ID_TO_IMAGE[menu.id];
  if (direct) {
    return `${base}menu-images/${direct}`;
  }

  const lowerName = menu.name.toLowerCase();
  for (const [keywords, filename] of NAME_KEYWORD_TO_IMAGE) {
    if (keywords.some((kw) => lowerName.includes(kw))) {
      return `${base}menu-images/${filename}`;
    }
  }

  return null;
}
