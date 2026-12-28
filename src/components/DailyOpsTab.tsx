import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileSpreadsheet,
  FileUp,
  Hand,
  ReceiptText,
  ShoppingCart,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  calculateShoppingList,
  evaluateDailyLogs,
  type MenuMetrics,
} from '../lib/calculations';
import {
  buildDailyLogsCsv,
  buildShoppingListCsv,
  buildShoppingListLineText,
  downloadCsv,
} from '../lib/exporters';
import {
  parseGrabMerchantCsv,
  SAMPLE_GRABMERCHANT_CSV,
} from '../lib/importers';
import type {
  DailyLogEntry,
  HiddenCostConfig,
  Ingredient,
  MenuItem,
  PackagingItem,
  StoreSettings,
} from '../types/costing';

interface DailyOpsTabProps {
  menus: MenuItem[];
  ingredients: Ingredient[];
  packaging: PackagingItem[];
  metricsList: MenuMetrics[];
  settings: StoreSettings;
  hiddenCosts: HiddenCostConfig;
  totalCapex: number;
  dailyLogs: DailyLogEntry[];
  onAddDailyLog: (entry: DailyLogEntry) => void;
  onAddDailyLogsBulk: (entries: DailyLogEntry[]) => void;
  onDeleteDailyLog: (id: string) => void;
  onLoadDemoLogs: () => void;
  onClearDailyLogs: () => void;
  onNotify: (msg: string) => void;
}

type SubView = 'pnl' | 'shopping';
type LogPanelMode = 'none' | 'tap_pos' | 'quick_5s' | 'csv_import';

