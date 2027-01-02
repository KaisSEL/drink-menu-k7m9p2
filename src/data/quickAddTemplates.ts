import type {
  CupSize,
  Ingredient,
  MenuAddOn,
  MenuCategory,
  PackagingItem,
  RecipeLine,
} from '../types/costing';

export interface QuickIngredientTemplate {
  id: string;
  label: string;
  hint: string;
  data: Omit<Ingredient, 'isEstimated'>;
}

export const QUICK_INGREDIENT_TEMPLATES: QuickIngredientTemplate[] = [
  {
    id: 'matcha',
    label: 'ผงมัทฉะ',
    hint: '180บ./100ก.',
    data: {
      id: 'matcha',
      name: 'ผงมัทฉะ',
      category: 'powder',
      packPrice: 180,
      packSize: 100,
      packUnit: 'g',
      calcUnit: 'g',
      gramsPerTbsp: 5,
      note: '1 ชต. ≈ 5 ก.',
    },
  },
  {
    id: 'ovaltine',
    label: 'ผงโอวัลติน',
    hint: '145บ./1,000ก.',
    data: {
      id: 'ovaltine',
      name: 'ผงโอวัลติน',
      category: 'powder',
      packPrice: 145,
      packSize: 1000,
      packUnit: 'g',
      calcUnit: 'g',
      gramsPerTbsp: 10,
      note: '1 ชต. ≈ 10 ก.',
    },
  },
  {
    id: 'thai_coffee',
    label: 'ผงกาแฟโบราณ',
    hint: '135บ./400ก.',
    data: {
      id: 'thai_coffee',
      name: 'ผงกาแฟโบราณ',
      category: 'powder',
      packPrice: 135,
      packSize: 400,
      packUnit: 'g',
      calcUnit: 'g',
      gramsPerTbsp: 8,
      note: '1 ชต. ≈ 8 ก.',
    },
  },
  {
    id: 'boba_pearl',
    label: 'ไข่มุกต้มสุก',
    hint: '65บ./25ตัก',
    data: {
      id: 'boba_pearl',
      name: 'ไข่มุกต้มสุก',
      category: 'topping',
      packPrice: 65,
      packSize: 25,
      packUnit: 'piece',
      calcUnit: 'piece',
      note: '1 ถุงต้มได้ ~25 ตัก (2.60 บ./ตัก)',
    },
  },
  {
    id: 'konjac_boba',
    label: 'บุกบราวน์ชูการ์',
    hint: '75บ./30ตัก',
    data: {
      id: 'konjac_boba',
      name: 'บุกบราวน์ชูการ์',
      category: 'topping',
      packPrice: 75,
      packSize: 30,
      packUnit: 'piece',
      calcUnit: 'piece',
      note: '1 ถุงตักได้ ~30 ตัก (2.50 บ./ตัก)',
    },
  },
  {
    id: 'honey',
    label: 'น้ำผึ้งแท้',
    hint: '150บ./1,000มล.',
    data: {
      id: 'honey',
      name: 'น้ำผึ้งแท้',
      category: 'syrup',
      packPrice: 150,
      packSize: 1000,
      packUnit: 'ml',
      calcUnit: 'ml',
      note: 'ขวด 1,000 มล.',
    },
  },
  {
    id: 'whip_cream',
    label: 'วิปครีม / ครีมชีส',
    hint: '120บ./25ช้อน',
    data: {
      id: 'whip_cream',
      name: 'วิปครีม / ครีมชีส',
      category: 'topping',
      packPrice: 120,
      packSize: 25,
      packUnit: 'piece',
      calcUnit: 'piece',
      note: 'เฉลี่ย ~25 แก้ว/แพ็ก',
    },
  },
  {
    id: 'nuggets_frozen',
    label: 'นักเก็ตไก่แช่แข็ง',
    hint: '149บ./1กก.',
    data: {
      id: 'nuggets_frozen',
      name: 'นักเก็ตไก่แช่แข็ง (ถุง 1 กก.)',
      category: 'topping',
      packPrice: 149,
      packSize: 1000,
      packUnit: 'g',
      calcUnit: 'g',
      note: '1 ชุด (6 ชิ้น) ≈ 120 ก. (≈ 17.88 บ.)',
    },
  },
  {
    id: 'popcorn_chicken_frozen',
    label: 'ไก่ป๊อปแช่แข็ง',
    hint: '155บ./1กก.',
    data: {
      id: 'popcorn_chicken_frozen',
      name: 'ไก่ป๊อปแช่แข็ง (ถุง 1 กก.)',
      category: 'topping',
      packPrice: 155,
      packSize: 1000,
      packUnit: 'g',
      calcUnit: 'g',
      note: '1 ชุด ≈ 120 ก. (≈ 18.60 บ.)',
    },
  },
  {
    id: 'cheese_balls_frozen',
    label: 'ชีสบอลแช่แข็ง',
    hint: '139บ./500ก.',
    data: {
      id: 'cheese_balls_frozen',
      name: 'ชีสบอลแช่แข็ง (ถุง 500 ก.)',
      category: 'topping',
      packPrice: 139,
      packSize: 500,
      packUnit: 'g',
      calcUnit: 'g',
      note: '1 ชุด (5 ลูก) ≈ 80 ก. (≈ 22.24 บ.)',
    },
  },
  {
    id: 'red_sausage_frozen',
    label: 'ไส้กรอกแดงทอด',
    hint: '95บ./1กก.',
    data: {
      id: 'red_sausage_frozen',
      name: 'ไส้กรอกแดง (ถุง 1 กก.)',
      category: 'topping',
      packPrice: 95,
      packSize: 1000,
      packUnit: 'g',
      calcUnit: 'g',
      note: '1 ชุด ≈ 130 ก. (≈ 12.35 บ.)',
    },
  },
  {
    id: 'toast_bread',
    label: '🍞 ขนมปังแผ่นหนา',
    hint: '45บ./20แผ่น',
    data: {
      id: 'toast_bread',
      name: 'ขนมปังแผ่นหนา (แถว 20 แผ่น)',
      category: 'topping',
      packPrice: 45,
      packSize: 20,
      packUnit: 'piece',
      calcUnit: 'piece',
      note: 'ตกแผ่นละ 2.25 บ. (ใส่จำนวนกี่แผ่น/กี่ชิ้นในสูตรได้เลย)',
    },
  },
  {
    id: 'butter_spread',
    label: '🧈 เนยสด / มาการีน',
    hint: '85บ./500ก.',
    data: {
      id: 'butter_spread',
      name: 'เนยสด / มาการีนทาขนมปัง (500 ก.)',
      category: 'dairy',
      packPrice: 85,
      packSize: 500,
      packUnit: 'g',
      calcUnit: 'g',
      gramsPerTbsp: 10,
      note: '1 ชต. ≈ 10 ก. (≈ 1.70 บ.)',
    },
  },
  {
    id: 'pandan_custard',
    label: '🟢 สังขยาใบเตย / ชาไทย',
    hint: '95บ./500ก.',
    data: {
      id: 'pandan_custard',
      name: 'สังขยาใบเตย / ชาไทย (ถุง 500 ก.)',
      category: 'topping',
      packPrice: 95,
      packSize: 500,
      packUnit: 'g',
      calcUnit: 'g',
      gramsPerTbsp: 15,
      note: '1 ชต. ≈ 15 ก. (≈ 2.85 บ.)',
    },
  },
  {
    id: 'chocolate_spread',
    label: '🍫 ช็อกโกแลตสเปรด',
    hint: '135บ./350ก.',
    data: {
      id: 'chocolate_spread',
      name: 'ช็อกโกแลตสเปรดทาขนมปัง (350 ก.)',
      category: 'topping',
      packPrice: 135,
      packSize: 350,
      packUnit: 'g',
      calcUnit: 'g',
      gramsPerTbsp: 15,
      note: '1 ชต. ≈ 15 ก. (≈ 5.79 บ.)',
    },
  },
  {
    id: 'oat_milk',
    label: 'นมโอ๊ต',
    hint: '115บ./1,000มล.',
    data: {
      id: 'oat_milk',
      name: 'นมโอ๊ต',
      category: 'dairy',
      packPrice: 115,
      packSize: 1000,
      packUnit: 'ml',
      calcUnit: 'ml',
      note: 'กล่อง 1,000 มล.',
    },
  },
];

