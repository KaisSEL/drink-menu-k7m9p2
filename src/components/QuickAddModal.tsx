import { useEffect, useMemo, useState } from 'react';
import {
  Coffee,
  Copy,
  Package,
  Plus,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  QUICK_INGREDIENT_TEMPLATES,
  QUICK_MENU_TEMPLATES,
  QUICK_PACKAGING_TEMPLATES,
  type QuickIngredientTemplate,
  type QuickMenuTemplate,
} from '../data/quickAddTemplates';
import {
  calculateMenuMetrics,
  getIngredientUnitCost,
} from '../lib/calculations';
import type {
  CalcUnit,
  CupSize,
  EquipmentItem,
  HiddenCostConfig,
  Ingredient,
  IngredientCategory,
  MenuCategory,
  MenuItem,
  PackagingItem,
  PackagingScope,
  PackUnit,
  RecipeLine,
  RecipeUnit,
  StoreSettings,
} from '../types/costing';

export type QuickAddMode = 'menu' | 'ingredient' | 'packaging' | 'equipment';

interface QuickAddModalProps {
  open: boolean;
  initialMode: QuickAddMode;
  duplicateFromMenu?: MenuItem | null;
  menus: MenuItem[];
  ingredients: Ingredient[];
  packaging: PackagingItem[];
  settings: StoreSettings;
  hiddenCosts: HiddenCostConfig;
  avgActiveProfitPerCup: number;
  onClose: () => void;
  onAddMenu: (menu: MenuItem) => void;
  onAddIngredient: (ing: Ingredient) => void;
  onAddPackaging: (pkg: PackagingItem) => void;
  onAddEquipment: (eq: EquipmentItem) => void;
  onNotify: (msg: string) => void;
}

type MeasureStyle = 'powder' | 'liquid' | 'piece';

const MENU_CATEGORY_OPTIONS: { value: MenuCategory; label: string }[] = [
  { value: 'tea', label: '🥤 เครื่องดื่ม — เมนูชา' },
  { value: 'coffee', label: '🥤 เครื่องดื่ม — กาแฟ' },
  { value: 'cocoa', label: '🥤 เครื่องดื่ม — โกโก้ / โอวัลติน' },
  { value: 'milk', label: '🥤 เครื่องดื่ม — เมนูนมสด' },
  { value: 'soda', label: '🥤 เครื่องดื่ม — อิตาเลียนโซดา' },
  { value: 'fried', label: '🍟 ของทอด (เฟรนช์ฟรายส์ / นักเก็ต / ไก่ทอด)' },
  { value: 'other', label: '🍞 ขนมปังปิ้ง / เบเกอรี่ / อื่นๆ (คิดเป็นชิ้น-แผ่น)' },
];