export function DailyOpsTab({
  menus,
  ingredients,
  packaging,
  metricsList,
  settings,
  hiddenCosts,
  totalCapex,
  dailyLogs,
  onAddDailyLog,
  onAddDailyLogsBulk,
  onDeleteDailyLog,
  onLoadDemoLogs,
  onClearDailyLogs,
  onNotify,
}: DailyOpsTabProps) {
  const [subView, setSubView] = useState<SubView>('pnl');
  const [logPanel, setLogPanel] = useState<LogPanelMode>('none');

  // Shared daily entry state
  const [logDate, setLogDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [cupsByMenu, setCupsByMenu] = useState<Record<string, number>>({});
  const [quickCupsTotal, setQuickCupsTotal] = useState<number>(20);
  const [quickGrossSales, setQuickGrossSales] = useState<number>(920);
  const [promoBaht, setPromoBaht] = useState<number>(0);
  const [adSpendBaht, setAdSpendBaht] = useState<number>(0);
  const [adCreditUsedBaht, setAdCreditUsedBaht] = useState<number>(0);
  const [extraWasteBaht, setExtraWasteBaht] = useState<number>(0);
  const [note, setNote] = useState<string>('');

  // CSV Import state
  const [csvPasteText, setCsvPasteText] = useState('');
  const csvFileRef = useRef<HTMLInputElement>(null);

  // Shopping list controls & in-store cart checklist
  const [daysToStock, setDaysToStock] = useState<number>(7);
  const [targetCupsPerDay, setTargetCupsPerDay] = useState<number>(
    hiddenCosts.expectedCupsPerDay
  );
  const [cartChecked, setCartChecked] = useState<Record<string, boolean>>({});

  const activeMenus = useMemo(() => menus.filter((m) => m.active !== false), [menus]);

  const summary = useMemo(
    () => evaluateDailyLogs(dailyLogs, metricsList, settings, hiddenCosts, totalCapex),
    [dailyLogs, metricsList, settings, hiddenCosts, totalCapex]
  );

  const shopping = useMemo(
    () =>
      calculateShoppingList(
        menus,
        ingredients,
        packaging,
        targetCupsPerDay,
        daysToStock,
        hiddenCosts.wastePercent
      ),
    [menus, ingredients, packaging, targetCupsPerDay, daysToStock, hiddenCosts.wastePercent]
  );

  const draftCupsTotal = useMemo(
    () => Object.values(cupsByMenu).reduce((s, v) => s + Math.max(0, v || 0), 0),
    [cupsByMenu]
  );

  const draftAutoGross = useMemo(() => {
    const priceById = new Map(menus.map((m) => [m.id, m.sellingPrice]));
    return Object.entries(cupsByMenu).reduce(
      (s, [id, cnt]) => s + Math.max(0, cnt || 0) * (priceById.get(id) ?? 0),
      0
    );
  }, [cupsByMenu, menus]);

  const resetDraftFields = () => {
    setCupsByMenu({});
    setPromoBaht(0);
    setAdSpendBaht(0);
    setAdCreditUsedBaht(0);
    setExtraWasteBaht(0);
    setNote('');
  };

  const handleSaveTapPos = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftCupsTotal <= 0) {
      onNotify('กรุณากดนับแก้วอย่างน้อย 1 แก้วก่อนบันทึกปิดยอด');
      return;
    }
    onAddDailyLog({
      id: `log_${Date.now()}`,
      date: logDate,
      cupsByMenu: { ...cupsByMenu },
      merchantPromoBaht: Math.max(0, promoBaht || 0),
      adSpendBaht: Math.max(0, adSpendBaht || 0),
      adCreditUsedBaht: Math.max(0, adCreditUsedBaht || 0),
      extraWasteBaht: Math.max(0, extraWasteBaht || 0),
      note: note.trim() || 'บันทึกจากโหมดกดนับหน้าบาร์',
    });
    resetDraftFields();
    setLogPanel('none');
    onNotify(`ปิดยอดขาย ${draftCupsTotal} แก้ว (฿${draftAutoGross.toLocaleString()}) เรียบร้อยแล้ว`);
  };

  const handleSaveQuick5s = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickCupsTotal <= 0 && quickGrossSales <= 0) {
      onNotify('กรุณากรอกจำนวนแก้วหรือยอดขายรวม');
      return;
    }
    onAddDailyLog({
      id: `log_${Date.now()}`,
      date: logDate,
      cupsByMenu: {},
      quickCupsTotal: Math.max(0, quickCupsTotal),
      grossSalesOverride: Math.max(0, quickGrossSales),
      merchantPromoBaht: Math.max(0, promoBaht || 0),
      adSpendBaht: Math.max(0, adSpendBaht || 0),
      adCreditUsedBaht: Math.max(0, adCreditUsedBaht || 0),
      extraWasteBaht: Math.max(0, extraWasteBaht || 0),
      note: note.trim() || 'สรุปยอดด่วน 5 วิ',
    });
    resetDraftFields();
    setLogPanel('none');
    onNotify('บันทึกสรุปยอดประจำวันเรียบร้อยแล้ว');
  };

  const runCsvImport = (text: string) => {
    const parsed = parseGrabMerchantCsv(text, menus);
    if (parsed.entries.length === 0) {
      onNotify('ไม่พบแถวข้อมูลยอดขายที่อ่านได้ — ตรวจสอบหัวคอลัมน์ (วันที่, จำนวนแก้ว, ยอดขาย)');
      return;
    }
    onAddDailyLogsBulk(parsed.entries);
    setCsvPasteText('');
    setLogPanel('none');
    onNotify(`นำเข้ายอดขายสำเร็จ ${parsed.entries.length} วัน!`);
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        runCsvImport(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopyLineShopping = async () => {
    const text = buildShoppingListLineText(shopping);
    try {
      await navigator.clipboard.writeText(text);
      onNotify('คัดลอกใบสั่งซื้อสำหรับส่งเข้า LINE แล้ว');
    } catch {
      onNotify('คัดลอกไม่สำเร็จ — สามารถกดดาวน์โหลดเป็นไฟล์ CSV แทนได้ครับ');
    }
  };

  const handleDownloadShoppingCsv = () => {
    const csv = buildShoppingListCsv(shopping);
    downloadCsv(
      csv,
      `makro-shopping-list-${daysToStock}d-${new Date().toISOString().slice(0, 10)}.csv`
    );
    onNotify('ดาวน์โหลดใบสั่งซื้อ CSV (Excel ภาษาไทย) แล้ว');
  };

  const handleDownloadPnlCsv = () => {
    const csv = buildDailyLogsCsv(summary);
    downloadCsv(csv, `grabfood-daily-pnl-${new Date().toISOString().slice(0, 10)}.csv`);
    onNotify('ดาวน์โหลดบัญชีรายวัน CSV (Excel ภาษาไทย) แล้ว');
  };

  const totalShopItems = shopping.ingredientLines.length + shopping.packagingLines.length;
  const checkedShopCount = [...shopping.ingredientLines, ...shopping.packagingLines].filter(
    (l) => cartChecked[l.id]
  ).length;

  return (
    <div className="space-y-5">
      {/* Segmented Sub-Tab Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="inline-flex w-full rounded-xl bg-slate-100 p-1 sm:w-auto">
          <button
            type="button"
            onClick={() => setSubView('pnl')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition sm:flex-initial ${
              subView === 'pnl'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ReceiptText className="h-4 w-4" />
            <span>บันทึกขายจริง (Daily P&amp;L)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('shopping')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition sm:flex-initial ${
              subView === 'shopping'
                ? 'bg-white text-indigo-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            <span>ใบสั่งซื้อ Makro</span>
          </button>
        </div>

        <p className="hidden text-xs text-slate-500 lg:block">
          {subView === 'pnl'
            ? 'เลือกจดแบบกดนับ +1 หน้าบาร์, สรุปยอด 5 วิ หรือนำเข้าไฟล์ CSV จาก GrabMerchant ได้เลย'
            : 'คำนวณจำนวนแพ็กที่ต้องซื้อเฉพาะเมนูที่เปิดขายจริง — ติ๊กหยิบใส่รถเข็นขณะเดินซื้อได้'}
        </p>
      </div>

      {/* ================= SUB-VIEW 1: DAILY P&L TRACKER ================= */}
      {subView === 'pnl' && (
        <div className="space-y-5">
          {/* 4 Summary KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 tabular-nums">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="text-[11px] text-slate-500">ยอดขายจริง ({summary.totalDays} วัน)</div>
              <div className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                ฿{Math.round(summary.totalGrossSales).toLocaleString()}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {summary.totalCups.toLocaleString()} แก้ว · เข้าบัญชี ฿
                {Math.round(summary.totalNetGrabPayout).toLocaleString()}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="text-[11px] text-slate-500">กำไรเงินสดสุทธิสะสม</div>
              <div
                className={`mt-1 text-xl font-bold sm:text-2xl ${
                  summary.totalNetCashProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {summary.totalNetCashProfit >= 0 ? '+' : ''}฿
                {Math.round(summary.totalNetCashProfit).toLocaleString()}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                เฉลี่ย {summary.avgProfitPerCup >= 0 ? '+' : ''}
                {summary.avgProfitPerCup.toFixed(2)} ฿/แก้ว
              </div>
            </div>

            <div
              className={`rounded-2xl border p-4 shadow-xs ${
                summary.avgAdPctOfSales > 10
                  ? 'border-rose-300 bg-rose-50/70'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-slate-600">
                <span>% แอดต่อยอดขาย</span>
                {summary.avgAdPctOfSales > 10 && (
                  <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    เกิน 10%
                  </span>
                )}
              </div>
              <div
                className={`mt-1 text-xl font-bold sm:text-2xl ${
                  summary.avgAdPctOfSales > 10 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {summary.avgAdPctOfSales.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                สด ฿{Math.round(summary.totalCashAdSpend).toLocaleString()} · ฟรี ฿
                {Math.round(summary.totalCreditUsed).toLocaleString()}
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-xs">
              <div className="flex items-center justify-between text-[11px] text-indigo-900">
                <span className="font-semibold">คืนทุนอุปกรณ์จริง</span>
                <span className="font-bold">
                  {Math.min(999, Math.round(summary.capexRecoveredPct))}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${Math.min(100, summary.capexRecoveredPct)}%` }}
                />
              </div>
              <div className="mt-2 text-[11px] text-indigo-800">
                {summary.capexRemaining <= 0
                  ? '✓ คืนทุนครบแล้ว!'
                  : `เหลือ ฿${Math.round(summary.capexRemaining).toLocaleString()}`}
              </div>
            </div>
          </div>

          {/* 3-Mode Logging Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLogPanel(logPanel === 'tap_pos' ? 'none' : 'tap_pos')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-xs transition ${
                  logPanel === 'tap_pos'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                <Hand className="h-4 w-4" />
                กดนับแก้วหน้าบาร์ (+1)
              </button>
              <button
                type="button"
                onClick={() => setLogPanel(logPanel === 'quick_5s' ? 'none' : 'quick_5s')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  logPanel === 'quick_5s'
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                สรุปยอดไว 5 วิ
              </button>
              <button
                type="button"
                onClick={() => setLogPanel(logPanel === 'csv_import' ? 'none' : 'csv_import')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  logPanel === 'csv_import'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <FileUp className="h-3.5 w-3.5" />
                นำเข้า GrabMerchant CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  onLoadDemoLogs();
                  onNotify('โหลดข้อมูลตัวอย่าง 7 วัน (Demo) เรียบร้อยแล้ว');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                ตัวอย่าง 7 วัน
              </button>
            </div>

            <div className="flex items-center gap-2">
              {dailyLogs.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadPnlCsv}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearDailyLogs();
                      onNotify('ล้างรายการบันทึกขายจริงแล้ว');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    ล้าง
                  </button>
                </>
              )}
            </div>
          </div>

          {/* PANEL 1: Quick-Tap Bar POS Counter (+1) */}
          {logPanel === 'tap_pos' && (
            <form
              onSubmit={handleSaveTapPos}
              className="space-y-4 rounded-2xl border-2 border-emerald-300 bg-emerald-50/40 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    โหมดกดนับแก้วหน้าบาร์ (+1) — แตะทุกครั้งที่ชงเสร็จแล้วกดปิดยอดตอนเย็น
                  </h3>
                  <p className="text-xs text-slate-500">
                    แสดงเฉพาะเมนูที่เปิดขายอยู่ ({activeMenus.length} เมนู)
                  </p>
                </div>
                <div className="rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 shadow-2xs tabular-nums">
                  นับได้ {draftCupsTotal} แก้ว · ฿{draftAutoGross.toLocaleString()}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {activeMenus.map((m) => {
                  const qty = cupsByMenu[m.id] ?? 0;
                  return (
                    <div
                      key={`pos-${m.id}`}
                      className={`flex flex-col justify-between rounded-xl border p-3 transition ${
                        qty > 0
                          ? 'border-emerald-500 bg-emerald-50 shadow-xs'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-xs font-bold text-slate-900">{m.name}</span>
                        <span className="shrink-0 text-[11px] font-semibold text-slate-500 tabular-nums">
                          {m.sellingPrice}฿
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setCupsByMenu((prev) => ({
                              ...prev,
                              [m.id]: Math.max(0, (prev[m.id] ?? 0) - 1),
                            }))
                          }
                          className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-base font-bold text-slate-600 active:scale-95"
                        >
                          -
                        </button>
                        <span className="text-lg font-extrabold text-emerald-800 tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCupsByMenu((prev) => ({
                              ...prev,
                              [m.id]: (prev[m.id] ?? 0) + 1,
                            }))
                          }
                          className="h-9 flex-1 rounded-lg bg-emerald-600 text-sm font-bold text-white shadow-xs hover:bg-emerald-700 active:scale-95"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-5">
                <label>
                  <span className="font-semibold text-slate-700">วันที่</span>
                  <input
                    type="date"
                    required
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">ส่วนลดร้านออก (฿)</span>
                  <input
                    type="number"
                    min={0}
                    value={promoBaht}
                    onChange={(e) => setPromoBaht(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">ค่าแอดรวม (฿)</span>
                  <input
                    type="number"
                    min={0}
                    value={adSpendBaht}
                    onChange={(e) => setAdSpendBaht(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">หักเครดิตฟรี (฿)</span>
                  <input
                    type="number"
                    min={0}
                    value={adCreditUsedBaht}
                    onChange={(e) => setAdCreditUsedBaht(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">ของเสียเพิ่ม (฿)</span>
                  <input
                    type="number"
                    min={0}
                    value={extraWasteBaht}
                    onChange={(e) => setExtraWasteBaht(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 tabular-nums"
                  />
                </label>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLogPanel('none')}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  ปิด
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                >
                  บันทึกปิดยอดวันนี้ ({draftCupsTotal} แก้ว)
                </button>
              </div>
            </form>
          )}

          {/* PANEL 2: 5-Second Quick Daily Summary */}
          {logPanel === 'quick_5s' && (
            <form
              onSubmit={handleSaveQuick5s}
              className="space-y-4 rounded-2xl border-2 border-indigo-300 bg-indigo-50/40 p-4 sm:p-5 text-xs"
            >
              <div>
                <h3 className="text-sm font-bold text-indigo-950">
                  สรุปยอดไวใน 5 วินาที (ไม่ต้องแยกทีละเมนู)
                </h3>
                <p className="text-xs text-slate-600">
                  กรอกแค่จำนวนแก้วรวม + ยอดขายหน้าแอป Grab + ค่าแอด ระบบคำนวณต้นทุนเฉลี่ยตาม Sales Mix ให้ทันที
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <label>
                  <span className="font-semibold text-slate-700">วันที่</span>
                  <input
                    type="date"
                    required
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">จำนวนแก้วรวม *</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={quickCupsTotal}
                    onChange={(e) => setQuickCupsTotal(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">ยอดขายรวม Grab (฿) *</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={quickGrossSales}
                    onChange={(e) => setQuickGrossSales(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">ส่วนลดร้านออก (฿)</span>
                  <input
                    type="number"
                    min={0}
                    value={promoBaht}
                    onChange={(e) => setPromoBaht(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">ค่าแอดรวม (฿)</span>
                  <input
                    type="number"
                    min={0}
                    value={adSpendBaht}
                    onChange={(e) => setAdSpendBaht(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">เครดิตฟรีใช้ (฿)</span>
                  <input
                    type="number"
                    min={0}
                    value={adCreditUsedBaht}
                    onChange={(e) => setAdCreditUsedBaht(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 tabular-nums"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="หมายเหตุ (ไม่บังคับ)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="min-w-[180px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() => setLogPanel('none')}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-600"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white hover:bg-indigo-700"
                >
                  บันทึกทันที
                </button>
              </div>
            </form>
          )}

          {/* PANEL 3: GrabMerchant CSV / Excel Paste Importer */}
          {logPanel === 'csv_import' && (
            <div className="space-y-3 rounded-2xl border-2 border-slate-300 bg-slate-50 p-4 sm:p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    นำเข้าไฟล์รายงานยอดขาย GrabMerchant / Excel (CSV หรือก๊อปวาง)
                  </h3>
                  <p className="text-xs text-slate-500">
                    รองรับทั้งภาษาไทยและอังกฤษ (วันที่, จำนวนแก้ว, ยอดขาย, ส่วนลด, ค่าแอด, เครดิตฟรี)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => csvFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 font-bold text-white hover:bg-slate-800"
                  >
                    <FileUp className="h-3.5 w-3.5" />
                    เลือกไฟล์ .CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => runCsvImport(SAMPLE_GRABMERCHANT_CSV)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    ลองนำเข้าตัวอย่าง 3 วัน
                  </button>
                  <input
                    ref={csvFileRef}
                    type="file"
                    accept=".csv,.tsv,.txt,text/csv"
                    onChange={handleCsvFileChange}
                    className="hidden"
                  />
                </div>
              </div>

              <textarea
                rows={4}
                placeholder="หรือก๊อปปี้ตารางจาก Excel / Google Sheets มาวางตรงนี้ (บรรทัดแรกเป็นหัวตาราง เช่น วันที่,จำนวนแก้ว,ยอดขาย,ส่วนลด,ค่าแอด)"
                value={csvPasteText}
                onChange={(e) => setCsvPasteText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-[11px] focus:border-emerald-500 focus:outline-none"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLogPanel('none')}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-600"
                >
                  ปิด
                </button>
                <button
                  type="button"
                  disabled={!csvPasteText.trim()}
                  onClick={() => runCsvImport(csvPasteText)}
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  นำเข้าข้อมูลที่วางไว้
                </button>
              </div>
            </div>
          )}

          {/* Daily P&L History — Empty / Mobile Cards / Desktop Table */}
          {summary.rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
              <ClipboardCheck className="h-10 w-10 text-slate-300" />
              <h3 className="mt-3 text-sm font-bold text-slate-800">
                ยังไม่มีรายการบันทึกยอดขายจริง
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                เลือกวิธีจดที่ถนัดด้านบนได้เลย: <strong>กดนับ +1 หน้าบาร์</strong>,{' '}
                <strong>สรุปยอดไว 5 วิ</strong>, หรือ <strong>นำเข้าไฟล์ GrabMerchant CSV</strong>
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Daily P&L Cards (< 768px) */}
              <div className="space-y-2.5 md:hidden">
                {summary.rows.map((row) => (
                  <div
                    key={`mob-log-${row.entry.id}`}
                    className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs shadow-xs tabular-nums"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900">{row.entry.date}</div>
                        <div className="text-[11px] text-slate-500">
                          {row.totalCups} แก้ว · ขาย ฿{row.grossSales.toFixed(0)} · เข้าสุทธิ ฿
                          {row.netGrabPayout.toFixed(0)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            row.isAdOverLimit
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          แอด {row.adPctOfSales.toFixed(1)}%
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteDailyLog(row.entry.id)}
                          className="rounded p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                      <span className="text-[11px] text-slate-500">
                        {row.entry.note ?? 'กำไรสุทธิวันนั้น'}
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          row.netCashProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {row.netCashProfit >= 0 ? '+' : ''}
                        {row.netCashProfit.toFixed(2)} ฿
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Daily P&L Table (>= 768px) */}
              <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] border-collapse text-left text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="px-4 py-3">วันที่</th>
                        <th className="px-3 py-3 text-center">แก้ว</th>
                        <th className="px-3 py-3 text-right">ยอดขาย (฿)</th>
                        <th className="px-3 py-3 text-right">เงินเข้าสุทธิ (฿)</th>
                        <th className="px-3 py-3 text-right">ต้นทุนแก้ว (฿)</th>
                        <th className="px-3 py-3 text-right">ค่าแอด (จ่ายสด)</th>
                        <th className="px-3 py-3 text-center">% แอด/ยอดขาย</th>
                        <th className="px-3 py-3 text-right">กำไรสุทธิวันนั้น</th>
                        <th className="px-3 py-3 text-right">กำไรสะสม</th>
                        <th className="w-10 px-2 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {summary.rows.map((row) => (
                        <tr key={row.entry.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{row.entry.date}</div>
                            {row.entry.note && (
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                {row.entry.note}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 text-center font-semibold text-slate-800">
                            {row.totalCups}
                          </td>
                          <td className="px-3 py-3 text-right text-slate-700">
                            {row.grossSales.toFixed(0)}
                          </td>
                          <td className="px-3 py-3 text-right font-medium text-slate-800">
                            {row.netGrabPayout.toFixed(2)}
                          </td>
                          <td className="px-3 py-3 text-right text-slate-600">
                            -{row.cogsBaht.toFixed(2)}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <div className="font-semibold text-amber-700">
                              {row.cashAdSpend.toFixed(0)} ฿
                            </div>
                            {row.creditUsed > 0 && (
                              <div className="text-[10px] text-indigo-600">
                                (เครดิตฟรี {row.creditUsed.toFixed(0)}฿)
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                row.isAdOverLimit
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {row.isAdOverLimit && <AlertTriangle className="h-3 w-3" />}
                              {row.adPctOfSales.toFixed(1)}%
                            </span>
                          </td>
                          <td
                            className={`px-3 py-3 text-right font-bold ${
                              row.netCashProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {row.netCashProfit >= 0 ? '+' : ''}
                            {row.netCashProfit.toFixed(2)}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-slate-900">
                            {row.cumulativeProfit >= 0 ? '+' : ''}
                            {row.cumulativeProfit.toFixed(0)}
                          </td>
                          <td className="px-2 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteDailyLog(row.entry.id)}
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="ลบรายการนี้"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================= SUB-VIEW 2: MAKRO SHOPPING LIST ================= */}
      {subView === 'shopping' && (
        <div className="space-y-5">
          {/* Controls & Actions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <span className="block font-semibold text-slate-600">จำนวนวันสต็อกของ</span>
                  <div className="mt-1.5 flex gap-1.5">
                    {[3, 7, 14, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDaysToStock(d)}
                        className={`rounded-lg px-3 py-1.5 font-bold transition ${
                          daysToStock === d
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {d} วัน
                      </button>
                    ))}
                  </div>
                </div>

                <label>
                  <span className="block font-semibold text-slate-600">เป้ายอดขาย/วัน (แก้ว)</span>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={targetCupsPerDay}
                    onChange={(e) =>
                      setTargetCupsPerDay(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="mt-1.5 w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center font-bold tabular-nums focus:border-indigo-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLineShopping}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                >
                  <Copy className="h-4 w-4" />
                  คัดลอกส่งเข้า LINE
                </button>
                <button
                  type="button"
                  onClick={handleDownloadShoppingCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
                  ดาวน์โหลด CSV
                </button>
              </div>
            </div>

            {/* 3 Summary Boxes + Cart Progress */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 tabular-nums">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="text-[11px] text-slate-500">
                  ปริมาณเป้าหมาย ({shopping.daysToStock} วัน · Waste {shopping.wastePercent}%)
                </div>
                <div className="mt-1 text-xl font-bold text-slate-900">
                  {shopping.totalCups.toLocaleString()} แก้ว
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold">
                  หยิบใส่รถเข็นแล้ว {checkedShopCount}/{totalShopItems} รายการ
                </div>
              </div>

              <div className="rounded-xl bg-indigo-50/70 p-3.5">
                <div className="text-[11px] text-indigo-800">
                  งบเงินสดต้องพกไปซื้อ (ปัดเต็มแพ็ก)
                </div>
                <div className="mt-1 text-xl font-bold text-indigo-900">
                  ฿{Math.round(shopping.totalCashNeeded).toLocaleString()}
                </div>
                <div className="text-[11px] text-indigo-700">
                  วัตถุดิบ ฿{Math.round(shopping.totalIngredientCash).toLocaleString()} + แพ็กเกจ ฿
                  {Math.round(shopping.totalPackagingCash).toLocaleString()}
                </div>
              </div>

              <div className="rounded-xl bg-emerald-50/70 p-3.5">
                <div className="text-[11px] text-emerald-800">
                  มูลค่าของที่ใช้จริงใน {shopping.daysToStock} วัน
                </div>
                <div className="mt-1 text-xl font-bold text-emerald-800">
                  ฿{Math.round(shopping.totalUsageValue).toLocaleString()}
                </div>
                <div className="text-[11px] text-emerald-700">
                  เหลือเป็นสต็อกต่อรอบหน้า ~฿
                  {Math.max(
                    0,
                    Math.round(shopping.totalCashNeeded - shopping.totalUsageValue)
                  ).toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Shopping Checklist Cards (< 768px — tap to check off while walking Makro!) */}
          <div className="space-y-2 md:hidden">
            {[...shopping.ingredientLines, ...shopping.packagingLines].map((line) => {
              const checked = Boolean(cartChecked[line.id]);
              return (
                <button
                  key={`mob-shop-${line.id}`}
                  type="button"
                  onClick={() =>
                    setCartChecked((prev) => ({ ...prev, [line.id]: !prev[line.id] }))
                  }
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left text-xs transition ${
                    checked
                      ? 'border-emerald-300 bg-emerald-50/60 opacity-70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${
                        checked ? 'text-emerald-600' : 'text-slate-300'
                      }`}
                    />
                    <div className="min-w-0">
                      <div
                        className={`truncate font-bold ${
                          checked ? 'text-emerald-900 line-through' : 'text-slate-900'
                        }`}
                      >
                        {line.name}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        ใช้ {line.requiredDisplay} · {line.packDescription}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <div className="rounded-lg bg-indigo-100 px-2 py-0.5 text-xs font-extrabold text-indigo-900">
                      {line.packsToBuy} แพ็ก
                    </div>
                    <div className="mt-0.5 text-[11px] font-bold text-slate-700">
                      ฿{Math.round(line.cashToBuy).toLocaleString()}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop Tables (>= 768px) */}
          <div className="hidden space-y-5 md:block">
            {/* Ingredient Shopping Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="mb-3 text-sm font-bold text-slate-900">
                1. รายการวัตถุดิบที่ต้องซื้อ ({shopping.ingredientLines.length} รายการ)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="w-10 px-2 py-2.5 text-center">หยิบ</th>
                      <th className="px-3 py-2.5">วัตถุดิบ</th>
                      <th className="px-3 py-2.5 text-right">ปริมาณใช้รวม (+Waste)</th>
                      <th className="px-3 py-2.5 text-right">ขนาด/ราคาต่อแพ็ก</th>
                      <th className="px-3 py-2.5 text-center">ต้องซื้อ (แพ็ก/ถุง)</th>
                      <th className="px-3 py-2.5 text-right">งบจ่ายจริง (฿)</th>
                      <th className="px-3 py-2.5 text-right">ใช้จริงในงวด (฿)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shopping.ingredientLines.map((line) => {
                      const checked = Boolean(cartChecked[line.id]);
                      return (
                        <tr
                          key={line.id}
                          className={`hover:bg-slate-50/70 ${checked ? 'bg-emerald-50/40 opacity-65' : ''}`}
                        >
                          <td className="px-2 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setCartChecked((prev) => ({ ...prev, [line.id]: !prev[line.id] }))
                              }
                              className="h-4 w-4 accent-emerald-600"
                            />
                          </td>
                          <td
                            className={`px-3 py-2.5 font-semibold text-slate-900 ${
                              checked ? 'line-through' : ''
                            }`}
                          >
                            {line.name}
                            {line.isEstimated && (
                              <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                                ประมาณการ
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-600">
                            {line.requiredDisplay}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-500">
                            {line.packDescription}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="inline-block rounded-lg bg-indigo-100 px-2.5 py-0.5 font-bold text-indigo-900">
                              {line.packsToBuy}
                            </span>
                            <span className="ml-1 text-[10px] text-slate-400">
                              ({line.exactPacks.toFixed(1)})
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                            ฿{Math.round(line.cashToBuy).toLocaleString()}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-500">
                            ฿{Math.round(line.usageValue).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Packaging Shopping Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="mb-3 text-sm font-bold text-slate-900">
                2. รายการแพ็กเกจจิ้ง &amp; น้ำแข็ง ({shopping.packagingLines.length} รายการที่เปิดใช้)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="w-10 px-2 py-2.5 text-center">หยิบ</th>
                      <th className="px-3 py-2.5">รายการ</th>
                      <th className="px-3 py-2.5 text-right">จำนวนใช้รวม (+Waste)</th>
                      <th className="px-3 py-2.5 text-right">ขนาด/ราคาต่อแพ็ก</th>
                      <th className="px-3 py-2.5 text-center">ต้องซื้อ (แพ็ก)</th>
                      <th className="px-3 py-2.5 text-right">งบจ่ายจริง (฿)</th>
                      <th className="px-3 py-2.5 text-right">ใช้จริงในงวด (฿)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shopping.packagingLines.map((line) => {
                      const checked = Boolean(cartChecked[line.id]);
                      return (
                        <tr
                          key={line.id}
                          className={`hover:bg-slate-50/70 ${checked ? 'bg-emerald-50/40 opacity-65' : ''}`}
                        >
                          <td className="px-2 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setCartChecked((prev) => ({ ...prev, [line.id]: !prev[line.id] }))
                              }
                              className="h-4 w-4 accent-emerald-600"
                            />
                          </td>
                          <td
                            className={`px-3 py-2.5 font-semibold text-slate-900 ${
                              checked ? 'line-through' : ''
                            }`}
                          >
                            {line.name}
                            {line.isEstimated && (
                              <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                                ประมาณการ
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-600">
                            {line.requiredDisplay}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-500">
                            {line.packDescription}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="inline-block rounded-lg bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-900">
                              {line.packsToBuy}
                            </span>
                            <span className="ml-1 text-[10px] text-slate-400">
                              ({line.exactPacks.toFixed(1)})
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                            ฿{Math.round(line.cashToBuy).toLocaleString()}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-500">
                            ฿{Math.round(line.usageValue).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