export interface QuickPackagingTemplate {
  label: string;
  hint: string;
  data: Omit<PackagingItem, 'id' | 'active' | 'isEstimated'>;
}

export const QUICK_PACKAGING_TEMPLATES: QuickPackagingTemplate[] = [
  {
    label: 'สติกเกอร์โลโก้ร้าน',
    hint: '120บ./200ดวง',
    data: {
      name: 'สติกเกอร์โลโก้ร้าน',
      packPrice: 120,
      packQty: 200,
      unitLabel: 'ดวง',
      note: 'ติดหน้าแก้วเพิ่มความน่าเชื่อถือ',
    },
  },
  {
    label: 'หลอดไข่มุกใหญ่',
    hint: '45บ./100เส้น',
    data: {
      name: 'หลอดไข่มุกใหญ่',
      packPrice: 45,
      packQty: 100,
      unitLabel: 'เส้น',
      note: 'สำหรับเมนูใส่ไข่มุก/บุก',
    },
  },
  {
    label: 'ปลอกกระดาษสวมแก้ว',
    hint: '75บ./100ชิ้น',
    data: {
      name: 'ปลอกกระดาษสวมแก้ว',
      packPrice: 75,
      packQty: 100,
      unitLabel: 'ชิ้น',
      note: 'กันไอน้ำและดูพรีเมียมขึ้น',
    },
  },
  {
    label: 'ฝาเรียบยกดื่ม',
    hint: '65บ./100ชิ้น',
    data: {
      name: 'ฝาเรียบยกดื่ม',
      packPrice: 65,
      packQty: 100,
      unitLabel: 'ชิ้น',
      note: 'เหมาะสำหรับเมนูวิปครีม/ครีมชีส',
    },
  },
];

