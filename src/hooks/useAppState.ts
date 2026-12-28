import { useCallback, useEffect, useState } from 'react';
import { APP_STATE_VERSION, DEFAULT_APP_STATE } from '../data/defaultData';
import {
  DEMO_7DAY_LOGS,
  MAKRO_INGREDIENT_OVERRIDES,
  MAKRO_PACKAGING_OVERRIDES,
  PRICING_PLAN_A_PRICES,
  PRICING_PLAN_B_PRICES,
  roundToFriendlyPrice,
} from '../data/presets';
import type { MenuMetrics } from '../lib/calculations';
import type {
  AppState,
  ComboSet,
  DailyLogEntry,
  EquipmentItem,
  GrabAdsSimConfig,
  HiddenCostConfig,
  Ingredient,
  MenuItem,
  PackagingItem,
  PromoSimConfig,
  StoreSettings,
} from '../types/costing';

const STORAGE_KEY = 'grabfood_drink_cost_v1';

function normalizeParsedState(parsed: Partial<AppState> | null | undefined): AppState {
  if (!parsed || typeof parsed !== 'object') return DEFAULT_APP_STATE;

  const isUpgradingFromV1 = (parsed.version ?? 1) < 2;
  const defaultMenuById = new Map(DEFAULT_APP_STATE.menus.map((m) => [m.id, m]));
  const defaultPkgById = new Map(DEFAULT_APP_STATE.packaging.map((p) => [p.id, p]));

  let menus =
    Array.isArray(parsed.menus) && parsed.menus.length > 0
      ? parsed.menus.map((m) => {
          const def = defaultMenuById.get(m.id);
          return {
            ...m,
            cupSize: m.cupSize ?? def?.cupSize ?? '20oz',
            active: m.active ?? true,
            salesMixPct: m.salesMixPct ?? def?.salesMixPct ?? 5,
            brewSteps: m.brewSteps ?? def?.brewSteps,
            extraCostPerCup: m.extraCostPerCup ?? 0,
            addOns: m.addOns ?? def?.addOns ?? [],
          };
        })
      : DEFAULT_APP_STATE.menus;

  if (isUpgradingFromV1 && !menus.some((m) => m.id === 'iced_coffee')) {
    const defCoffee = defaultMenuById.get('iced_coffee');
    if (defCoffee) {
      const lemonIdx = menus.findIndex((m) => m.id === 'lemon_tea');
      if (lemonIdx >= 0) {
        menus = [...menus.slice(0, lemonIdx + 1), defCoffee, ...menus.slice(lemonIdx + 1)];
      } else {
        menus = [...menus, defCoffee];
      }
    }
  }

  let ingredients =
    Array.isArray(parsed.ingredients) && parsed.ingredients.length > 0
      ? parsed.ingredients
      : DEFAULT_APP_STATE.ingredients;
  if (isUpgradingFromV1 && !ingredients.some((i) => i.id === 'coffee_powder')) {
    const defCoffeePowder = DEFAULT_APP_STATE.ingredients.find((i) => i.id === 'coffee_powder');
    if (defCoffeePowder) ingredients = [...ingredients, defCoffeePowder];
  }

  const parsedPackaging =
    Array.isArray(parsed.packaging) && parsed.packaging.length > 0
      ? parsed.packaging.map((p) => {
          const def = defaultPkgById.get(p.id);
          return {
            ...p,
            appliesTo:
              p.appliesTo ??
              def?.appliesTo ??
              (p.id === 'cup_20oz' || p.id === 'ice' ? '20oz' : 'all'),
          };
        })
      : DEFAULT_APP_STATE.packaging;

  let packaging = [...parsedPackaging];
  for (const requiredId of ['cup_16oz', 'ice_16oz', 'zip_ice_bag']) {
    if (!packaging.some((p) => p.id === requiredId)) {
      const def = defaultPkgById.get(requiredId);
      if (def) packaging = [...packaging, def];
    }
  }

  return {
    version: APP_STATE_VERSION,
    settings: { ...DEFAULT_APP_STATE.settings, ...(parsed.settings ?? {}) },
    ingredients,
    packaging,
    menus,
    hiddenCosts: { ...DEFAULT_APP_STATE.hiddenCosts, ...(parsed.hiddenCosts ?? {}) },
    equipment: Array.isArray(parsed.equipment) ? parsed.equipment : DEFAULT_APP_STATE.equipment,
    promoSim: { ...DEFAULT_APP_STATE.promoSim, ...(parsed.promoSim ?? {}) },
    combos: Array.isArray(parsed.combos) ? parsed.combos : DEFAULT_APP_STATE.combos,
    grabAdsSim: { ...DEFAULT_APP_STATE.grabAdsSim, ...(parsed.grabAdsSim ?? {}) },
    launchChecklist: {
      ...(DEFAULT_APP_STATE.launchChecklist ?? {}),
      ...(parsed.launchChecklist ?? {}),
    },
    dailyLogs: Array.isArray(parsed.dailyLogs) ? parsed.dailyLogs : [],
  };
}

