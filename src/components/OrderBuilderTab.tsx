import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Coffee,
  Minus,
  Plus,
  Receipt,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CUP_SIZE_STYLES,
  getMenuMainGroup,
  MENU_MAIN_GROUPS,
} from '../data/categories';
import { getMenuImageUrl } from '../data/menuImages';
import { DELIVERY_PLATFORMS } from '../data/platforms';
import {
  calculateOrderSummary,
  getMenuSellingPrice,
  type MenuMetrics,
} from '../lib/calculations';
import type {
  CashReturnEntry,
  DeliveryPlatform,
  HiddenCostConfig,
  Ingredient,
  MenuItem,
  MenuMainGroup,
  PackagingItem,
  StoreSettings,
} from '../types/costing';

type OrderChannel = DeliveryPlatform | 'offline';
type DiscountMode = 'none' | 'percent' | 'baht';

interface OrderBuilderTabProps {
  menus: MenuItem[];
  metricsList: MenuMetrics[];
  ingredients: Ingredient[];
  packaging: PackagingItem[];
  settings: StoreSettings;
  hiddenCosts: HiddenCostConfig;
  cashReturns: CashReturnEntry[];
  isReadOnly: boolean;
  onAddCashReturn: (entry: CashReturnEntry) => void;
  onDeleteCashReturn: (id: string) => void;
  onOpenPreviewImage: (img: { src: string; name: string }) => void;
  onGoToPendingCosts: () => void;
  onGoToCapex: () => void;
}

const CHANNEL_OPTIONS: {
  id: OrderChannel;
  label: string;
  sub: string;
  activeClass: string;
}[] = [
  {
    id: 'grab',
    label: 'GrabFood',
    sub: 'หัก 32.1%',
    activeClass: 'border-emerald-600 bg-emerald-600 text-white shadow-xs',
  },
  {
    id: 'lineman',
    label: 'LINE MAN',
    sub: 'หัก 32.1%',
    activeClass: 'border-teal-600 bg-teal-600 text-white shadow-xs',
  },
  {
    id: 'shopeefood',
    label: 'ShopeeFood',
    sub: 'หัก 34.24%',
    activeClass: 'border-orange-500 bg-orange-500 text-white shadow-xs',
  },
  {
    id: 'offline',
    label: 'หน้าร้าน',
    sub: 'หัก 0%',
    activeClass: 'border-slate-900 bg-slate-900 text-white shadow-xs',
  },
];

function formatRecipeUnit(unit: string, isFood: boolean): string {
  if (unit === 'tbsp') return 'ชต.';
  if (unit === 'ml') return 'มล.';
  if (unit === 'piece') return isFood ? 'ชิ้น/แผ่น' : 'ตัก';
  return 'ก.';
}