export interface QuickMenuTemplate {
  id: string;
  name: string;
  category: MenuCategory;
  cupSize: CupSize;
  sellingPrice: number;
  waterNote?: string;
  recipe: RecipeLine[];
  requiredTemplateIngredientIds?: string[];
}

export const QUICK_MENU_TEMPLATES: QuickMenuTemplate[] = [
  {
    id: 'tpl_ovaltine',
    name: 'โอวัลตินเย็น',
    category: 'cocoa',
    cupSize: '20oz',
    sellingPrice: 55,
    waterNote: 'น้ำร้อน 100 มล.',
    recipe: [
      { ingredientId: 'ovaltine', amount: 3, unit: 'tbsp' },
      { ingredientId: 'dreamy', amount: 1, unit: 'tbsp' },
      { ingredientId: 'sweetened_cond', amount: 35, unit: 'ml' },
      { ingredientId: 'evap_milk', amount: 30, unit: 'ml' },
    ],
    requiredTemplateIngredientIds: ['ovaltine'],
  },
  {
    id: 'tpl_matcha',
    name: 'มัทฉะลาเต้เย็น',
    category: 'tea',
    cupSize: '20oz',
    sellingPrice: 60,
    recipe: [
      { ingredientId: 'matcha', amount: 1.5, unit: 'tbsp' },
      { ingredientId: 'fresh_milk', amount: 150, unit: 'ml' },
      { ingredientId: 'sweetened_cond', amount: 35, unit: 'ml' },
      { ingredientId: 'evap_milk', amount: 30, unit: 'ml' },
    ],
    requiredTemplateIngredientIds: ['matcha'],
  },
  {
    id: 'tpl_coffee',
    name: 'กาแฟเย็นโบราณ',
    category: 'coffee',
    cupSize: '16oz',
    sellingPrice: 49,
    waterNote: 'น้ำร้อน 120 มล.',
    recipe: [
      { ingredientId: 'thai_coffee', amount: 2, unit: 'tbsp' },
      { ingredientId: 'brown_sugar', amount: 1, unit: 'tbsp' },
      { ingredientId: 'sweetened_cond', amount: 35, unit: 'ml' },
      { ingredientId: 'evap_milk', amount: 30, unit: 'ml' },
    ],
    requiredTemplateIngredientIds: ['thai_coffee'],
  },
  {
    id: 'tpl_thai_tea_boba',
    name: 'ชาไทยไข่มุก',
    category: 'tea',
    cupSize: '20oz',
    sellingPrice: 55,
    recipe: [
      { ingredientId: 'thai_tea', amount: 2.5, unit: 'tbsp' },
      { ingredientId: 'dreamy', amount: 1, unit: 'tbsp' },
      { ingredientId: 'brown_sugar', amount: 1, unit: 'tbsp' },
      { ingredientId: 'sweetened_cond', amount: 30, unit: 'ml' },
      { ingredientId: 'evap_milk', amount: 30, unit: 'ml' },
      { ingredientId: 'boba_pearl', amount: 1, unit: 'piece' },
    ],
    requiredTemplateIngredientIds: ['boba_pearl'],
  },
  {
    id: 'tpl_honey_lime_soda',
    name: 'น้ำผึ้งมะนาวโซดา',
    category: 'soda',
    cupSize: '20oz',
    sellingPrice: 49,
    recipe: [
      { ingredientId: 'honey', amount: 35, unit: 'ml' },
      { ingredientId: 'lime', amount: 25, unit: 'ml' },
      { ingredientId: 'soda', amount: 150, unit: 'ml' },
    ],
    requiredTemplateIngredientIds: ['honey'],
  },
  {
    id: 'tpl_orange_soda',
    name: '🍊 ส้มโซดา',
    category: 'soda',
    cupSize: '20oz',
    sellingPrice: 39,
    recipe: [
      { ingredientId: 'orange_syrup', amount: 45, unit: 'ml' },
      { ingredientId: 'soda', amount: 165, unit: 'ml' },
    ],
  },
  {
    id: 'tpl_french_fries',
    name: '🍟 เฟรนช์ฟรายส์ทอด',
    category: 'fried',
    cupSize: '20oz',
    sellingPrice: 49,
    recipe: [
      { ingredientId: 'fries_frozen', amount: 150, unit: 'g' },
      { ingredientId: 'frying_oil', amount: 30, unit: 'ml' },
      { ingredientId: 'cheese_powder', amount: 0.5, unit: 'tbsp' },
    ],
  },
  {
    id: 'tpl_fried_wonton',
    name: '🥟 เกี๊ยวทอดกรอบ + น้ำจิ้มบ๊วย',
    category: 'fried',
    cupSize: '20oz',
    sellingPrice: 45,
    recipe: [
      { ingredientId: 'wonton_wrapper', amount: 100, unit: 'g' },
      { ingredientId: 'plum_sauce', amount: 30, unit: 'g' },
      { ingredientId: 'frying_oil', amount: 25, unit: 'ml' },
    ],
  },
  {
    id: 'tpl_nuggets',
    name: '🍗 นักเก็ตไก่ (6 ชิ้น)',
    category: 'fried',
    cupSize: '20oz',
    sellingPrice: 59,
    recipe: [
      { ingredientId: 'nuggets_frozen', amount: 120, unit: 'g' },
      { ingredientId: 'frying_oil', amount: 30, unit: 'ml' },
    ],
    requiredTemplateIngredientIds: ['nuggets_frozen'],
  },
  {
    id: 'tpl_popcorn_chicken',
    name: '🍿 ไก่ป๊อปทอดกรอบ',
    category: 'fried',
    cupSize: '20oz',
    sellingPrice: 59,
    recipe: [
      { ingredientId: 'popcorn_chicken_frozen', amount: 120, unit: 'g' },
      { ingredientId: 'frying_oil', amount: 30, unit: 'ml' },
      { ingredientId: 'cheese_powder', amount: 0.5, unit: 'tbsp' },
    ],
    requiredTemplateIngredientIds: ['popcorn_chicken_frozen'],
  },
  {
    id: 'tpl_cheese_balls',
    name: '🧀 ชีสบอล (5 ลูก)',
    category: 'fried',
    cupSize: '20oz',
    sellingPrice: 59,
    recipe: [
      { ingredientId: 'cheese_balls_frozen', amount: 80, unit: 'g' },
      { ingredientId: 'frying_oil', amount: 25, unit: 'ml' },
    ],
    requiredTemplateIngredientIds: ['cheese_balls_frozen'],
  },
  {
    id: 'tpl_red_sausage',
    name: '🌭 ไส้กรอกแดงทอดกรอบ',
    category: 'fried',
    cupSize: '20oz',
    sellingPrice: 45,
    recipe: [
      { ingredientId: 'red_sausage_frozen', amount: 130, unit: 'g' },
      { ingredientId: 'frying_oil', amount: 25, unit: 'ml' },
    ],
    requiredTemplateIngredientIds: ['red_sausage_frozen'],
  },
  {
    id: 'tpl_toast_butter_milk',
    name: '🍞 ขนมปังปิ้งเนยนม (2 แผ่น)',
    category: 'other',
    cupSize: '20oz',
    sellingPrice: 39,
    recipe: [
      { ingredientId: 'toast_bread', amount: 2, unit: 'piece' },
      { ingredientId: 'butter_spread', amount: 1, unit: 'tbsp' },
      { ingredientId: 'sweetened_cond', amount: 25, unit: 'ml' },
    ],
    requiredTemplateIngredientIds: ['toast_bread', 'butter_spread'],
  },
  {
    id: 'tpl_toast_butter_sugar',
    name: '🍞 ขนมปังปิ้งเนยน้ำตาล (2 แผ่น)',
    category: 'other',
    cupSize: '20oz',
    sellingPrice: 35,
    recipe: [
      { ingredientId: 'toast_bread', amount: 2, unit: 'piece' },
      { ingredientId: 'butter_spread', amount: 1, unit: 'tbsp' },
      { ingredientId: 'white_sugar', amount: 1, unit: 'tbsp' },
    ],
    requiredTemplateIngredientIds: ['toast_bread', 'butter_spread'],
  },
  {
    id: 'tpl_toast_custard',
    name: '🍞 ขนมปังปิ้งสังขยา (2 แผ่น)',
    category: 'other',
    cupSize: '20oz',
    sellingPrice: 45,
    recipe: [
      { ingredientId: 'toast_bread', amount: 2, unit: 'piece' },
      { ingredientId: 'butter_spread', amount: 1, unit: 'tbsp' },
      { ingredientId: 'pandan_custard', amount: 2, unit: 'tbsp' },
    ],
    requiredTemplateIngredientIds: ['toast_bread', 'butter_spread', 'pandan_custard'],
  },
  {
    id: 'tpl_toast_blueberry',
    name: '🍞 ขนมปังปิ้งบลูเบอร์รี่',
    category: 'other',
    cupSize: '20oz',
    sellingPrice: 45,
    recipe: [
      { ingredientId: 'toast_bread', amount: 2, unit: 'piece' },
      { ingredientId: 'butter_spread', amount: 1, unit: 'tbsp' },
      { ingredientId: 'blueberry_filling', amount: 30, unit: 'g' },
    ],
    requiredTemplateIngredientIds: ['toast_bread', 'butter_spread'],
  },
  {
    id: 'tpl_toast_chocolate',
    name: '🍞 ขนมปังปิ้งช็อกโกแลต',
    category: 'other',
    cupSize: '20oz',
    sellingPrice: 45,
    recipe: [
      { ingredientId: 'toast_bread', amount: 2, unit: 'piece' },
      { ingredientId: 'butter_spread', amount: 1, unit: 'tbsp' },
      { ingredientId: 'chocolate_filling', amount: 30, unit: 'g' },
    ],
    requiredTemplateIngredientIds: ['toast_bread', 'butter_spread'],
  },
];

export const QUICK_ADDON_PRESETS: Omit<MenuAddOn, 'id' | 'enabled'>[] = [
  { name: 'แยกน้ำแข็งใส่ถุงซิป', extraPrice: 3, extraCost: 0.55 },
  { name: 'เพิ่มช็อตโกโก้/ชาเข้มข้น', extraPrice: 10, extraCost: 3.0 },
  { name: 'เพิ่มไข่มุกต้มสุก (1 ตัก)', extraPrice: 10, extraCost: 2.6 },
  { name: 'เพิ่มวิปครีม / ครีมชีส', extraPrice: 15, extraCost: 4.8 },
  { name: 'เพิ่มน้ำมะนาวสด (+15 มล.)', extraPrice: 10, extraCost: 3.43 },
];