export function QuickAddModal({
  open,
  initialMode,
  duplicateFromMenu,
  menus,
  ingredients,
  packaging,
  settings,
  hiddenCosts,
  avgActiveProfitPerCup,
  onClose,
  onAddMenu,
  onAddIngredient,
  onAddPackaging,
  onAddEquipment,
  onNotify,
}: QuickAddModalProps) {
  const [mode, setMode] = useState<QuickAddMode>(initialMode);

  // ---- Menu Draft State ----
  const [menuName, setMenuName] = useState('');
  const [menuCategory, setMenuCategory] = useState<MenuCategory>('tea');
  const [menuCupSize, setMenuCupSize] = useState<CupSize>('20oz');
  const [menuPrice, setMenuPrice] = useState(55);
  const [menuActive, setMenuActive] = useState(true);
  const [menuWaterNote, setMenuWaterNote] = useState('');
  const [menuBrewSteps, setMenuBrewSteps] = useState('');
  const [menuRecipe, setMenuRecipe] = useState<RecipeLine[]>([]);
  const [pendingTemplateIngs, setPendingTemplateIngs] = useState<Ingredient[]>([]);

  // Inline new-ingredient mini form inside Menu builder
  const [showInlineIng, setShowInlineIng] = useState(false);
  const [inIngName, setInIngName] = useState('');
  const [inIngStyle, setInIngStyle] = useState<MeasureStyle>('powder');
  const [inIngPrice, setInIngPrice] = useState(100);
  const [inIngSize, setInIngSize] = useState(500);
  const [inIngGramsPerTbsp, setInIngGramsPerTbsp] = useState(8);

  // ---- Standalone Ingredient Draft State ----
  const [ingName, setIngName] = useState('');
  const [ingStyle, setIngStyle] = useState<MeasureStyle>('powder');
  const [ingCategory, setIngCategory] = useState<IngredientCategory>('powder');
  const [ingPrice, setIngPrice] = useState(120);
  const [ingSize, setIngSize] = useState(500);
  const [ingGramsPerTbsp, setIngGramsPerTbsp] = useState(8);
  const [ingNote, setIngNote] = useState('');

  // ---- Packaging Draft State ----
  const [pkgName, setPkgName] = useState('');
  const [pkgPrice, setPkgPrice] = useState(60);
  const [pkgQty, setPkgQty] = useState(100);
  const [pkgUnitLabel, setPkgUnitLabel] = useState('ชิ้น');
  const [pkgScope, setPkgScope] = useState<PackagingScope>('all');

  // ---- Equipment Draft State ----
  const [eqName, setEqName] = useState('');
  const [eqCost, setEqCost] = useState(800);
  const [eqCategory, setEqCategory] = useState('อุปกรณ์ชง');

  // Sync mode & initial draft whenever modal opens
  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setShowInlineIng(false);
    setPendingTemplateIngs([]);

    if (duplicateFromMenu) {
      setMenuName(`${duplicateFromMenu.name} (สำเนา)`);
      setMenuCategory(duplicateFromMenu.category);
      setMenuCupSize(duplicateFromMenu.cupSize ?? '20oz');
      setMenuPrice(duplicateFromMenu.sellingPrice);
      setMenuActive(duplicateFromMenu.active !== false);
      setMenuWaterNote(duplicateFromMenu.waterNote ?? '');
      setMenuBrewSteps(duplicateFromMenu.brewSteps ?? '');
      setMenuRecipe(duplicateFromMenu.recipe.map((r) => ({ ...r })));
    } else {
      setMenuName('');
      setMenuCategory('tea');
      setMenuCupSize('20oz');
      setMenuPrice(55);
      setMenuActive(true);
      setMenuWaterNote('');
      setMenuBrewSteps('');
      setMenuRecipe([]);
    }
  }, [open, initialMode, duplicateFromMenu]);

  // Escape key to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const combinedIngredients = useMemo(() => {
    const existingIds = new Set(ingredients.map((i) => i.id));
    const extras = pendingTemplateIngs.filter((i) => !existingIds.has(i.id));
    return [...ingredients, ...extras];
  }, [ingredients, pendingTemplateIngs]);

  // Live Menu Preview metrics
  const draftMenuMetrics = useMemo(() => {
    const draftMenu: MenuItem = {
      id: '__draft__',
      name: menuName || 'เมนูใหม่',
      category: menuCategory,
      cupSize: menuCupSize,
      sellingPrice: Math.max(0, menuPrice),
      waterNote: menuWaterNote || undefined,
      recipe: menuRecipe,
    };
    return calculateMenuMetrics(
      draftMenu,
      combinedIngredients,
      packaging,
      settings,
      hiddenCosts
    );
  }, [menuName, menuCategory, menuCupSize, menuPrice, menuWaterNote, menuRecipe, combinedIngredients, packaging, settings, hiddenCosts]);

  // Live Ingredient Unit Cost preview
  const draftIngredientPreview = useMemo(() => {
    const packUnit: PackUnit =
      ingStyle === 'liquid' ? 'ml' : ingStyle === 'piece' ? 'piece' : 'g';
    const calcUnit: CalcUnit =
      ingStyle === 'liquid' ? 'ml' : ingStyle === 'piece' ? 'piece' : 'g';
    const mock: Ingredient = {
      id: '__draft_ing__',
      name: ingName || 'วัตถุดิบใหม่',
      category: ingCategory,
      packPrice: Math.max(0, ingPrice),
      packSize: Math.max(1, ingSize),
      packUnit,
      calcUnit,
      gramsPerTbsp: ingStyle === 'powder' ? Math.max(1, ingGramsPerTbsp) : undefined,
      isEstimated: false,
    };
    return getIngredientUnitCost(mock);
  }, [ingName, ingCategory, ingStyle, ingPrice, ingSize, ingGramsPerTbsp]);

  if (!open) return null;

  const applyMenuTemplate = (tpl: QuickMenuTemplate) => {
    setMenuName(tpl.name);
    setMenuCategory(tpl.category);
    setMenuCupSize(tpl.cupSize);
    setMenuPrice(tpl.sellingPrice);
    setMenuWaterNote(tpl.waterNote ?? '');
    setMenuRecipe(tpl.recipe.map((r) => ({ ...r })));

    // Stage any required template ingredients that are not in pantry yet
    const existingIds = new Set(ingredients.map((i) => i.id));
    const needed: Ingredient[] = [];
    for (const reqId of tpl.requiredTemplateIngredientIds ?? []) {
      if (!existingIds.has(reqId)) {
        const found = QUICK_INGREDIENT_TEMPLATES.find((t) => t.id === reqId);
        if (found) {
          needed.push({ ...found.data, isEstimated: false });
        }
      }
    }
    setPendingTemplateIngs(needed);
  };

  const handleCloneExistingMenu = (menuId: string) => {
    const src = menus.find((m) => m.id === menuId);
    if (!src) return;
    setMenuName(`${src.name} (ใหม่)`);
    setMenuCategory(src.category);
    setMenuCupSize(src.cupSize ?? '20oz');
    setMenuPrice(src.sellingPrice);
    setMenuWaterNote(src.waterNote ?? '');
    setMenuRecipe(src.recipe.map((r) => ({ ...r })));
    setPendingTemplateIngs([]);
  };

  const handleAddRecipeRow = () => {
    const first = combinedIngredients[0];
    if (!first) return;
    const unit: RecipeUnit = first.gramsPerTbsp
      ? 'tbsp'
      : first.calcUnit === 'ml'
        ? 'ml'
        : first.calcUnit === 'piece'
          ? 'piece'
          : 'g';
    setMenuRecipe((prev) => [
      ...prev,
      { ingredientId: first.id, amount: unit === 'ml' ? 30 : 1, unit },
    ]);
  };

  const handleCreateInlineIngredient = () => {
    if (!inIngName.trim()) return;
    const id = `ing_${Date.now()}`;
    const packUnit: PackUnit =
      inIngStyle === 'liquid' ? 'ml' : inIngStyle === 'piece' ? 'piece' : 'g';
    const calcUnit: CalcUnit =
      inIngStyle === 'liquid' ? 'ml' : inIngStyle === 'piece' ? 'piece' : 'g';
    const newIng: Ingredient = {
      id,
      name: inIngName.trim(),
      category: inIngStyle === 'piece' ? 'topping' : inIngStyle === 'liquid' ? 'syrup' : 'powder',
      packPrice: Math.max(0, inIngPrice),
      packSize: Math.max(1, inIngSize),
      packUnit,
      calcUnit,
      gramsPerTbsp: inIngStyle === 'powder' ? Math.max(1, inIngGramsPerTbsp) : undefined,
      isEstimated: false,
    };
    onAddIngredient(newIng);
    const defaultUnit: RecipeUnit =
      inIngStyle === 'powder' ? 'tbsp' : inIngStyle === 'liquid' ? 'ml' : 'piece';
    setMenuRecipe((prev) => [
      ...prev,
      { ingredientId: id, amount: defaultUnit === 'ml' ? 30 : 1, unit: defaultUnit },
    ]);
    setInIngName('');
    setShowInlineIng(false);
    onNotify(`เพิ่มวัตถุดิบ "${newIng.name}" และใส่ในสูตรให้ทันทีแล้ว`);
  };

  const handleSaveMenu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuName.trim()) return;

    // Auto-add any missing template ingredients to pantry
    const existingIds = new Set(ingredients.map((i) => i.id));
    for (const pending of pendingTemplateIngs) {
      if (!existingIds.has(pending.id)) {
        onAddIngredient(pending);
      }
    }

    onAddMenu({
      id: `menu_${Date.now()}`,
      name: menuName.trim(),
      category: menuCategory,
      cupSize: menuCupSize,
      sellingPrice: Math.max(1, menuPrice),
      active: menuActive,
      salesMixPct: 5,
      waterNote: menuWaterNote.trim() || undefined,
      brewSteps: menuBrewSteps.trim() || undefined,
      extraCostPerCup: duplicateFromMenu?.extraCostPerCup ?? 0,
      addOns: duplicateFromMenu?.addOns
        ? duplicateFromMenu.addOns.map((a) => ({ ...a }))
        : [{ id: 'ao_ice', name: 'แยกน้ำแข็งใส่ถุงซิป', extraPrice: 3, extraCost: 0.55, enabled: true }],
      recipe:
        menuRecipe.length > 0
          ? menuRecipe
          : [{ ingredientId: ingredients[0]?.id ?? 'sweetened_cond', amount: 30, unit: 'ml' }],
    });
    onNotify(`เพิ่มเมนู "${menuName.trim()}" เรียบร้อยแล้ว`);
    onClose();
  };

  const applyIngredientTemplate = (tpl: QuickIngredientTemplate) => {
    setIngName(tpl.data.name);
    setIngCategory(tpl.data.category);
    setIngPrice(tpl.data.packPrice);
    setIngSize(tpl.data.packSize);
    setIngNote(tpl.data.note ?? '');
    if (tpl.data.calcUnit === 'ml') {
      setIngStyle('liquid');
    } else if (tpl.data.calcUnit === 'piece') {
      setIngStyle('piece');
    } else {
      setIngStyle('powder');
      setIngGramsPerTbsp(tpl.data.gramsPerTbsp ?? 8);
    }
  };

  const handleSaveIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingName.trim()) return;
    const packUnit: PackUnit =
      ingStyle === 'liquid' ? 'ml' : ingStyle === 'piece' ? 'piece' : 'g';
    const calcUnit: CalcUnit =
      ingStyle === 'liquid' ? 'ml' : ingStyle === 'piece' ? 'piece' : 'g';
    onAddIngredient({
      id: `ing_${Date.now()}`,
      name: ingName.trim(),
      category:
        ingStyle === 'piece'
          ? 'topping'
          : ingStyle === 'liquid' && ingCategory === 'powder'
            ? 'syrup'
            : ingCategory,
      packPrice: Math.max(0, ingPrice),
      packSize: Math.max(1, ingSize),
      packUnit,
      calcUnit,
      gramsPerTbsp: ingStyle === 'powder' ? Math.max(1, ingGramsPerTbsp) : undefined,
      isEstimated: false,
      note: ingNote.trim() || undefined,
    });
    onNotify(`เพิ่มวัตถุดิบ "${ingName.trim()}" เรียบร้อยแล้ว`);
    onClose();
  };

  const handleSavePackaging = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgName.trim()) return;
    onAddPackaging({
      id: `pkg_${Date.now()}`,
      name: pkgName.trim(),
      packPrice: Math.max(0, pkgPrice),
      packQty: Math.max(1, pkgQty),
      unitLabel: pkgUnitLabel.trim() || 'ชิ้น',
      appliesTo: pkgScope,
      active: true,
      isEstimated: false,
    });
    onNotify(`เพิ่มรายการแพ็กเกจ "${pkgName.trim()}" เรียบร้อยแล้ว`);
    onClose();
  };

  const handleSaveEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eqName.trim()) return;
    onAddEquipment({
      id: `eq_${Date.now()}`,
      name: eqName.trim(),
      cost: Math.max(0, eqCost),
      category: eqCategory.trim() || 'อุปกรณ์ชง',
      active: true,
    });
    onNotify(`เพิ่มอุปกรณ์ "${eqName.trim()}" เรียบร้อยแล้ว`);
    onClose();
  };

  const extraBreakEvenCups =
    avgActiveProfitPerCup > 0 ? Math.ceil(Math.max(0, eqCost) / avgActiveProfitPerCup) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-emerald-600 p-1.5 text-white">
              <Plus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                เพิ่มรายการแบบง่าย (Easy Add)
              </h2>
              <p className="text-[11px] text-slate-500">
                เลือกต้นแบบใน 1 คลิก หรือกรอกเองพร้อมเห็นต้นทุนและกำไรทันที
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-4 gap-1 border-b border-slate-200 bg-white px-4 py-2 text-xs">
          {(
            [
              { id: 'menu', label: 'เมนูใหม่', icon: <Coffee className="h-3.5 w-3.5" /> },
              {
                id: 'ingredient',
                label: 'วัตถุดิบ/ท็อปปิ้ง',
                icon: <Sparkles className="h-3.5 w-3.5" />,
              },
              { id: 'packaging', label: 'แพ็กเกจ', icon: <Package className="h-3.5 w-3.5" /> },
              { id: 'equipment', label: 'อุปกรณ์ CAPEX', icon: <Wrench className="h-3.5 w-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 font-bold transition ${
                mode === t.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.icon}
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* ================= MODE 1: EASY MENU BUILDER ================= */}
          {mode === 'menu' && (
            <form onSubmit={handleSaveMenu} className="space-y-4">
              {/* Starter Templates & Clone Existing */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-900">
                    เริ่มเร็วใน 1 คลิก (สูตรยอดฮิตพร้อมชง):
                  </span>
                  <div className="flex items-center gap-1.5 text-xs">
                    <Copy className="h-3.5 w-3.5 text-slate-500" />
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) handleCloneExistingMenu(e.target.value);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
                    >
                      <option value="">หรือคัดลอกสูตรจากเมนูเดิม...</option>
                      {menus.map((m) => (
                        <option key={m.id} value={m.id}>
                          คัดลอก: {m.name} ({m.sellingPrice}฿)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_MENU_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyMenuTemplate(tpl)}
                      className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
                    >
                      + {tpl.name} ({tpl.sellingPrice}฿)
                    </button>
                  ))}
                </div>
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-12">
                <label className="sm:col-span-5">
                  <span className="font-semibold text-slate-700">ชื่อเมนู *</span>
                  <input
                    type="text"
                    required
                    placeholder="เช่น มัทฉะลาเต้เย็น / กาแฟเย็น"
                    value={menuName}
                    onChange={(e) => setMenuName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium focus:border-emerald-500 focus:outline-none"
                  />
                </label>
                {menuCategory === 'fried' || menuCategory === 'other' ? (
                  <div className="sm:col-span-2">
                    <span className="font-semibold text-slate-700">แพ็กเกจ</span>
                    <div
                      className={`mt-1 flex h-[38px] items-center justify-center rounded-xl border px-2 text-xs font-extrabold ${
                        menuCategory === 'fried'
                          ? 'border-orange-200 bg-orange-50 text-orange-800'
                          : 'border-indigo-200 bg-indigo-50 text-indigo-800'
                      }`}
                    >
                      {menuCategory === 'fried' ? '🍟 กล่องของทอด' : '🍞 กล่อง/ถุงขนม'}
                    </div>
                  </div>
                ) : (
                  <label className="sm:col-span-2">
                    <span className="font-semibold text-slate-700">ขนาดแก้ว</span>
                    <select
                      value={menuCupSize}
                      onChange={(e) => setMenuCupSize(e.target.value as CupSize)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2 py-2 text-sm font-bold"
                    >
                      <option value="20oz">20 oz</option>
                      <option value="16oz">16 oz</option>
                    </select>
                  </label>
                )}
                <label className="sm:col-span-3">
                  <span className="font-semibold text-slate-700">หมวดหมู่</span>
                  <select
                    value={menuCategory}
                    onChange={(e) => setMenuCategory(e.target.value as MenuCategory)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm"
                  >
                    {MENU_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="sm:col-span-2">
                  <span className="font-semibold text-slate-700">ราคา (฿)</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={menuPrice}
                    onChange={(e) => setMenuPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-right text-sm font-bold tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                </label>
                <label className="sm:col-span-9">
                  <span className="font-semibold text-slate-700">
                    {menuCategory === 'fried'
                      ? 'วิธีทอด / เตรียมเสิร์ฟสั้นๆ (ไม่บังคับ)'
                      : menuCategory === 'other'
                        ? 'วิธีปิ้ง / ทาหน้า / จัดชิ้นสั้นๆ (ไม่บังคับ)'
                        : 'วิธีชงสั้นๆ (SOP — ไม่บังคับ)'}
                  </span>
                  <input
                    type="text"
                    placeholder={
                      menuCategory === 'fried'
                        ? 'เช่น ทอดไฟกลาง 175°C 3 นาที สะเด็ดน้ำมัน คลุกผงเขย่า ใส่กล่อง+ซอส'
                        : menuCategory === 'other'
                          ? 'เช่น ปิ้งขนมปัง 2 แผ่นจนกรอบนอกนุ่มใน ทาเนย ราดนมข้น ตัด 4 ชิ้นใส่กล่อง'
                          : 'เช่น ละลายผงในน้ำร้อน 100 มล. เติมนมข้น เทใส่น้ำแข็ง 20 oz'
                    }
                    value={menuBrewSteps}
                    onChange={(e) => setMenuBrewSteps(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-2 self-end pb-2 sm:col-span-3">
                  <input
                    type="checkbox"
                    checked={menuActive}
                    onChange={(e) => setMenuActive(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span className="font-bold text-emerald-800">เปิดขายทันที</span>
                </label>
              </div>

              {/* Live Profit Preview Banner */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs tabular-nums ${
                  draftMenuMetrics.activeNetProfit >= 10
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                    : draftMenuMetrics.activeNetProfit >= 0
                      ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    รับสุทธิ: <strong>{draftMenuMetrics.netReceive.toFixed(2)} ฿</strong>
                  </span>
                  <span>
                    ต้นทุนรวม: <strong>{draftMenuMetrics.activeTotalCost.toFixed(2)} ฿</strong>
                  </span>
                  <span className="text-sm font-bold">
                    กำไรสุทธิ:{' '}
                    {draftMenuMetrics.activeNetProfit >= 0 ? '+' : ''}
                    {draftMenuMetrics.activeNetProfit.toFixed(2)} ฿
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuPrice(Math.ceil(draftMenuMetrics.targetSellingPrice))}
                  className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 shadow-2xs hover:bg-indigo-50"
                >
                  ตั้งราคาเป้า (+{settings.targetProfitPerCup}฿) ={' '}
                  {Math.ceil(draftMenuMetrics.targetSellingPrice)} ฿
                </button>
              </div>

              {/* Recipe Builder */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    ส่วนผสมในแก้ว ({menuRecipe.length} รายการ)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={handleAddRecipeRow}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      เพิ่มส่วนผสมที่มีอยู่
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowInlineIng((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      + สร้างวัตถุดิบใหม่ตรงนี้เลย
                    </button>
                  </div>
                </div>

                {/* Inline New Ingredient Mini-Card */}
                {showInlineIng && (
                  <div className="space-y-2.5 rounded-xl border-2 border-emerald-300 bg-emerald-50/40 p-3 text-xs">
                    <div className="font-bold text-emerald-900">
                      สร้างวัตถุดิบ/ท็อปปิ้งใหม่แล้วใส่ในสูตรนี้ทันที
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <input
                        type="text"
                        placeholder="ชื่อ เช่น ผงมัทฉะ / ไข่มุก / น้ำผึ้ง"
                        value={inIngName}
                        onChange={(e) => setInIngName(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 sm:col-span-5"
                      />
                      <select
                        value={inIngStyle}
                        onChange={(e) => {
                          const s = e.target.value as MeasureStyle;
                          setInIngStyle(s);
                          if (s === 'piece') setInIngSize(25);
                          else if (s === 'liquid') setInIngSize(1000);
                          else setInIngSize(500);
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 sm:col-span-3"
                      >
                        <option value="powder">ผง (ตักช้อน)</option>
                        <option value="liquid">น้ำ/ไซรัป (มล.)</option>
                        <option value="piece">ท็อปปิ้ง (นับตัก/ชิ้น)</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        placeholder="ราคา (฿)"
                        value={inIngPrice}
                        onChange={(e) => setInIngPrice(Number(e.target.value) || 0)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-right tabular-nums sm:col-span-2"
                        title="ราคาซื้อต่อแพ็ก (บาท)"
                      />
                      <input
                        type="number"
                        min={1}
                        placeholder="ปริมาณ"
                        value={inIngSize}
                        onChange={(e) => setInIngSize(Number(e.target.value) || 1)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-right tabular-nums sm:col-span-2"
                        title="ขนาดบรรจุ (กรัม / มล. / จำนวนตัก)"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {inIngStyle === 'powder' ? (
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-600">
                          <span>1 ชต. ประมาณ</span>
                          <input
                            type="number"
                            min={1}
                            value={inIngGramsPerTbsp}
                            onChange={(e) => setInIngGramsPerTbsp(Number(e.target.value) || 8)}
                            className="w-12 rounded border border-slate-300 bg-white px-1 py-0.5 text-center tabular-nums"
                          />
                          <span>กรัม</span>
                        </label>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          {inIngStyle === 'piece'
                            ? `ตกตัก/ชิ้นละ ${(inIngPrice / Math.max(1, inIngSize)).toFixed(2)} ฿`
                            : `ตก มล.ละ ${(inIngPrice / Math.max(1, inIngSize)).toFixed(4)} ฿`}
                        </span>
                      )}
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={handleCreateInlineIngredient}
                          className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                        >
                          สร้างและใส่ในสูตรเลย
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowInlineIng(false)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-slate-600"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {menuRecipe.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 py-5 text-center text-xs text-slate-500">
                    ยังไม่ได้เลือกส่วนผสม — กดเลือก <strong>สูตรยอดฮิตด้านบน</strong> หรือกด{' '}
                    <strong>+ เพิ่มส่วนผสมที่มีอยู่</strong> ได้เลยครับ
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {menuRecipe.map((line, idx) => {
                      const ing = combinedIngredients.find((i) => i.id === line.ingredientId);
                      const lc = draftMenuMetrics.lineCosts[idx];
                      return (
                        <div
                          key={`${line.ingredientId}-${idx}`}
                          className="grid grid-cols-12 items-center gap-1.5 rounded-xl bg-slate-50 p-2 text-xs"
                        >
                          <select
                            value={line.ingredientId}
                            onChange={(e) => {
                              const nextIng = combinedIngredients.find(
                                (i) => i.id === e.target.value
                              );
                              const nextUnit: RecipeUnit = nextIng?.gramsPerTbsp
                                ? 'tbsp'
                                : nextIng?.calcUnit === 'ml'
                                  ? 'ml'
                                  : nextIng?.calcUnit === 'piece'
                                    ? 'piece'
                                    : 'g';
                              setMenuRecipe((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? { ...r, ingredientId: e.target.value, unit: nextUnit }
                                    : r
                                )
                              );
                            }}
                            className="col-span-5 rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                          >
                            {combinedIngredients.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                          </select>

                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            value={line.amount}
                            onChange={(e) =>
                              setMenuRecipe((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? { ...r, amount: Math.max(0, Number(e.target.value) || 0) }
                                    : r
                                )
                              )
                            }
                            className="col-span-2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-right font-bold tabular-nums"
                          />

                          <select
                            value={line.unit}
                            onChange={(e) =>
                              setMenuRecipe((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, unit: e.target.value as RecipeUnit } : r
                                )
                              )
                            }
                            className="col-span-2 rounded-lg border border-slate-300 bg-white px-1.5 py-1.5"
                          >
                            {ing?.gramsPerTbsp && <option value="tbsp">ชต.</option>}
                            {ing?.calcUnit === 'piece' && <option value="piece">ตัก/ชิ้น</option>}
                            <option value="ml">มล.</option>
                            <option value="g">ก.</option>
                          </select>

                          <div className="col-span-2 text-right font-bold text-slate-800 tabular-nums">
                            {(lc?.cost ?? 0).toFixed(2)} ฿
                          </div>

                          <div className="col-span-1 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setMenuRecipe((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                >
                  บันทึกเมนูนี้เข้าหน้าร้าน
                </button>
              </div>
            </form>
          )}

          {/* ================= MODE 2: EASY INGREDIENT / TOPPING ================= */}
          {mode === 'ingredient' && (
            <form onSubmit={handleSaveIngredient} className="space-y-4">
              {/* 1-Click Chips */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                <div className="mb-2 text-xs font-bold text-emerald-900">
                  เลือกจากวัตถุดิบ/ท็อปปิ้งยอดฮิตใน 1 คลิก (แล้วแก้ราคาตามใบเสร็จได้เลย):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_INGREDIENT_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyIngredientTemplate(tpl)}
                      className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
                    >
                      {tpl.label}{' '}
                      <span className="font-normal opacity-75">({tpl.hint})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Plain-Thai Measurement Style Picker */}
              <div>
                <span className="text-xs font-bold text-slate-700">
                  วิธีตวงเวลาชงจริง (เลือกแบบที่เข้าใจง่ายที่สุด)
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2 text-xs">
                  {(
                    [
                      {
                        id: 'powder',
                        title: 'ตักเป็นช้อน (ผง)',
                        desc: 'ผงชา, โกโก้, มัทฉะ, น้ำตาล',
                      },
                      {
                        id: 'liquid',
                        title: 'ตวงเป็น มล. (น้ำ)',
                        desc: 'นมสด, ไซรัป, น้ำผึ้ง, โซดา',
                      },
                      {
                        id: 'piece',
                        title: 'นับเป็นตัก/ชิ้น',
                        desc: 'ไข่มุก, บุก, วิปครีม, ท็อปปิ้ง',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setIngStyle(opt.id);
                        if (opt.id === 'piece') {
                          setIngCategory('topping');
                          setIngSize(25);
                        } else if (opt.id === 'liquid') {
                          setIngCategory('syrup');
                          setIngSize(1000);
                        } else {
                          setIngCategory('powder');
                          setIngSize(500);
                        }
                      }}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        ingStyle === opt.id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-bold">{opt.title}</div>
                      <div className="mt-0.5 text-[10px] text-slate-500">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className="font-semibold text-slate-700">ชื่อวัตถุดิบ / ท็อปปิ้ง *</span>
                  <input
                    type="text"
                    required
                    placeholder="เช่น ผงมัทฉะ / ไข่มุกต้มสุก / ซอสคาราเมล"
                    value={ingName}
                    onChange={(e) => setIngName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </label>

                <label>
                  <span className="font-semibold text-slate-700">ซื้อมาแพ็กละกี่บาท (฿)</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={ingPrice}
                    onChange={(e) => setIngPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-sm font-bold tabular-nums"
                  />
                </label>

                <label>
                  <span className="font-semibold text-slate-700">
                    {ingStyle === 'powder'
                      ? 'น้ำหนักทั้งถุง (กรัม)'
                      : ingStyle === 'liquid'
                        ? 'ปริมาตรทั้งขวด/กล่อง (มล.)'
                        : '1 แพ็กตักได้กี่ครั้ง / กี่ชิ้น'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={ingSize}
                    onChange={(e) => setIngSize(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-sm font-bold tabular-nums"
                  />
                </label>

                {ingStyle === 'powder' && (
                  <label className="sm:col-span-2">
                    <span className="font-semibold text-slate-700">
                      1 ช้อนโต๊ะ ตักได้กี่กรัม? (ทั่วไป 6–10 กรัม)
                    </span>
                    <input
                      type="number"
                      min={1}
                      step={0.5}
                      value={ingGramsPerTbsp}
                      onChange={(e) =>
                        setIngGramsPerTbsp(Math.max(1, Number(e.target.value) || 8))
                      }
                      className="mt-1 w-32 rounded-xl border border-slate-300 px-3 py-2 text-right text-sm font-bold tabular-nums"
                    />
                  </label>
                )}
              </div>

              {/* Live Cost Preview */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs text-indigo-950 tabular-nums">
                <div className="font-bold">คำนวณต้นทุนให้อัตโนมัติก่อนบันทึก:</div>
                <div className="mt-1 flex flex-wrap gap-4">
                  {ingStyle === 'powder' && (
                    <>
                      <span>
                        กรัมละ: <strong>{draftIngredientPreview.costPerBaseUnit.toFixed(4)} ฿</strong>
                      </span>
                      <span className="text-sm font-bold text-emerald-700">
                        ตกช้อนโต๊ะละ {(draftIngredientPreview.costPerTbsp ?? 0).toFixed(2)} ฿
                      </span>
                    </>
                  )}
                  {ingStyle === 'liquid' && (
                    <>
                      <span>
                        มล.ละ: <strong>{draftIngredientPreview.costPerBaseUnit.toFixed(4)} ฿</strong>
                      </span>
                      <span className="text-sm font-bold text-emerald-700">
                        ใส่ 30 มล. = {(draftIngredientPreview.costPerBaseUnit * 30).toFixed(2)} ฿
                      </span>
                    </>
                  )}
                  {ingStyle === 'piece' && (
                    <span className="text-sm font-bold text-emerald-700">
                      ตกตัก/ชิ้นละ {draftIngredientPreview.costPerBaseUnit.toFixed(2)} ฿
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  บันทึกวัตถุดิบนี้
                </button>
              </div>
            </form>
          )}

          {/* ================= MODE 3: EASY PACKAGING ================= */}
          {mode === 'packaging' && (
            <form onSubmit={handleSavePackaging} className="space-y-4">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
                <div className="mb-2 text-xs font-bold text-indigo-900">
                  เลือกจากของใช้ร้านน้ำยอดฮิตใน 1 คลิก:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PACKAGING_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => {
                        setPkgName(tpl.data.name);
                        setPkgPrice(tpl.data.packPrice);
                        setPkgQty(tpl.data.packQty);
                        setPkgUnitLabel(tpl.data.unitLabel);
                      }}
                      className="rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-800 hover:bg-indigo-600 hover:text-white"
                    >
                      {tpl.label} <span className="font-normal opacity-75">({tpl.hint})</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                <label className="sm:col-span-3">
                  <span className="font-semibold text-slate-700">ชื่อรายการแพ็กเกจ *</span>
                  <input
                    type="text"
                    required
                    placeholder="เช่น สติกเกอร์โลโก้ร้าน / หลอดไข่มุกใหญ่"
                    value={pkgName}
                    onChange={(e) => setPkgName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">ราคาซื้อต่อแพ็ก (฿)</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={pkgPrice}
                    onChange={(e) => setPkgPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-sm font-bold tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">ได้กี่ชิ้นในแพ็ก</span>
                  <input
                    type="number"
                    min={1}
                    value={pkgQty}
                    onChange={(e) => setPkgQty(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-sm font-bold tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">หน่วยเรียก</span>
                  <input
                    type="text"
                    value={pkgUnitLabel}
                    onChange={(e) => setPkgUnitLabel(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="sm:col-span-3">
                  <span className="font-semibold text-slate-700">ใช้กับเมนูกลุ่มไหน</span>
                  <select
                    value={pkgScope}
                    onChange={(e) => setPkgScope(e.target.value as PackagingScope)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                  >
                    <option value="all">เครื่องดื่มทุกขนาด (ทั้ง 16 และ 20 oz)</option>
                    <option value="20oz">เฉพาะแก้ว 20 oz</option>
                    <option value="16oz">เฉพาะแก้ว 16 oz</option>
                    <option value="fried">🍟/🍞 เฉพาะของทอด &amp; ขนมปัง (กล่อง / ซอส / ถุง)</option>
                  </select>
                </label>
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs text-indigo-950 tabular-nums">
                เพิ่มต้นทุนต่อแก้ว:{' '}
                <strong className="text-base text-indigo-700">
                  +{(pkgPrice / Math.max(1, pkgQty)).toFixed(2)} ฿ / แก้ว
                </strong>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  เพิ่มรายการแพ็กเกจ
                </button>
              </div>
            </form>
          )}

          {/* ================= MODE 4: EASY EQUIPMENT ================= */}
          {mode === 'equipment' && (
            <form onSubmit={handleSaveEquipment} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className="font-semibold text-slate-700">ชื่ออุปกรณ์ / รายการลงทุน *</span>
                  <input
                    type="text"
                    required
                    placeholder="เช่น ตู้เย็นเล็ก / เครื่องปั่น / โต๊ะพับเตรียมของ"
                    value={eqName}
                    onChange={(e) => setEqName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">ราคา (฿)</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={eqCost}
                    onChange={(e) => setEqCost(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-sm font-bold tabular-nums"
                  />
                </label>
                <label>
                  <span className="font-semibold text-slate-700">หมวดหมู่</span>
                  <input
                    type="text"
                    value={eqCategory}
                    onChange={(e) => setEqCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-emerald-950 tabular-nums">
                {extraBreakEvenCups !== null ? (
                  <>
                    รายการนี้ต้องขายเพิ่มประมาณ{' '}
                    <strong className="text-base text-emerald-700">
                      {extraBreakEvenCups.toLocaleString()} แก้ว
                    </strong>{' '}
                    เพื่อคืนทุน (คิดจากกำไรเฉลี่ย +{avgActiveProfitPerCup.toFixed(2)} ฿/แก้ว)
                  </>
                ) : (
                  'เพิ่มรายการนี้เข้าในงบลงทุนอุปกรณ์ (CAPEX)'
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  เพิ่มอุปกรณ์ลงทุน
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
