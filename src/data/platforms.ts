import type { DeliveryPlatform } from '../types/costing';

export interface PlatformInfo {
  id: DeliveryPlatform;
  name: string;
  shortName: string;
  merchantApp: string;
  defaultGpPercent: number;
  defaultVatPercent: number;
  effectiveGpPct: number;
  netReceivePct: number;
  adModelTitle: string;
  adModelSummary: string;
  adMinWarning: string;
  promoTip: string;
  activeButtonClass: string;
  softBadgeClass: string;
  accentTextClass: string;
  steps: { title: string; detail: string; highlight?: boolean }[];
}

export const DELIVERY_PLATFORM_ORDER: DeliveryPlatform[] = [
  'grab',
  'lineman',
  'shopeefood',
];

export const DELIVERY_PLATFORMS: Record<DeliveryPlatform, PlatformInfo> = {
  grab: {
    id: 'grab',
    name: 'GrabFood',
    shortName: 'Grab',
    merchantApp: 'GrabMerchant',
    defaultGpPercent: 30,
    defaultVatPercent: 7,
    effectiveGpPct: 32.1,
    netReceivePct: 67.9,
    adModelTitle: 'โฆษณาหน้าค้นหาแบบจ่ายต่อบิล (CPO)',
    adModelSummary:
      'จ่ายเฉพาะบิลที่ขายได้จากแอด (0 บิล = 0 บ.) แต่ในแอป GrabMerchant จริงล็อกขั้นต่ำ > 30 บ. (อย่างน้อย 31 บ./บิล)',
    adMinWarning:
      'ร้านน้ำแก้วละ 39–55 บ. ถ้าจ่ายค่าแอดขั้นต่ำ 31 บ./บิล จะขาดทุนทันทีเมื่อลูกค้าสั่ง 1–2 แก้ว — แนะนำใช้ "โปรลด 10% สูงสุด 15 บ. ขั้นต่ำ 90 บ." แทนยิงแอด 31 บ.!',
    promoTip:
      'เข้า เพิ่มยอดขาย → โปรโมชัน → ลด 10% · กำหนดสูงสุด ฿15 · ยอดขั้นต่ำ ฿90 (บังคับ 2 แก้ว+ กำไรเฉลี่ย +17 ถึง +25 บ./บิล)',
    activeButtonClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    softBadgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    accentTextClass: 'text-emerald-700',
    steps: [
      {
        title: 'เตรียมหน้าร้าน',
        detail: 'ใส่เมนูและรูปจริงให้ครบทุกแก้ว + ตั้งเซตคู่ 2 แก้วไว้บนสุด',
      },
      {
        title: 'โปรลดราคาที่คุ้มสุดสำหรับร้านน้ำ (แนะนำแทนยิงแอด 31 บ.)',
        detail:
          'เข้า เพิ่มยอดขาย → โปรโมชัน → เลือก เปอร์เซ็นต์ 10% → กด "กำหนดจำนวนเงินสูงสุด" ฿15 → ยอดคำสั่งซื้อขั้นต่ำ ฿90',
        highlight: true,
      },
      {
        title: 'ถ้าจะยิงแอดหน้าค้นหา (Search Ads)',
        detail:
          'เข้า เพิ่มยอดขาย → สร้าง → โฆษณาหน้าค้นหา (Grab ล็อกขั้นต่ำ 31 บ./บิล — ควรเปิดแค่ 2–3 วันแรกเพื่อซื้อรีวิว 5 ดาวแล้วปิด)',
      },
      {
        title: 'เช็กหมวดร้านค้ากับ Grab Support',
        detail:
          'ทักศูนย์ช่วยเหลือให้เช็กว่าร้านอยู่ในหมวด เครื่องดื่ม/ชานม/กาแฟ ถูกต้อง (ไม่ปนหมวดอาหารจานหลัก)',
      },
    ],
  },
  lineman: {
    id: 'lineman',
    name: 'LINE MAN',
    shortName: 'LINE MAN',
    merchantApp: 'Wongnai Merchant App (WMA)',
    defaultGpPercent: 30,
    defaultVatPercent: 7,
    effectiveGpPct: 32.1,
    netReceivePct: 67.9,
    adModelTitle: 'โฆษณา Listing Ad แบบจ่ายต่อคลิก (CPC)',
    adModelSummary:
      'คิดเงินทันทีที่มีคน "คลิก" เข้าดูร้าน (แม้ไม่ได้สั่งก็เสียเงิน) ตั้งเพดานงบรายวันได้ตั้งแต่หลักสิบ–หลักร้อย และรันเฉพาะตอนเปิดร้าน',
    adMinWarning:
      'ระวัง! LINE MAN คิดต่อคลิก (CPC) ถ้ารูปเมนูไม่น่ากดซื้อ งบจะไหลหมดไวโดยไม่มีออเดอร์ — แนะนำตั้งงบวันละ 50–100 บ. ทดลองก่อน และเน้นทำคูปองลดเมื่อสั่ง 2 แก้วขึ้นไป',
    promoTip:
      'ในแอป WMA เข้า เมนูโปรโมชัน → สร้างคูปองลด 10% (สูงสุด 15 บ. ขั้นต่ำ 90 บ.) หรือเซตคู่ 2 แก้ว 85–89 บ. เพื่อคุมต้นทุนให้ไม่ขาดทุน',
    activeButtonClass: 'bg-teal-600 text-white border-teal-600 shadow-xs',
    softBadgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    accentTextClass: 'text-teal-700',
    steps: [
      {
        title: 'เช็กค่า GP ในสัญญา WMA',
        detail:
          'อัตรามาตรฐาน GP 30% + VAT 7% ของ GP = หักจริง 32.1% (รับสุทธิ 67.9% เท่ากับ GrabFood)',
      },
      {
        title: 'ทำรูปเมนูให้สวยก่อนเปิด Listing Ad',
        detail:
          'เพราะ LINE MAN คิดเงินต่อคลิก (CPC) ถ้ารูปไม่ชัด คนคลิกแล้วออกจะเสียเงินฟรีทันที',
        highlight: true,
      },
      {
        title: 'ตั้งงบโฆษณาแบบระมัดระวัง',
        detail:
          'เข้า Wongnai Merchant App → โฆษณา (Ad Manager) → ตั้งเพดานเริ่มต้นวันละ 50–100 บ. แล้วเช็กยอดขายจริงเทียบค่าคลิกทุก 3 วัน',
      },
      {
        title: 'เสริมด้วยคูปองขั้นต่ำ 90 บ.',
        detail:
          'ลด 10% สูงสุด 15 บ. เมื่อสั่งครบ 90 บ. ช่วยให้คนที่คลิกเข้ามาตัดสินใจสั่ง 2 แก้วทันที',
      },
    ],
  },
  shopeefood: {
    id: 'shopeefood',
    name: 'ShopeeFood',
    shortName: 'ShopeeFood',
    merchantApp: 'Shopee Partner',
    defaultGpPercent: 32,
    defaultVatPercent: 7,
    effectiveGpPct: 34.24,
    netReceivePct: 65.76,
    adModelTitle: 'เติม Ads Credit แยกต่างหาก + คูปอง Co-fund',
    adModelSummary:
      'GP มาตรฐานสูงกว่าอีก 2 เจ้า (32% + VAT 7% = หักจริง 34.24% · รับสุทธิ 65.76%) ส่วนโฆษณาใช้เติม Ads Credit แยกไม่ปนยอดขาย',
    adMinWarning:
      'ShopeeFood หัก GP แพงกว่า Grab/LINE MAN อีก ~2.14% (~1 บ./แก้ว) และระวังแคมเปญ Co-fund ที่ต่ออายุอัตโนมัติ — ควรบวกราคาขายเพิ่ม 2–5 บ. หรือเช็กสัดส่วนร่วมจ่ายก่อนกดเข้าร่วม!',
    promoTip:
      'เช็กในแอป Shopee Partner → ศูนย์การตลาด: เลือกเฉพาะแคมเปญที่ ShopeeFood ช่วยออกส่วนลด หรือตั้งคูปองร้าน ลด 10% สูงสุด 15 บ. ขั้นต่ำ 95–100 บ.',
    activeButtonClass: 'bg-orange-500 text-white border-orange-500 shadow-xs',
    softBadgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    accentTextClass: 'text-orange-700',
    steps: [
      {
        title: 'เช็ก GP 32% (หักจริง 34.24%)',
        detail:
          'ทุกแก้ว 45 บ. จะโดนหักเพิ่มจาก Grab/LINE MAN ประมาณ 0.96 บ./แก้ว — ถ้าอยากได้กำไรเท่ากันอาจบวกราคาขึ้น 1–3 บ. ใน Shopee Partner',
        highlight: true,
      },
      {
        title: 'สมัครและจัดการผ่าน Shopee Partner',
        detail:
          'ใช้บัตรประชาชน + รูปหน้าร้าน/เมนู + หน้าสมุดบัญชีธนาคาร (เงินโอนเข้าวันถัดไปเมื่อถึงเกณฑ์)',
      },
      {
        title: 'โฆษณาแบบเติม Ads Credit',
        detail:
          'เติมเครดิตทีละน้อย (เช่น 100–200 บ.) เพื่อคุมงบไม่ให้กระทบยอดขายหลักของร้าน',
      },
      {
        title: 'ระวังแคมเปญ Co-fund ต่ออายุอัตโนมัติ',
        detail:
          'อ่านสัดส่วนที่ร้านต้องร่วมออกส่วนลดทุกครั้งก่อนกดสมัคร และเช็กแคมเปญที่เปิดค้างอยู่เป็นประจำ',
      },
    ],
  },
};

export function getPlatformInfo(platform?: DeliveryPlatform): PlatformInfo {
  return DELIVERY_PLATFORMS[platform ?? 'grab'] ?? DELIVERY_PLATFORMS.grab;
}
