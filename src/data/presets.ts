import type { DailyLogEntry, Ingredient, PackagingItem } from '../types/costing';

/**
 * Verified Thai wholesale benchmark prices (Makro PRO / bakery supply / ice wholesale)
 * Keeps Handoff defaults intact while letting the shop owner apply real wholesale costs in 1 click.
 */
export const MAKRO_INGREDIENT_OVERRIDES: Record<
  string,
  Partial<Pick<Ingredient, 'packPrice' | 'packSize' | 'isEstimated' | 'note'>>
> = {
  dreamy: {
    packPrice: 86,
    packSize: 1000,
    isEstimated: false,
    note: 'อัปเกรดถุง 1 กก. แม็คโคร (~78–95 บ. · 0.69 บ./ชต. ประหยัด 0.47 บ./แก้ว เทียบถุง 400 ก.)',
  },
  green_tea: {
    packPrice: 80,
    packSize: 200,
    isEstimated: false,
    note: 'ผงชาเขียวตรามือ 200 ก. ร้านเบเกอรี่/ขายส่ง (~75–90 บ.)',
  },
  soda: {
    packPrice: 7.92,
    packSize: 325,
    isEstimated: false,
    note: 'โซดาสิงห์ แพ็ค 24 ขวด แม็คโคร (~190 บ./แพ็ค = 7.92 บ./ขวด)',
  },
  coffee_powder: {
    packPrice: 120,
    packSize: 400,
    isEstimated: false,
    note: 'ผงกาแฟโบราณ/คั่วบด แม็คโคร (~120 บ./400 ก.)',
  },
};

export const MAKRO_PACKAGING_OVERRIDES: Record<
  string,
  Partial<Pick<PackagingItem, 'packPrice' | 'packQty' | 'isEstimated' | 'note'>>
> = {
  cup_20oz: {
    packPrice: 55,
    packQty: 50,
    isEstimated: false,
    note: 'แก้วแคปซูล 20 oz aro แม็คโคร (45–65 บ./50 ใบ = 1.10 บ.)',
  },
  cup_16oz: {
    packPrice: 45,
    packQty: 50,
    isEstimated: false,
    note: 'แก้ว PP/แคปซูล 16 oz แม็คโคร (45 บ./50 ใบ = 0.90 บ. · PET หนา ~100–150 บ.)',
  },
  lid_or_film: {
    packPrice: 59,
    packQty: 100,
    isEstimated: false,
    note: 'ฝาโดม PET aro ปาก 95/98 (59 บ./100 ชิ้น = 0.59 บ./แก้ว)',
  },
  seal_film: {
    packPrice: 250,
    packQty: 2000,
    isEstimated: false,
    note: 'ฟิล์มซีลปากแก้วม้วนใหญ่ (~250 บ./2,000 ดวง = 0.13 บ./แก้ว)',
  },
  straw: {
    packPrice: 25,
    packQty: 100,
    isEstimated: false,
    note: 'หลอดอนามัยห่อฟิล์ม aro (20–30 บ./100 เส้น = 0.25 บ.)',
  },
  carry_bag: {
    packPrice: 55,
    packQty: 200,
    isEstimated: false,
    note: 'ถุงหิ้วแก้วเดี่ยว aro แม็คโคร (55 บ./200 ใบ = 0.275 บ.)',
  },
  ice: {
    packPrice: 50,
    packQty: 50,
    isEstimated: false,
    note: 'น้ำแข็งหลอดเล็ก 20 กก. (เผื่อละลาย ~50 แก้ว 20 oz = 1.00 บ./แก้ว)',
  },
  ice_16oz: {
    packPrice: 50,
    packQty: 62,
    isEstimated: false,
    note: 'น้ำแข็งหลอดเล็ก 20 กก. (เผื่อละลาย ~62 แก้ว 16 oz = 0.81 บ./แก้ว)',
  },
};

/**
 * Plan A: Original Handoff selling prices
 */
export const PRICING_PLAN_A_PRICES: Record<string, number> = {
  cocoa: 55,
  fresh_milk_iced: 45,
  pink_milk: 45,
  thai_tea_iced: 45,
  lemon_tea: 45,
  iced_coffee: 45,
  green_tea_iced: 45,
  red_soda: 39,
  red_lime_soda: 45,
  blue_lemon_soda: 39,
  lychee_soda: 39,
  strawberry_soda: 39,
};

