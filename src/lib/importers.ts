import type { AppState, DailyLogEntry, MenuItem } from '../types/costing';

export const SYNC_PREFIX = 'GFCOST1:';

export const SAMPLE_GRABMERCHANT_CSV = `\uFEFFวันที่,จำนวนแก้ว,ยอดขายรวม,ส่วนลดโปรร้านออก,ค่าแอด,เครดิตฟรี,หมายเหตุ
2026-12-28,16,745,25,65,65,นำเข้าจากรายงาน GrabMerchant วันที่ 1
2026-12-29,21,980,35,88,88,นำเข้าจากรายงาน GrabMerchant วันที่ 2
2026-12-30,24,1140,40,95,95,นำเข้าจากรายงาน GrabMerchant วันที่ 3`;

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumber(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[฿,\s%]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function normalizeDate(raw: string | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim();
  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  // DD/MM/YYYY or DD-MM-YYYY (support Thai Buddhist year > 2500 too)
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    let year = Number(dmyMatch[3]);
    if (year > 2400) year -= 543;
    return `${year}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }
  return null;
}

export interface ParsedGrabImportResult {
  entries: DailyLogEntry[];
  skippedRows: number;
  matchedHeaders: string[];
}

export function parseGrabMerchantCsv(
  rawText: string,
  menus: MenuItem[]
): ParsedGrabImportResult {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return { entries: [], skippedRows: 0, matchedHeaders: [] };

  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { entries: [], skippedRows: lines.length, matchedHeaders: [] };

  const firstLine = lines[0];
  const delimiter = firstLine.includes('\t') ? '\t' : ',';
  const headers = splitDelimitedLine(firstLine, delimiter).map((h) => h.toLowerCase());

  const findCol = (patterns: string[]) =>
    headers.findIndex((h) => patterns.some((p) => h.includes(p)));

  const dateCol = findCol(['วันที่', 'date', 'day']);
  const cupsCol = findCol(['จำนวนแก้ว', 'cups', 'qty', 'quantity', 'จำนวน']);
  const grossCol = findCol(['ยอดขาย', 'gross', 'sales', 'subtotal', 'ยอดรวม', 'amount']);
  const promoCol = findCol(['ส่วนลด', 'promo', 'discount']);
  const adCol = findCol(['ค่าแอด', 'โฆษณา', 'grabads', 'ad spend', 'ads', 'ad']);
  const creditCol = findCol(['เครดิต', 'credit']);
  const noteCol = findCol(['หมายเหตุ', 'note', 'remark']);
  const itemCol = findCol(['เมนู', 'item', 'menu', 'product']);

  const matchedHeaders: string[] = [];
  if (dateCol >= 0) matchedHeaders.push('วันที่');
  if (cupsCol >= 0) matchedHeaders.push('จำนวนแก้ว');
  if (grossCol >= 0) matchedHeaders.push('ยอดขาย');
  if (promoCol >= 0) matchedHeaders.push('ส่วนลด');
  if (adCol >= 0) matchedHeaders.push('ค่าแอด');
  if (creditCol >= 0) matchedHeaders.push('เครดิตฟรี');
  if (itemCol >= 0) matchedHeaders.push('ชื่อเมนู');

  if (dateCol < 0 && grossCol < 0 && cupsCol < 0) {
    return { entries: [], skippedRows: lines.length - 1, matchedHeaders };
  }

  const byDate = new Map<string, DailyLogEntry>();
  let skippedRows = 0;

  for (let r = 1; r < lines.length; r += 1) {
    const cols = splitDelimitedLine(lines[r], delimiter);
    const parsedDate =
      dateCol >= 0 ? normalizeDate(cols[dateCol]) : new Date().toISOString().slice(0, 10);
    if (!parsedDate) {
      skippedRows += 1;
      continue;
    }

    const cups = cupsCol >= 0 ? Math.round(parseNumber(cols[cupsCol])) : 0;
    const gross = grossCol >= 0 ? parseNumber(cols[grossCol]) : 0;
    const promo = promoCol >= 0 ? parseNumber(cols[promoCol]) : 0;
    const ad = adCol >= 0 ? parseNumber(cols[adCol]) : 0;
    const credit = creditCol >= 0 ? parseNumber(cols[creditCol]) : 0;
    const note = noteCol >= 0 ? cols[noteCol]?.trim() : '';

    if (cups <= 0 && gross <= 0) {
      skippedRows += 1;
      continue;
    }

    let existing = byDate.get(parsedDate);
    if (!existing) {
      existing = {
        id: `imp_${parsedDate}_${Date.now()}_${r}`,
        date: parsedDate,
        cupsByMenu: {},
        quickCupsTotal: 0,
        grossSalesOverride: 0,
        merchantPromoBaht: 0,
        adSpendBaht: 0,
        adCreditUsedBaht: 0,
        extraWasteBaht: 0,
        note: note || undefined,
      };
      byDate.set(parsedDate, existing);
    }

    if (itemCol >= 0 && cols[itemCol]) {
      const itemName = cols[itemCol].toLowerCase();
      const matchedMenu = menus.find(
        (m) =>
          itemName.includes(m.name.toLowerCase().replace(/\s*\(.*\)/, '')) ||
          m.name.toLowerCase().includes(itemName)
      );
      if (matchedMenu) {
        existing.cupsByMenu[matchedMenu.id] =
          (existing.cupsByMenu[matchedMenu.id] ?? 0) + Math.max(1, cups || 1);
      } else {
        existing.quickCupsTotal = (existing.quickCupsTotal ?? 0) + Math.max(1, cups || 1);
      }
    } else {
      existing.quickCupsTotal = (existing.quickCupsTotal ?? 0) + cups;
    }

    existing.grossSalesOverride = (existing.grossSalesOverride ?? 0) + gross;
    existing.merchantPromoBaht += promo;
    existing.adSpendBaht += ad;
    existing.adCreditUsedBaht += credit;
    if (note && !existing.note) existing.note = note;
  }

  return {
    entries: Array.from(byDate.values()),
    skippedRows,
    matchedHeaders,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeSyncCode(state: AppState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  return SYNC_PREFIX + bytesToBase64Url(bytes);
}

export function decodeSyncCode(raw: string): Partial<AppState> | null {
  try {
    let trimmed = raw.trim();
    const hashIdx = trimmed.indexOf('#sync=');
    if (hashIdx >= 0) {
      trimmed = decodeURIComponent(trimmed.slice(hashIdx + 6));
    }
    if (!trimmed.startsWith(SYNC_PREFIX)) return null;
    const payload = trimmed.slice(SYNC_PREFIX.length);
    const bytes = base64UrlToBytes(payload);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.menus) || !Array.isArray(parsed.ingredients)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
