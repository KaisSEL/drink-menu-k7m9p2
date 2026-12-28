import { PRICING_PLAN_B_PRICES, roundToFriendlyPrice } from '../data/presets';
import type { ComboSet, StoreSettings } from '../types/costing';
import {
  getEffectiveGpRate,
  simulateComboSet,
  type DailyLogsSummary,
  type MenuMetrics,
  type ShoppingListResult,
} from './calculations';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function buildMenuCsv(
  metricsList: MenuMetrics[],
  combos: ComboSet[],
  settings: StoreSettings,
  includeHiddenCosts: boolean
): string {
  const gpPct = (getEffectiveGpRate(settings.gpPercent, settings.vatOnGpPercent) * 100).toFixed(1);
  const lines: string[] = [];

  lines.push(
    [
      'เมนู',
      'ขนาดแก้ว',
      'หมวดหมู่',
      'สูตรชง',
      'สัดส่วนยอดขาย (%)',
      'ราคาขาย Grab ปัจจุบัน (บาท)',
      `รับสุทธิหลัง GP ${gpPct}% (บาท)`,
      'ต้นทุนวัตถุดิบ (บาท)',
      'ค่าแพ็กเกจ+น้ำแข็ง (บาท)',
      'ต้นทุนแฝง Waste+น้ำไฟ+ค่าแรง (บาท)',
      'ต้นทุนจริงรวม (บาท)',
      'กำไรพื้นฐาน (บาท)',
      'กำไรสุทธิจริง (บาท)',
      'ราคาแผน B แนะนำพร้อมโปร 15% (บาท)',
      'ราคาสูตร @aezs.tk (บาท)',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  for (const m of metricsList) {
    const recipeText = [
      m.menu.waterNote ?? '',
      ...m.lineCosts.map(
        (lc) =>
          `${lc.ingredientName} ${lc.line.amount} ${
            lc.line.unit === 'tbsp'
              ? 'ชต.'
              : lc.line.unit === 'ml'
                ? 'มล.'
                : lc.line.unit === 'piece'
                  ? 'ตัก/ชิ้น'
                  : 'ก.'
          }`
      ),
    ]
      .filter(Boolean)
      .join(' + ');

    const planBPrice = PRICING_PLAN_B_PRICES[m.menu.id] ?? roundToFriendlyPrice(m.menu.sellingPrice + 8);
    const aezsFriendly = roundToFriendlyPrice(m.aezsFormulaPrice);

    lines.push(
      [
        m.menu.name,
        m.menu.cupSize === '16oz' ? '16 oz' : '20 oz',
        m.menu.category,
        recipeText,
        m.menu.salesMixPct ?? 0,
        m.menu.sellingPrice.toFixed(2),
        m.netReceive.toFixed(2),
        m.rawIngredientCost.toFixed(2),
        m.packagingCost.toFixed(2),
        m.totalHiddenCost.toFixed(2),
        m.realTotalCost.toFixed(2),
        m.baselineNetProfit.toFixed(2),
        m.realNetProfit.toFixed(2),
        planBPrice.toFixed(2),
        aezsFriendly.toFixed(2),
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  if (combos.length > 0) {
    const metricsMap = new Map(metricsList.map((m) => [m.menu.id, m]));
    lines.push('');
    lines.push(
      [
        'เซตจับคู่ (Combo)',
        'จำนวนแก้ว',
        'ราคาแยกปกติ (บาท)',
        'ราคาขายเซต (บาท)',
        'ต้นทุนรวมเซต (บาท)',
        'รับสุทธิหลัง GP (บาท)',
        'ค่าแอด/ออเดอร์ (บาท)',
        'กำไรสุทธิ/ออเดอร์ (บาท)',
        'กำไรสุทธิ/แก้ว (บาท)',
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    for (const combo of combos) {
      const res = simulateComboSet(combo, metricsMap, settings, includeHiddenCosts);
      lines.push(
        [
          combo.name,
          res.cupCount,
          res.regularPriceSum.toFixed(2),
          combo.listPrice.toFixed(2),
          res.totalSetCost.toFixed(2),
          res.netReceive.toFixed(2),
          res.adCostPerOrder.toFixed(2),
          res.netProfitOrder.toFixed(2),
          res.netProfitPerCup.toFixed(2),
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  // UTF-8 BOM so Microsoft Excel on Windows opens Thai characters cleanly
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadCsv(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildShoppingListCsv(result: ShoppingListResult): string {
  const lines: string[] = [];
  lines.push(
    [
      'หมวด',
      'รายการสินค้า',
      `ปริมาณที่ใช้ (${result.daysToStock} วัน / ${result.totalCups} แก้ว รวม Waste ${result.wastePercent}%)`,
      'ขนาดบรรจุ / ราคาต่อแพ็ก',
      'จำนวนที่ต้องซื้อ (แพ็ก/ชิ้น)',
      'งบเงินสดที่ต้องจ่าย (บาท)',
      'มูลค่าที่ใช้จริงในงวด (บาท)',
      'สถานะราคา',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  for (const row of [...result.ingredientLines, ...result.packagingLines]) {
    lines.push(
      [
        row.kind === 'ingredient' ? 'วัตถุดิบ' : 'แพ็กเกจจิ้ง & น้ำแข็ง',
        row.name,
        row.requiredDisplay,
        row.packDescription,
        row.packsToBuy,
        row.cashToBuy.toFixed(2),
        row.usageValue.toFixed(2),
        row.isEstimated ? 'ประมาณการ' : 'ราคาจริง/Makro',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  lines.push('');
  lines.push(
    [
      'รวมทั้งหมด',
      `สต็อกสำหรับ ${result.daysToStock} วัน (${result.totalCups} แก้ว)`,
      '',
      '',
      '',
      result.totalCashNeeded.toFixed(2),
      result.totalUsageValue.toFixed(2),
      '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return '\uFEFF' + lines.join('\r\n');
}

export function buildShoppingListLineText(result: ShoppingListResult): string {
  const out: string[] = [
    `📋 ใบสั่งซื้อของร้านน้ำ 20 oz (สำหรับ ${result.daysToStock} วัน · เป้า ${result.totalCups} แก้ว · เผื่อ Waste ${result.wastePercent}%)`,
    '',
    '🛒 วัตถุดิบ:',
    ...result.ingredientLines.map(
      (l) => `- ${l.name}: ซื้อ ${l.packsToBuy} แพ็ก (${l.packDescription}) ≈ ฿${Math.round(l.cashToBuy).toLocaleString()}`
    ),
    '',
    '🥤 แพ็กเกจจิ้ง & น้ำแข็ง:',
    ...result.packagingLines.map(
      (l) => `- ${l.name}: ซื้อ ${l.packsToBuy} แพ็ก (${l.packDescription}) ≈ ฿${Math.round(l.cashToBuy).toLocaleString()}`
    ),
    '',
    `💵 งบเงินสดพกไปซื้อจริง (เต็มแพ็ก): ฿${Math.round(result.totalCashNeeded).toLocaleString()}`,
    `📊 มูลค่าใช้จริงใน ${result.daysToStock} วัน: ฿${Math.round(result.totalUsageValue).toLocaleString()} (ส่วนต่างเก็บเป็นสต็อกต่อ)`,
  ];
  return out.join('\n');
}

export function buildDailyLogsCsv(summary: DailyLogsSummary): string {
  const lines: string[] = [];
  lines.push(
    [
      'วันที่',
      'จำนวนแก้ว',
      'ยอดขายหน้าแอป (บาท)',
      'หัก GP+VAT (บาท)',
      'ส่วนลดโปรร้านออก (บาท)',
      'เงินเข้าสุทธิจาก Grab (บาท)',
      'ต้นทุนแก้วรวม (บาท)',
      'ค่าแอดรวม (บาท)',
      'เครดิตฟรีที่ใช้ (บาท)',
      'จ่ายแอดเงินสด (บาท)',
      '% แอดต่อยอดขาย',
      'ของเสียเพิ่ม (บาท)',
      'กำไรเงินสดสุทธิวันนั้น (บาท)',
      'กำไรสะสม (บาท)',
      'หมายเหตุ',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  for (const r of summary.rows) {
    lines.push(
      [
        r.entry.date,
        r.totalCups,
        r.grossSales.toFixed(2),
        r.grabGpBaht.toFixed(2),
        (r.entry.merchantPromoBaht || 0).toFixed(2),
        r.netGrabPayout.toFixed(2),
        r.cogsBaht.toFixed(2),
        (r.entry.adSpendBaht || 0).toFixed(2),
        r.creditUsed.toFixed(2),
        r.cashAdSpend.toFixed(2),
        `${r.adPctOfSales.toFixed(1)}%`,
        (r.entry.extraWasteBaht || 0).toFixed(2),
        r.netCashProfit.toFixed(2),
        r.cumulativeProfit.toFixed(2),
        r.entry.note ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return '\uFEFF' + lines.join('\r\n');
}