/**
 * Plan B (Recommended for New GrabFood Store):
 * List price bumped +6 to +10 Baht so running a 15% red-badge promo lets customers pay ~38-55 Baht
 * while preserving safe positive net profit even on GrabAds Manual CPO 10% orders.
 */
export const PRICING_PLAN_B_PRICES: Record<string, number> = {
  cocoa: 65,
  fresh_milk_iced: 55,
  pink_milk: 55,
  thai_tea_iced: 55,
  lemon_tea: 55,
  iced_coffee: 55,
  green_tea_iced: 55,
  red_soda: 45,
  red_lime_soda: 55,
  blue_lemon_soda: 45,
  lychee_soda: 45,
  strawberry_soda: 45,
};

/**
 * Rounds up to GrabFood-friendly price ending in 5 or 9 (e.g., 42 -> 45, 47 -> 49, 51 -> 55, 57 -> 59)
 */
export function roundToFriendlyPrice(raw: number): number {
  const ceil = Math.ceil(Math.max(1, raw));
  const rem = ceil % 10;
  if (rem === 0) return ceil + 5;
  if (rem <= 5) return ceil - rem + 5;
  return ceil - rem + 9;
}

export interface LaunchChecklistItem {
  id: string;
  title: string;
  detail: string;
  phase: 'เตรียมร้าน' | 'ตั้งราคา & โปร' | 'เปิดแอด GrabAds';
}

export const LAUNCH_CHECKLIST_ITEMS: LaunchChecklistItem[] = [
  {
    id: 'photos_ready',
    title: 'ถ่ายรูปและอัปโหลดรูปจริงครบทั้ง 11 เมนู',
    detail: 'ถ่ายแก้ว 20 oz เห็นชั้นนม/ชา/โซดาชัดเจนตามคำแนะนำ @aezs.tk เพื่อเพิ่มอัตราคลิกสั่งซื้อ',
    phase: 'เตรียมร้าน',
  },
  {
    id: 'category_checked',
    title: 'ตรวจหมวดร้านค้าใน GrabMerchant ให้ตรง (เครื่องดื่ม/ชา/กาแฟ)',
    detail: 'หากสมัครผิดหมวด (เช่น Breakfast) ให้ทัก Grab Support ในศูนย์ช่วยเหลือขอเปลี่ยนก่อนยิงแอด',
    phase: 'เตรียมร้าน',
  },
  {
    id: 'spill_test_done',
    title: 'ทดสอบแพ็กเกจกันหก + ตัวเลือกแยกน้ำแข็ง',
    detail: 'เทสซีลฝา/ฝาโดมและถุงหิ้ว/ถุงซิปแยกน้ำแข็ง (+0.55 บ.) เพื่อให้รีวิวร้านเริ่มต้น 4.8+ ดาว',
    phase: 'เตรียมร้าน',
  },
  {
    id: 'receipts_verified',
    title: 'อัปเดตใบเสร็จราคาซื้อจริงครบ 8 รายการ (แก้ว/ฝา/หลอด/ถุง/น้ำแข็ง/โซดา/ชาเขียว/Dreamy)',
    detail: 'ใช้ปุ่ม "ราคาขายส่ง Makro PRO" เป็นฐาน แล้วแก้ตามใบเสร็จจริงที่ได้จากร้านส่ง',
    phase: 'ตั้งราคา & โปร',
  },
  {
    id: 'pricing_combos_live',
    title: 'ตั้งราคาป้ายแผน B + ปักหมุดเซตจับคู่ 2 แก้วด้านบนเมนู',
    detail: 'จัดหมวด "เซตคู่สุดคุ้ม 2 แก้ว" ด้านบนสุดเพื่อดันยอดต่อบิล (AOV 85–95 บ.) ลดภาระค่าแอดต่อแก้ว',
    phase: 'ตั้งราคา & โปร',
  },
  {
    id: 'claim_free_credit',
    title: 'เช็กอีเมลและเปิดใช้เครดิตโฆษณาร้านใหม่ฟรี ฿400',
    detail: 'ใช้เครดิตทดลองฟรีของ Grab ในสัปดาห์แรกเพื่อเก็บออเดอร์และรีวิวชุดแรกโดยไม่เสียเงินสด',
    phase: 'เปิดแอด GrabAds',
  },
  {
    id: 'manual_cpo_set',
    title: 'เปิดโฆษณาหน้าค้นหา งบ ฿200–300/วัน + ตั้ง CPO แบบกำหนดเอง ≤10%',
    detail: 'ห้ามปล่อย Auto CPO (เสี่ยงโดน 30–41 บ./บิล) ให้กดกำหนดเองล็อกไม่เกิน 10% ของยอดสั่งซื้อ',
    phase: 'เปิดแอด GrabAds',
  },
];