export function OrderBuilderTab({
  menus,
  metricsList,
  ingredients,
  packaging,
  settings,
  hiddenCosts,
  cashReturns,
  isReadOnly,
  onAddCashReturn,
  onDeleteCashReturn,
  onOpenPreviewImage,
  onGoToPendingCosts,
  onGoToCapex,
}: OrderBuilderTabProps) {
  const [channel, setChannel] = useState<OrderChannel>(settings.platform ?? 'grab');
  const [groupFilter, setGroupFilter] = useState<MenuMainGroup>('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartAddOns, setCartAddOns] = useState<Record<string, Record<string, number>>>({});

  // Order promo / ad controls
  const [discountMode, setDiscountMode] = useState<DiscountMode>('none');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [adCostBaht, setAdCostBaht] = useState<number>(0);
  const [includeHidden, setIncludeHidden] = useState<boolean>(
    hiddenCosts.includeHiddenCosts
  );

  // Collapsible kitchen prep sheet
  const [showPrepSheet, setShowPrepSheet] = useState<boolean>(false);

  // Save to CashReturn form state
  const todayStr = new Date().toISOString().slice(0, 10);
  const [saveDate, setSaveDate] = useState<string>(todayStr);
  const [customPayoutStr, setCustomPayoutStr] = useState<string>('');
  const [customNoteStr, setCustomNoteStr] = useState<string>('');
  const [payoutTouched, setPayoutTouched] = useState<boolean>(false);
  const [noteTouched, setNoteTouched] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setIncludeHidden(hiddenCosts.includeHiddenCosts);
  }, [hiddenCosts.includeHiddenCosts]);

  const activeMenus = useMemo(
    () => menus.filter((m) => m.active !== false),
    [menus]
  );

  const metricsMap = useMemo(
    () => new Map(metricsList.map((m) => [m.menu.id, m])),
    [metricsList]
  );

  const menuMap = useMemo(
    () => new Map(menus.map((m) => [m.id, m])),
    [menus]
  );

  const groupCounts = useMemo(() => {
    const counts: Record<MenuMainGroup, number> = {
      all: activeMenus.length,
      drink: 0,
      fried: 0,
      other: 0,
    };
    for (const m of activeMenus) {
      counts[getMenuMainGroup(m.category)] += 1;
    }
    return counts;
  }, [activeMenus]);

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeMenus.filter((m) => {
      if (groupFilter !== 'all' && getMenuMainGroup(m.category) !== groupFilter) {
        return false;
      }
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activeMenus, groupFilter, search]);

  const orderLines = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([menuId, quantity]) => ({
          menuId,
          quantity,
          addOnCounts: cartAddOns[menuId],
        })),
    [cart, cartAddOns]
  );

  const summary = useMemo(
    () =>
      calculateOrderSummary(
        {
          lines: orderLines,
          platform: channel,
          discountMode,
          discountValue,
          merchantSharePct: 100,
          adCostBaht,
          includeHiddenCosts: includeHidden,
        },
        menus,
        ingredients,
        packaging,
        settings,
        hiddenCosts
      ),
    [
      orderLines,
      channel,
      discountMode,
      discountValue,
      adCostBaht,
      includeHidden,
      menus,
      ingredients,
      packaging,
      settings,
      hiddenCosts,
    ]
  );

  const autoSummaryNote = useMemo(() => {
    if (summary.items.length === 0) return '';
    const itemText = summary.items
      .map((it) => {
        const aoText =
          it.selectedAddOns.length > 0
            ? ` (+${it.selectedAddOns.map((a) => `${a.name} ×${a.count}`).join(', ')})`
            : '';
        return `${it.menuName} ×${it.quantity}${aoText}`;
      })
      .join(', ');
    const profitSign = summary.netProfit >= 0 ? '+' : '';
    const extras: string[] = [];
    if (summary.merchantDiscountBaht > 0) {
      extras.push(`ลด ${summary.merchantDiscountBaht.toFixed(0)}บ.`);
    }
    if (summary.adCostBaht > 0) {
      extras.push(`แอด ${summary.adCostBaht.toFixed(2).replace(/\.00$/, '')}บ.`);
    }
    const extraSuffix = extras.length > 0 ? ` · ${extras.join(' ')}` : '';
    return `${itemText} (กำไร ${profitSign}${summary.netProfit.toFixed(2)} บ.${extraSuffix})`;
  }, [summary]);

  const effectivePayoutToSave = useMemo(() => {
    if (payoutTouched && customPayoutStr.trim() !== '') {
      return Math.max(0, Number(customPayoutStr) || 0);
    }
    return Math.max(0, Number(summary.netPayoutToBank.toFixed(2)));
  }, [payoutTouched, customPayoutStr, summary.netPayoutToBank]);

  const effectiveNoteToSave = noteTouched ? customNoteStr : autoSummaryNote;

  const setQty = (menuId: string, nextQty: number) => {
    setSavedNotice(null);
    setPayoutTouched(false);
    setCart((prev) => {
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[menuId];
        return copy;
      }
      return { ...prev, [menuId]: nextQty };
    });
    if (nextQty <= 0) {
      setCartAddOns((prev) => {
        if (!prev[menuId]) return prev;
        const copy = { ...prev };
        delete copy[menuId];
        return copy;
      });
    }
  };

  const adjustAddOn = (menuId: string, addOnId: string, delta: number) => {
    setSavedNotice(null);
    setPayoutTouched(false);
    setCartAddOns((prev) => {
      const currentMap = prev[menuId] ?? {};
      const nextCount = Math.max(0, (currentMap[addOnId] ?? 0) + delta);
      const nextMap = { ...currentMap };
      if (nextCount <= 0) {
        delete nextMap[addOnId];
      } else {
        nextMap[addOnId] = nextCount;
      }
      return { ...prev, [menuId]: nextMap };
    });
  };

  const increment = (menuId: string) => {
    setQty(menuId, (cart[menuId] ?? 0) + 1);
  };

  const decrement = (menuId: string) => {
    setQty(menuId, (cart[menuId] ?? 0) - 1);
  };

  const clearOrder = () => {
    setCart({});
    setCartAddOns({});
    setDiscountMode('none');
    setDiscountValue(0);
    setAdCostBaht(0);
    setPayoutTouched(false);
    setCustomPayoutStr('');
    setNoteTouched(false);
    setCustomNoteStr('');
    setShowPrepSheet(false);
  };

  const handleSaveOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || summary.totalUnits === 0) return;

    const notePrefix =
      summary.netPayoutToBank < 0
        ? `[ยอดโอนติดลบ ${summary.netPayoutToBank.toFixed(2)} บ.] `
        : '';

    onAddCashReturn({
      id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date: saveDate || todayStr,
      platform: channel,
      ordersCount: 1,
      netReceivedBaht: effectivePayoutToSave,
      restockCostBaht: Number(summary.totalShopCost.toFixed(2)),
      note: `${notePrefix}${effectiveNoteToSave.trim()}`.trim() || undefined,
    });

    const savedText =
      summary.netPayoutToBank < 0
        ? `บันทึกออเดอร์แล้ว (ยอดเงินเข้า 0 บ. เนื่องจากติดลบ ${summary.netPayoutToBank.toFixed(2)} บ.)`
        : `บันทึกออเดอร์เข้ายอดเงินจริงแล้ว! (+${effectivePayoutToSave.toFixed(2)} บ.)`;

    clearOrder();
    setSavedNotice(savedText);
  };

  const recentCashReturns = useMemo(
    () => [...cashReturns].reverse().slice(0, 8),
    [cashReturns]
  );

  const channelMeta =
    channel === 'offline' ? null : DELIVERY_PLATFORMS[channel];

  return (
    <div className="space-y-5">
      {/* Top Banner + 4-Channel Selector */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-2xs">
              <Receipt className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-black tracking-tight text-slate-950 sm:text-xl">
                จัดบิลออเดอร์ &amp; คิดกำไรทั้งบิล
              </h2>
              <p className="text-xs font-semibold text-slate-600">
                แตะเลือกเมนูที่ลูกค้าสั่ง → ดูยอดเงินเข้าบัญชี + กำไรสุทธิหลังหัก GP, โปร, ค่าแอด → กดบันทึกเข้าหน้าทุนจมได้เลย
              </p>
            </div>
          </div>
          {summary.totalUnits > 0 && (
            <span className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-black text-white tabular-nums sm:text-sm">
              ในบิล {summary.totalUnits} รายการ · {summary.grossSales.toLocaleString()} บ.
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CHANNEL_OPTIONS.map((ch) => {
            const isSelected = channel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setChannel(ch.id);
                  setPayoutTouched(false);
                }}
                className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                  isSelected
                    ? ch.activeClass
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <div className="text-sm font-black">{ch.label}</div>
                <div
                  className={`text-xs font-bold ${
                    isSelected ? 'text-white/90' : 'text-slate-500'
                  }`}
                >
                  {ch.sub}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {savedNotice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950 shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{savedNotice}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoToCapex}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white hover:bg-emerald-700"
            >
              ดูหน้าทุนจม &amp; คืนทุน
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSavedNotice(null)}
              aria-label="ปิดแจ้งเตือน"
              className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN: Visual Menu Picker */}
        <section className="space-y-3 lg:col-span-7">
          {/* Category Filter + Search */}
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {MENU_MAIN_GROUPS.map((grp) => {
                const active = groupFilter === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setGroupFilter(grp.id)}
                    className={`flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? grp.activeClass
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{grp.emoji}</span>
                    <span>{grp.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      {groupCounts[grp.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาเมนู เช่น ชาไทย, เกี๊ยวทอด, ฟรายส์..."
                aria-label="ค้นหาเมนูเพื่อเพิ่มลงบิล"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-9 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="ล้างคำค้นหา"
                  className="absolute right-2 rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Menu Grid */}
          {filteredMenus.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-semibold text-slate-500">
              ไม่พบเมนูที่เปิดขายอยู่ในหมวดนี้
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {filteredMenus.map((menu) => {
                const qty = cart[menu.id] ?? 0;
                const img = getMenuImageUrl(menu);
                const isFried = menu.category === 'fried';
                const isBakery = menu.category === 'other';
                const cupSize = menu.cupSize ?? '20oz';
                const cupStyle = CUP_SIZE_STYLES[cupSize];
                const unitPrice =
                  channel === 'offline'
                    ? menu.sellingPrice
                    : getMenuSellingPrice(menu, channel);

                return (
                  <div
                    key={menu.id}
                    className={`flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-white transition ${
                      qty > 0
                        ? 'border-emerald-500 bg-emerald-50/30 shadow-sm'
                        : 'border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => increment(menu.id)}
                      className="group block w-full text-left focus:outline-none"
                    >
                      <div className="relative h-28 w-full overflow-hidden bg-slate-100 sm:h-32">
                        {img ? (
                          <img
                            src={img}
                            alt={menu.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-300">
                            <Coffee className="h-10 w-10" />
                          </div>
                        )}
                        <span
                          className={`absolute top-2 left-2 rounded-lg px-2 py-0.5 text-[11px] font-extrabold text-white shadow-2xs ${
                            isFried
                              ? 'bg-orange-500'
                              : isBakery
                                ? 'bg-indigo-600'
                                : cupSize === '16oz'
                                  ? 'bg-sky-600'
                                  : 'bg-amber-500'
                          }`}
                        >
                          {isFried
                            ? '🍟 ของทอด'
                            : isBakery
                              ? '🍞 ขนมปัง'
                              : cupStyle.label}
                        </span>
                        {qty > 0 && (
                          <span className="absolute top-2 right-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-xs font-black text-white shadow-md tabular-nums">
                            ×{qty}
                          </span>
                        )}
                      </div>

                      <div className="p-2.5">
                        <div className="line-clamp-2 text-sm font-black leading-snug text-slate-950">
                          {menu.name}
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="text-base font-black text-emerald-700 tabular-nums">
                            {unitPrice} บ.
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">
                            แตะ +1
                          </span>
                        </div>
                      </div>
                    </button>

                    {qty > 0 && (
                      <div className="flex items-center justify-between gap-1 border-t border-emerald-200 bg-emerald-50/80 px-2 py-1.5">
                        <button
                          type="button"
                          onClick={() => decrement(menu.id)}
                          aria-label={`ลดจำนวน ${menu.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300 bg-white text-slate-800 hover:bg-emerald-100"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="text-base font-black text-emerald-950 tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => increment(menu.id)}
                          aria-label={`เพิ่มจำนวน ${menu.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Live Bill & Profit Summary (Sticky on Desktop) */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-5">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            {/* Bill Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-950">
                  🧾 บิลออเดอร์นี้
                </h3>
                <p className="text-xs font-semibold text-slate-500">
                  {channelMeta
                    ? `${channelMeta.name} (หักจริง ${(summary.effectiveGpRate * 100).toFixed(2).replace(/\.00$/, '')}%)`
                    : 'ขายหน้าร้าน (ไม่หัก GP)'}
                </p>
              </div>
              {summary.totalUnits > 0 && (
                <button
                  type="button"
                  onClick={clearOrder}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  ล้างบิล
                </button>
              )}
            </div>

            {/* Empty State vs Selected Cart List */}
            {summary.items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center">
                <div className="text-3xl">🧋🍟</div>
                <p className="mt-2 text-sm font-extrabold text-slate-800">
                  ยังไม่มีรายการในบิล
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  แตะรูปเมนูฝั่งซ้ายเพื่อจัดบิลออเดอร์ แล้วระบบจะคิดเงินเข้าบัญชีและกำไรสุทธิให้ทันทีครับ
                </p>
              </div>
            ) : (
              <>
                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {summary.items.map((item) => {
                    const menu = menuMap.get(item.menuId);
                    const img = menu ? getMenuImageUrl(menu) : null;
                    const enabledAddOns = (menu?.addOns ?? []).filter((a) => a.enabled);
                    const selectedMap = cartAddOns[item.menuId] ?? {};
                    return (
                      <div
                        key={item.menuId}
                        className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            {img && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenPreviewImage({ src: img, name: item.menuName })
                                }
                                className="shrink-0 overflow-hidden rounded-lg border border-white shadow-2xs"
                                title="แตะดูรูปใหญ่"
                              >
                                <img
                                  src={img}
                                  alt={item.menuName}
                                  className="h-10 w-10 object-cover"
                                />
                              </button>
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-sm font-extrabold text-slate-950">
                                {item.menuName}
                              </div>
                              <div className="text-xs font-semibold text-slate-500 tabular-nums">
                                {item.unitPrice} บ. × {item.quantity}
                                {item.addOnsGrossSales > 0 && (
                                  <span className="text-indigo-700">
                                    {' '}
                                    + Option {item.addOnsGrossSales} บ.
                                  </span>
                                )}{' '}
                                ={' '}
                                <strong className="text-slate-900">
                                  {item.lineGrossSales} บ.
                                </strong>
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => decrement(item.menuId)}
                              aria-label={`ลด ${item.menuName}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-sm font-black tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => increment(item.menuId)}
                              aria-label={`เพิ่ม ${item.menuName}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {enabledAddOns.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2">
                            <span className="text-[11px] font-extrabold text-indigo-900">
                              ✨ Option:
                            </span>
                            {enabledAddOns.map((ao) => {
                              const cnt = selectedMap[ao.id] ?? 0;
                              return cnt > 0 ? (
                                <span
                                  key={ao.id}
                                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums"
                                >
                                  <button
                                    type="button"
                                    onClick={() => adjustAddOn(item.menuId, ao.id, -1)}
                                    aria-label={`ลด ${ao.name}`}
                                    className="rounded px-1 hover:bg-white/20"
                                  >
                                    −
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => adjustAddOn(item.menuId, ao.id, 1)}
                                    className="text-left"
                                  >
                                    {ao.name} (+{ao.extraPrice}บ.) ×{cnt}
                                  </button>
                                </span>
                              ) : (
                                <button
                                  key={ao.id}
                                  type="button"
                                  onClick={() => adjustAddOn(item.menuId, ao.id, 1)}
                                  className="rounded-lg border border-indigo-200 bg-white px-2 py-0.5 text-[11px] font-bold text-indigo-800 hover:bg-indigo-50 tabular-nums"
                                >
                                  + {ao.name} (+{ao.extraPrice}บ.)
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Promo & Ad Quick Controls */}
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div>
                    <div className="text-xs font-extrabold text-slate-700">
                      🏷️ ส่วนลดที่ร้านร่วมออก (โปรโมชัน)
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountMode('none');
                          setDiscountValue(0);
                          setPayoutTouched(false);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          discountMode === 'none'
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        ไม่มี
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountMode('percent');
                          setDiscountValue(5);
                          setPayoutTouched(false);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          discountMode === 'percent' && discountValue === 5
                            ? 'bg-amber-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        ลด 5%
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountMode('percent');
                          setDiscountValue(10);
                          setPayoutTouched(false);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          discountMode === 'percent' && discountValue === 10
                            ? 'bg-amber-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        ลด 10%
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountMode('baht');
                          if (discountMode !== 'baht' || discountValue <= 0) {
                            setDiscountValue(10);
                          }
                          setPayoutTouched(false);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          discountMode === 'baht'
                            ? 'bg-amber-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        ลดเป็นบาท
                      </button>
                    </div>
                    {discountMode !== 'none' && (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          step={discountMode === 'percent' ? 1 : 1}
                          value={discountValue === 0 ? '' : discountValue}
                          onChange={(e) => {
                            setDiscountValue(Math.max(0, Number(e.target.value) || 0));
                            setPayoutTouched(false);
                          }}
                          aria-label="จำนวนส่วนลดร้านร่วมออก"
                          className="w-24 rounded-xl border border-amber-300 bg-white px-2.5 py-1.5 text-right text-sm font-black text-slate-950 tabular-nums focus:border-amber-500 focus:outline-none"
                        />
                        <span className="text-xs font-bold text-slate-700">
                          {discountMode === 'percent'
                            ? `% (= -${summary.merchantDiscountBaht.toFixed(2)} บ.)`
                            : 'บาท'}
                        </span>
                      </div>
                    )}
                  </div>

                  {channel !== 'offline' && (
                    <div>
                      <div className="text-xs font-extrabold text-slate-700">
                        📣 ค่าโฆษณาของบิลนี้ (GrabAds / แอป)
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {[
                          { val: 0, label: '0 บ. (ออแกนิก)' },
                          { val: 18, label: '18 บ.' },
                          { val: 30, label: '30 บ.' },
                        ].map((preset) => (
                          <button
                            key={preset.val}
                            type="button"
                            onClick={() => {
                              setAdCostBaht(preset.val);
                              setPayoutTouched(false);
                            }}
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                              adCostBaht === preset.val
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            value={adCostBaht === 0 ? '' : adCostBaht}
                            placeholder="ใส่เอง"
                            onChange={(e) => {
                              setAdCostBaht(Math.max(0, Number(e.target.value) || 0));
                              setPayoutTouched(false);
                            }}
                            aria-label="ค่าโฆษณาของบิลนี้ (บาท)"
                            className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-right text-xs font-black text-slate-950 tabular-nums focus:border-indigo-500 focus:outline-none"
                          />
                          <span className="text-xs font-bold text-slate-600">บ.</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={includeHidden}
                      onChange={(e) => setIncludeHidden(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    <span>หักเผื่อของเสีย (Waste) + ค่าน้ำไฟในบิลนี้ด้วย</span>
                  </label>
                </div>

                {/* HUGE PROFIT HERO BOX */}
                <div
                  className={`rounded-2xl p-4 text-center tabular-nums ${
                    summary.netProfit >= 10
                      ? 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200'
                      : summary.netProfit >= 0
                        ? 'bg-amber-50 text-amber-950 ring-1 ring-amber-200'
                        : 'bg-rose-50 text-rose-950 ring-1 ring-rose-200'
                  }`}
                >
                  <div className="text-sm font-extrabold">
                    {summary.isLoss
                      ? '⚠️ บิลนี้ขาดทุน!'
                      : 'เหลือกำไรสุทธิทั้งบิลนี้'}
                  </div>
                  <div
                    className={`mt-0.5 text-4xl font-black tracking-tight ${
                      summary.netProfit >= 10
                        ? 'text-emerald-700'
                        : summary.netProfit >= 0
                          ? 'text-amber-700'
                          : 'text-rose-700'
                    }`}
                  >
                    {summary.netProfit >= 0 ? '+' : ''}
                    {summary.netProfit.toFixed(2)} บ.
                  </div>
                  <div className="mt-1 text-xs font-bold opacity-80">
                    อัตรากำไรสุทธิ {summary.marginPct.toFixed(1)}% · เฉลี่ย{' '}
                    {(summary.netProfit / Math.max(1, summary.totalUnits)).toFixed(2)}{' '}
                    บ./ชิ้น
                  </div>

                  {/* Clean Plain-Thai Breakdown */}
                  <div className="mt-3 space-y-1.5 rounded-xl bg-white/85 p-3 text-left text-xs font-semibold text-slate-700">
                    <div className="flex items-center justify-between">
                      <span>ยอดขายรวม ({summary.totalUnits} รายการ)</span>
                      <span className="font-black text-slate-950">
                        {summary.grossSales.toFixed(2)} บ.
                      </span>
                    </div>

                    {summary.gpTotalBaht > 0 && (
                      <div className="flex items-center justify-between text-rose-700">
                        <span>
                          หัก GP {summary.gpPercent}% ({summary.gpBaseBaht.toFixed(2)}) +
                          VAT {summary.vatPercent}% ({summary.gpVatBaht.toFixed(2)})
                        </span>
                        <span className="font-extrabold">
                          -{summary.gpTotalBaht.toFixed(2)} บ.
                        </span>
                      </div>
                    )}

                    {summary.merchantDiscountBaht > 0 && (
                      <div className="flex items-center justify-between text-amber-800">
                        <span>หักส่วนลดร้านร่วมออก</span>
                        <span className="font-extrabold">
                          -{summary.merchantDiscountBaht.toFixed(2)} บ.
                        </span>
                      </div>
                    )}

                    {summary.adCostBaht > 0 && (
                      <div className="flex items-center justify-between text-indigo-800">
                        <span>หักค่าโฆษณาบิลนี้</span>
                        <span className="font-extrabold">
                          -{summary.adCostBaht.toFixed(2)} บ.
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-sm font-black text-slate-950">
                      <span>
                        {channel === 'offline'
                          ? 'รับเงินสดจากลูกค้า'
                          : 'เงินเข้าบัญชีร้าน (ประมาณ)'}
                      </span>
                      <span
                        className={
                          summary.netPayoutToBank >= 0
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }
                      >
                        {summary.netPayoutToBank >= 0 ? '+' : ''}
                        {summary.netPayoutToBank.toFixed(2)} บ.
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-slate-600">
                      <span>
                        หักต้นทุนของร้าน (วัตถุดิบ {summary.totalIngredientCost.toFixed(2)} +
                        แพ็กเกจ {summary.totalPackagingCost.toFixed(2)}
                        {summary.totalHiddenCost > 0
                          ? ` + แฝง ${summary.totalHiddenCost.toFixed(2)}`
                          : ''}
                        )
                      </span>
                      <span className="font-extrabold text-slate-900">
                        -{summary.totalShopCost.toFixed(2)} บ.
                      </span>
                    </div>
                  </div>

                  {/* 2-Pocket Split Mini Strip */}
                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-left">
                    <div className="rounded-xl border border-amber-300 bg-amber-50/90 px-3 py-2 text-amber-950">
                      <div className="text-[11px] font-extrabold text-amber-900">
                        🛒 กันไว้ซื้อของเติม
                      </div>
                      <div className="text-base font-black tabular-nums">
                        {summary.totalShopCost.toFixed(2)} บ.
                      </div>
                    </div>
                    <div
                      className={`rounded-xl border px-3 py-2 ${
                        summary.netProfit >= 0
                          ? 'border-emerald-300 bg-emerald-100/80 text-emerald-950'
                          : 'border-rose-300 bg-rose-100/80 text-rose-950'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold">
                        💵 กำไรเข้ากระเป๋าจริง
                      </div>
                      <div className="text-base font-black tabular-nums">
                        {summary.netProfit >= 0 ? '+' : ''}
                        {summary.netProfit.toFixed(2)} บ.
                      </div>
                    </div>
                  </div>

                  {summary.missingPriceItems.length > 0 && (
                    <button
                      type="button"
                      onClick={onGoToPendingCosts}
                      className="mt-2.5 flex w-full items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-100/90 px-3 py-2 text-left text-xs font-bold text-amber-950 hover:bg-amber-200/80"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                      <span>
                        ยังไม่ใส่ราคาจริง: {summary.missingPriceItems.slice(0, 3).join(', ')}
                        {summary.missingPriceItems.length > 3
                          ? ` +อีก ${summary.missingPriceItems.length - 3} อย่าง`
                          : ''}{' '}
                        — แตะไปกรอก
                      </span>
                    </button>
                  )}
                </div>

                {/* Collapsible Kitchen Prep Sheet */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70">
                  <button
                    type="button"
                    onClick={() => setShowPrepSheet((v) => !v)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-black text-slate-900 hover:bg-slate-100"
                  >
                    <span className="flex items-center gap-2">
                      <ClipboardList className="h-4 w-4 text-emerald-700" />
                      ดูสูตรชง / ทอดของบิลนี้ ({summary.totalUnits} รายการ)
                    </span>
                    {showPrepSheet ? (
                      <ChevronUp className="h-4 w-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-500" />
                    )}
                  </button>

                  {showPrepSheet && (
                    <div className="space-y-3 border-t border-slate-200 bg-white p-3.5">
                      {summary.items.map((item) => {
                        const menu = menuMap.get(item.menuId);
                        const metrics = metricsMap.get(item.menuId);
                        if (!menu || !metrics) return null;
                        const img = getMenuImageUrl(menu);
                        const isFried = menu.category === 'fried';
                        const isBakery = menu.category === 'other';
                        const isFood = isFried || isBakery;
                        const cupStyle = CUP_SIZE_STYLES[menu.cupSize ?? '20oz'];

                        return (
                          <div
                            key={`prep-${item.menuId}`}
                            className="space-y-2 rounded-xl border border-slate-200 p-3"
                          >
                            <div className="flex items-center gap-2.5">
                              {img && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenPreviewImage({ src: img, name: menu.name })
                                  }
                                  className="shrink-0 overflow-hidden rounded-lg border border-slate-200"
                                >
                                  <img
                                    src={img}
                                    alt={menu.name}
                                    className="h-12 w-12 object-cover"
                                  />
                                </button>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-black text-slate-950">
                                    {menu.name}
                                  </span>
                                  <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-black text-white tabular-nums">
                                    ×{item.quantity}
                                  </span>
                                </div>
                                <span
                                  className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[11px] font-extrabold text-white ${
                                    isFried
                                      ? 'bg-orange-500'
                                      : isBakery
                                        ? 'bg-indigo-600'
                                        : cupStyle.bannerBg
                                  }`}
                                >
                                  {isFried
                                    ? '🍟 ของทอด (กล่อง 725 มล.)'
                                    : isBakery
                                      ? '🍞 ขนมปังปิ้ง'
                                      : `🥤 แก้ว ${cupStyle.label}`}
                                </span>
                              </div>
                            </div>

                            {menu.waterNote && (
                              <div className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-900">
                                💧 ฐานน้ำ: {menu.waterNote}
                              </div>
                            )}

                            <ul className="divide-y divide-slate-100 text-xs">
                              {metrics.lineCosts.map((lc, idx) => (
                                <li
                                  key={`prep-ing-${item.menuId}-${idx}`}
                                  className="flex items-center justify-between gap-2 py-1"
                                >
                                  <span className="font-semibold text-slate-800">
                                    {lc.ingredientName}
                                  </span>
                                  <span className="shrink-0 font-black text-slate-950 tabular-nums">
                                    {lc.line.amount}{' '}
                                    {formatRecipeUnit(lc.line.unit, isFood)}
                                    {item.quantity > 1 && (
                                      <span className="ml-1 text-emerald-700">
                                        (รวม {Number((lc.line.amount * item.quantity).toFixed(2))})
                                      </span>
                                    )}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            {item.selectedAddOns.length > 0 && (
                              <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-950">
                                ✨ Option เสริมที่ลูกค้าสั่ง:{' '}
                                {item.selectedAddOns
                                  .map((ao) => `${ao.name} ×${ao.count}`)
                                  .join(', ')}
                              </div>
                            )}

                            {menu.brewSteps && (
                              <p className="rounded-lg bg-slate-50 p-2 text-xs leading-relaxed text-slate-700">
                                <strong>{isFood ? 'วิธีทำ:' : 'วิธีชง:'}</strong>{' '}
                                {menu.brewSteps}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 1-Tap Save Order to Real Cash Return Ledger */}
                {!isReadOnly && (
                  <form
                    onSubmit={handleSaveOrder}
                    className="space-y-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-3.5"
                  >
                    <div className="text-sm font-black text-emerald-950">
                      💾 บันทึกออเดอร์นี้เข้ายอดเงินเข้าจริง
                    </div>

                    {summary.netPayoutToBank < 0 && (
                      <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900">
                        ⚠️ บิลนี้ยอดโอนติดลบ ({summary.netPayoutToBank.toFixed(2)} บ.) ไม่มียอดบวกโอนเข้าบัญชี — ระบบจะบันทึกเป็น 0 บ. พร้อมหมายเหตุติดลบ (และคุณจดค่าแอดเพิ่มในหน้าทุนจมได้)
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <label>
                        <span className="text-[11px] font-bold text-slate-700">
                          วันที่รับออเดอร์
                        </span>
                        <input
                          type="date"
                          value={saveDate}
                          onChange={(e) => setSaveDate(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                        />
                      </label>
                      <label>
                        <span className="text-[11px] font-bold text-slate-700">
                          ยอดเงินเข้าจริง (แก้ได้ถ้าแอปต่าง)
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={0.01}
                          value={
                            payoutTouched
                              ? customPayoutStr
                              : effectivePayoutToSave.toFixed(2)
                          }
                          onChange={(e) => {
                            setPayoutTouched(true);
                            setCustomPayoutStr(e.target.value);
                          }}
                          className="mt-1 w-full rounded-xl border border-emerald-400 bg-white px-2.5 py-1.5 text-right text-sm font-black text-slate-950 tabular-nums focus:border-emerald-600 focus:outline-none"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className="text-[11px] font-bold text-slate-700">
                        หมายเหตุรายการ (แก้ได้)
                      </span>
                      <input
                        type="text"
                        value={effectiveNoteToSave}
                        onChange={(e) => {
                          setNoteTouched(true);
                          setCustomNoteStr(e.target.value);
                        }}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
                      />
                    </label>

                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-xs transition hover:bg-emerald-700"
                    >
                      <Save className="h-4 w-4" />
                      <span>
                        บันทึกออเดอร์นี้ (+{effectivePayoutToSave.toFixed(2)} บ.)
                      </span>
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom: Recent Recorded Orders / Cash Returns */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-slate-950 sm:text-lg">
              📜 ประวัติออเดอร์ / ยอดเงินเข้าล่าสุด ({cashReturns.length} รายการ)
            </h3>
            <p className="text-xs font-semibold text-slate-500">
              ทุกรายการที่กดบันทึกจากหน้านี้จะไปรวมยอดคืนทุนในหน้า &ldquo;ทุนจม &amp; คุ้มทุน&rdquo; และซิงก์สดทุกเครื่อง
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToCapex}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100"
          >
            ไปดูความคืบหน้าคืนทุนทั้งหมด
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentCashReturns.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-xs font-semibold text-slate-500">
            ยังไม่มีออเดอร์ที่บันทึก — จัดบิลด้านบนแล้วกดปุ่มสีเขียวเพื่อบันทึกออเดอร์แรกได้เลยครับ
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentCashReturns.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 tabular-nums">
                    {entry.date}
                  </span>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                    {entry.platform === 'grab'
                      ? 'GrabFood'
                      : entry.platform === 'lineman'
                        ? 'LINE MAN'
                        : entry.platform === 'shopeefood'
                          ? 'ShopeeFood'
                          : 'หน้าร้าน'}
                  </span>
                  {entry.ordersCount > 0 && (
                    <span className="text-xs font-bold text-slate-600 tabular-nums">
                      {entry.ordersCount} ออเดอร์
                    </span>
                  )}
                  {typeof entry.restockCostBaht === 'number' && (
                    <span className="inline-flex flex-wrap items-center gap-1 text-[11px] font-bold tabular-nums">
                      <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-amber-900">
                        🛒 กันเติมของ {entry.restockCostBaht.toFixed(2)} บ.
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 ${
                          entry.netReceivedBaht - entry.restockCostBaht >= 0
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        💵 กำไรจริง{' '}
                        {entry.netReceivedBaht - entry.restockCostBaht >= 0 ? '+' : ''}
                        {(entry.netReceivedBaht - entry.restockCostBaht).toFixed(2)} บ.
                      </span>
                    </span>
                  )}
                  {entry.note && (
                    <span className="text-xs text-slate-600">· {entry.note}</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-base font-black text-emerald-700 tabular-nums">
                    +
                    {entry.netReceivedBaht.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}{' '}
                    บ.
                  </span>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => onDeleteCashReturn(entry.id)}
                      aria-label="ลบรายการออเดอร์นี้"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