function loadInitialState(isReadOnly: boolean): AppState {
  if (isReadOnly) return DEFAULT_APP_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return normalizeParsedState(parsed);
  } catch {
    return DEFAULT_APP_STATE;
  }
}

export function useAppState(options?: {
  isReadOnly?: boolean;
  hydrateFromSnapshotIfEmpty?: boolean;
}) {
  const isReadOnly = Boolean(options?.isReadOnly);
  const hydrateFromSnapshotIfEmpty = Boolean(options?.hydrateFromSnapshotIfEmpty);
  const [state, setState] = useState<AppState>(() => loadInitialState(isReadOnly));

  // Load latest published snapshot from ./shop-data.json when read-only, OR on first visit online when localStorage is empty
  useEffect(() => {
    const shouldFetch =
      isReadOnly ||
      (hydrateFromSnapshotIfEmpty &&
        typeof localStorage !== 'undefined' &&
        !localStorage.getItem(STORAGE_KEY));
    if (!shouldFetch) return;
    let cancelled = false;
    fetch(`./shop-data.json?t=${Date.now()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<AppState> | null) => {
        if (!cancelled && data && Array.isArray(data.menus) && Array.isArray(data.ingredients)) {
          setState(normalizeParsedState(data));
        }
      })
      .catch(() => {
        // Fallback silently to DEFAULT_APP_STATE
      });
    return () => {
      cancelled = true;
    };
  }, [isReadOnly, hydrateFromSnapshotIfEmpty]);

  // Local Editor mode: persist to localStorage
  useEffect(() => {
    if (isReadOnly) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, isReadOnly]);

  const mutate = useCallback(
    (updater: (prev: AppState) => AppState) => {
      if (isReadOnly) return;
      setState(updater);
    },
    [isReadOnly]
  );

  const updateSettings = useCallback(
    (patch: Partial<StoreSettings>) => {
      mutate((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    },
    [mutate]
  );

  const updateIngredient = useCallback(
    (id: string, patch: Partial<Ingredient>) => {
      mutate((prev) => ({
        ...prev,
        ingredients: prev.ingredients.map((ing) => (ing.id === id ? { ...ing, ...patch } : ing)),
      }));
    },
    [mutate]
  );

  const addIngredient = useCallback(
    (item: Ingredient) => {
      mutate((prev) => ({ ...prev, ingredients: [...prev.ingredients, item] }));
    },
    [mutate]
  );

  const deleteIngredient = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        ingredients: prev.ingredients.filter((ing) => ing.id !== id),
      }));
    },
    [mutate]
  );

  const updatePackaging = useCallback(
    (id: string, patch: Partial<PackagingItem>) => {
      mutate((prev) => ({
        ...prev,
        packaging: prev.packaging.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
    },
    [mutate]
  );

  const addPackaging = useCallback(
    (item: PackagingItem) => {
      mutate((prev) => ({ ...prev, packaging: [...prev.packaging, item] }));
    },
    [mutate]
  );

  const deletePackaging = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        packaging: prev.packaging.filter((p) => p.id !== id),
      }));
    },
    [mutate]
  );

  const applyMakroWholesalePreset = useCallback(() => {
    mutate((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing) => {
        const override = MAKRO_INGREDIENT_OVERRIDES[ing.id];
        return override ? { ...ing, ...override } : ing;
      }),
      packaging: prev.packaging.map((pkg) => {
        const override = MAKRO_PACKAGING_OVERRIDES[pkg.id];
        return override ? { ...pkg, ...override } : pkg;
      }),
    }));
  }, [mutate]);

  const restoreHandoffCostDefaults = useCallback(() => {
    mutate((prev) => ({
      ...prev,
      ingredients: DEFAULT_APP_STATE.ingredients,
      packaging: DEFAULT_APP_STATE.packaging,
    }));
  }, [mutate]);

  const updateMenu = useCallback(
    (id: string, patch: Partial<MenuItem>) => {
      mutate((prev) => ({
        ...prev,
        menus: prev.menus.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    [mutate]
  );

  const setAllMenusActive = useCallback(
    (active: boolean) => {
      mutate((prev) => ({
        ...prev,
        menus: prev.menus.map((m) => ({ ...m, active })),
      }));
    },
    [mutate]
  );

  const applyPricingPlan = useCallback(
    (plan: 'handoff' | 'promo_ready' | 'aezs', metricsList: MenuMetrics[]) => {
      const metricsMap = new Map(metricsList.map((m) => [m.menu.id, m]));
      mutate((prev) => ({
        ...prev,
        menus: prev.menus.map((menu) => {
          if (plan === 'handoff') {
            return {
              ...menu,
              sellingPrice: PRICING_PLAN_A_PRICES[menu.id] ?? menu.sellingPrice,
            };
          }
          if (plan === 'promo_ready') {
            return {
              ...menu,
              sellingPrice:
                PRICING_PLAN_B_PRICES[menu.id] ?? roundToFriendlyPrice(menu.sellingPrice + 8),
            };
          }
          const m = metricsMap.get(menu.id);
          return {
            ...menu,
            sellingPrice: m ? roundToFriendlyPrice(m.aezsFormulaPrice) : menu.sellingPrice,
          };
        }),
      }));
    },
    [mutate]
  );

  const addMenu = useCallback(
    (item: MenuItem) => {
      mutate((prev) => ({ ...prev, menus: [...prev.menus, item] }));
    },
    [mutate]
  );

  const deleteMenu = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        menus: prev.menus.filter((m) => m.id !== id),
      }));
    },
    [mutate]
  );

  const updateHiddenCosts = useCallback(
    (patch: Partial<HiddenCostConfig>) => {
      mutate((prev) => ({ ...prev, hiddenCosts: { ...prev.hiddenCosts, ...patch } }));
    },
    [mutate]
  );

  const updateEquipment = useCallback(
    (id: string, patch: Partial<EquipmentItem>) => {
      mutate((prev) => ({
        ...prev,
        equipment: prev.equipment.map((eq) => (eq.id === id ? { ...eq, ...patch } : eq)),
      }));
    },
    [mutate]
  );

  const addEquipment = useCallback(
    (item: EquipmentItem) => {
      mutate((prev) => ({ ...prev, equipment: [...prev.equipment, item] }));
    },
    [mutate]
  );

  const deleteEquipment = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        equipment: prev.equipment.filter((eq) => eq.id !== id),
      }));
    },
    [mutate]
  );

  const updatePromoSim = useCallback(
    (patch: Partial<PromoSimConfig>) => {
      mutate((prev) => ({ ...prev, promoSim: { ...prev.promoSim, ...patch } }));
    },
    [mutate]
  );

  const updateCombo = useCallback(
    (id: string, patch: Partial<ComboSet>) => {
      mutate((prev) => ({
        ...prev,
        combos: prev.combos.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    },
    [mutate]
  );

  const addCombo = useCallback(
    (combo: ComboSet) => {
      mutate((prev) => ({ ...prev, combos: [...prev.combos, combo] }));
    },
    [mutate]
  );

  const deleteCombo = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        combos: prev.combos.filter((c) => c.id !== id),
      }));
    },
    [mutate]
  );

  const updateGrabAdsSim = useCallback(
    (patch: Partial<GrabAdsSimConfig>) => {
      mutate((prev) => ({ ...prev, grabAdsSim: { ...prev.grabAdsSim, ...patch } }));
    },
    [mutate]
  );

  const toggleChecklistItem = useCallback(
    (id: string) => {
      mutate((prev) => {
        const current = prev.launchChecklist ?? {};
        return {
          ...prev,
          launchChecklist: { ...current, [id]: !current[id] },
        };
      });
    },
    [mutate]
  );

  const addDailyLog = useCallback(
    (entry: DailyLogEntry) => {
      mutate((prev) => ({
        ...prev,
        dailyLogs: [...(prev.dailyLogs ?? []), entry],
      }));
    },
    [mutate]
  );

  const addDailyLogsBulk = useCallback(
    (entries: DailyLogEntry[]) => {
      if (entries.length === 0) return;
      mutate((prev) => ({
        ...prev,
        dailyLogs: [...(prev.dailyLogs ?? []), ...entries],
      }));
    },
    [mutate]
  );

  const deleteDailyLog = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        dailyLogs: (prev.dailyLogs ?? []).filter((d) => d.id !== id),
      }));
    },
    [mutate]
  );

  const loadDemoDailyLogs = useCallback(() => {
    mutate((prev) => ({
      ...prev,
      dailyLogs: DEMO_7DAY_LOGS,
    }));
  }, [mutate]);

  const clearDailyLogs = useCallback(() => {
    mutate((prev) => ({
      ...prev,
      dailyLogs: [],
    }));
  }, [mutate]);

  const resetDefaults = useCallback(() => {
    if (isReadOnly) return;
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_APP_STATE);
  }, [isReadOnly]);

  const exportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grabfood-drink-cost-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const applySyncedState = useCallback(
    (parsed: Partial<AppState>) => {
      if (isReadOnly) return;
      setState(normalizeParsedState(parsed));
    },
    [isReadOnly]
  );

  const importJson = useCallback(
    (jsonText: string): boolean => {
      if (isReadOnly) return false;
      try {
        const parsed = JSON.parse(jsonText) as Partial<AppState>;
        if (!parsed || !Array.isArray(parsed.menus) || !Array.isArray(parsed.ingredients)) {
          return false;
        }
        applySyncedState(parsed);
        return true;
      } catch {
        return false;
      }
    },
    [applySyncedState, isReadOnly]
  );

  return {
    state,
    updateSettings,
    updateIngredient,
    addIngredient,
    deleteIngredient,
    updatePackaging,
    addPackaging,
    deletePackaging,
    applyMakroWholesalePreset,
    restoreHandoffCostDefaults,
    updateMenu,
    setAllMenusActive,
    applyPricingPlan,
    addMenu,
    deleteMenu,
    updateHiddenCosts,
    updateEquipment,
    addEquipment,
    deleteEquipment,
    updatePromoSim,
    updateCombo,
    addCombo,
    deleteCombo,
    updateGrabAdsSim,
    toggleChecklistItem,
    addDailyLog,
    addDailyLogsBulk,
    deleteDailyLog,
    loadDemoDailyLogs,
    clearDailyLogs,
    applySyncedState,
    resetDefaults,
    exportJson,
    importJson,
  };
}