/**
 * 7-day sample launch logs (opt-in Demo button only — default state keeps dailyLogs empty).
 * Day 3 intentionally exceeds 10% Ad Spend to demonstrate the red >10% alert badge.
 */
export const DEMO_7DAY_LOGS: DailyLogEntry[] = [
  {
    id: 'demo_d1',
    date: '2026-12-28',
    cupsByMenu: { thai_tea_iced: 4, cocoa: 3, green_tea_iced: 2, pink_milk: 2, red_soda: 1 },
    merchantPromoBaht: 0,
    adSpendBaht: 52,
    adCreditUsedBaht: 52,
    extraWasteBaht: 0,
    note: 'วันเปิดร้านวันแรก · ใช้เครดิตฟรี ฿400',
  },
  {
    id: 'demo_d2',
    date: '2026-12-29',
    cupsByMenu: { thai_tea_iced: 5, cocoa: 3, green_tea_iced: 3, fresh_milk_iced: 2, red_lime_soda: 2 },
    merchantPromoBaht: 20,
    adSpendBaht: 68,
    adCreditUsedBaht: 68,
    extraWasteBaht: 0,
    note: 'เริ่มมีรีวิวแรก 5 ดาว',
  },
  {
    id: 'demo_d3',
    date: '2026-12-30',
    cupsByMenu: { thai_tea_iced: 5, cocoa: 4, green_tea_iced: 3, pink_milk: 2, lemon_tea: 2, blue_lemon_soda: 2 },
    merchantPromoBaht: 30,
    adSpendBaht: 112,
    adCreditUsedBaht: 112,
    extraWasteBaht: 15,
    note: 'ทดลองขยับเพดานแอดขึ้น (เกิน 10% — ระบบแจ้งเตือนสีแดง)',
  },
  {
    id: 'demo_d4',
    date: '2026-12-31',
    cupsByMenu: { thai_tea_iced: 6, cocoa: 5, green_tea_iced: 4, fresh_milk_iced: 2, pink_milk: 2, red_soda: 2 },
    merchantPromoBaht: 35,
    adSpendBaht: 92,
    adCreditUsedBaht: 92,
    extraWasteBaht: 0,
    note: 'ลด CPO กลับไม่เกิน 10% + ดันเซตคู่ 2 แก้ว',
  },
  {
    id: 'demo_d5',
    date: '2027-01-01',
    cupsByMenu: { thai_tea_iced: 7, cocoa: 5, green_tea_iced: 4, pink_milk: 3, lemon_tea: 2, red_lime_soda: 2 },
    merchantPromoBaht: 30,
    adSpendBaht: 95,
    adCreditUsedBaht: 76,
    extraWasteBaht: 0,
    note: 'เครดิตฟรี ฿400 หมดวันนี้ (ใช้ไป 400 ครบพอดี)',
  },
  {
    id: 'demo_d6',
    date: '2027-01-02',
    cupsByMenu: { thai_tea_iced: 7, cocoa: 6, green_tea_iced: 4, fresh_milk_iced: 3, pink_milk: 2, lychee_soda: 2 },
    merchantPromoBaht: 40,
    adSpendBaht: 88,
    adCreditUsedBaht: 0,
    extraWasteBaht: 0,
    note: 'ลูกค้าประจำเริ่มกลับมาสั่งซ้ำ (ไม่เสียค่าแอด)',
  },
  {
    id: 'demo_d7',
    date: '2027-01-03',
    cupsByMenu: { thai_tea_iced: 8, cocoa: 6, green_tea_iced: 5, fresh_milk_iced: 2, pink_milk: 2, red_lime_soda: 2, strawberry_soda: 1 },
    merchantPromoBaht: 45,
    adSpendBaht: 96,
    adCreditUsedBaht: 0,
    extraWasteBaht: 0,
    note: 'ครบสัปดาห์แรก · ยอดนิ่งที่ 26 แก้ว/วัน',
  },
];
