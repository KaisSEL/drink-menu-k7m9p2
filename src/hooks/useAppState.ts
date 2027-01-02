import { useCallback, useEffect, useRef, useState } from 'react';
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
import {
  clearCloudActivityLogs,
  fetchCloudWorkspace,
  getDeviceId,
  getDeviceLabel,
  pushCloudWorkspace,
  subscribeCloudSync,
  upsertCloudActivityLog,
  type CloudSyncStatus,
} from '../lib/supabaseClient';
import type {
  ActivityCategory,
  ActivityLogEntry,
  AppState,
  CashReturnEntry,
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
const MAX_ACTIVITY_LOGS = 200;

function appendActivity(
  prevLogs: ActivityLogEntry[] | undefined,
  category: ActivityCategory,
  summary: string,
  coalesceKey?: string
): ActivityLogEntry[] {
  const existing = prevLogs ?? [];
  const nowIso = new Date().toISOString();

  if (
    coalesceKey &&
    existing.length > 0 &&
    existing[0].coalesceKey === coalesceKey &&
    Date.now() - Date.parse(existing[0].timestamp) < 8000
  ) {
    return [
      { ...existing[0], timestamp: nowIso, summary },
      ...existing.slice(1),
    ];
  }

  const nextEntry: ActivityLogEntry = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    category,
    summary,
    deviceLabel: getDeviceLabel(),
    coalesceKey,
  };
  return [nextEntry, ...existing].slice(0, MAX_ACTIVITY_LOGS);
}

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
          const migratedName =
            p.id === 'lid_or_film' && p.name === 'ฝาแก้ว / ฟิล์มซีลปากแก้ว'
              ? 'ฝาแก้ว'
              : p.name;
          return {
            ...p,
            name: migratedName,
            appliesTo:
              p.appliesTo ??
              def?.appliesTo ??
              (p.id === 'cup_20oz' || p.id === 'ice' ? '20oz' : 'all'),
          };
        })
      : DEFAULT_APP_STATE.packaging;

  let packaging = [...parsedPackaging];
  if (!packaging.some((p) => p.id === 'seal_film')) {
    const defSealFilm = defaultPkgById.get('seal_film');
    if (defSealFilm) {
      const lidIdx = packaging.findIndex((p) => p.id === 'lid_or_film');
      if (lidIdx >= 0) {
        packaging = [
          ...packaging.slice(0, lidIdx + 1),
          defSealFilm,
          ...packaging.slice(lidIdx + 1),
        ];
      } else {
        packaging = [...packaging, defSealFilm];
      }
    }
  }
  for (const requiredId of ['cup_16oz', 'ice_16oz']) {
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
    cashReturns: Array.isArray(parsed.cashReturns) ? parsed.cashReturns : [],
    activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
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
  enableCloudSync?: boolean;
}) {
  const isReadOnly = Boolean(options?.isReadOnly);
  const hydrateFromSnapshotIfEmpty = Boolean(options?.hydrateFromSnapshotIfEmpty);
  const enableCloudSync = options?.enableCloudSync !== false;

  const [state, setState] = useState<AppState>(() => loadInitialState(isReadOnly));
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>(
    enableCloudSync ? 'connecting' : 'offline'
  );

  const deviceIdRef = useRef<string>(getDeviceId());
  const saveTimerRef = useRef<number | null>(null);
  const logTimerRef = useRef<number | null>(null);
  const latestStateRef = useRef<AppState>(state);
  latestStateRef.current = state;

  // Load initial snapshot from Supabase Cloud + subscribe to Realtime multi-device sync
  useEffect(() => {
    if (!enableCloudSync) return;
    let cancelled = false;

    void fetchCloudWorkspace().then(async (cloud) => {
      if (cancelled) return;
      if (cloud && cloud.stateJson && Array.isArray(cloud.stateJson.menus)) {
        setState(
          normalizeParsedState({
            ...cloud.stateJson,
            activityLogs: cloud.activityLogs,
          })
        );
        setCloudSyncStatus('synced');
      } else if (cloud && !cloud.stateJson) {
        // First time ever: seed Supabase with current shop data
        const ok = await pushCloudWorkspace(latestStateRef.current, deviceIdRef.current);
        if (!cancelled) {
          setCloudSyncStatus(ok ? 'synced' : 'offline');
        }
      } else {
        setCloudSyncStatus('offline');
      }
    });

    const unsubscribe = subscribeCloudSync(deviceIdRef.current, {
      onRemoteWorkspace: (remoteJson) => {
        if (cancelled) return;
        setState((prev) =>
          normalizeParsedState({
            ...remoteJson,
            activityLogs: prev.activityLogs ?? [],
          })
        );
        setCloudSyncStatus('synced');
      },
      onRemoteActivityUpsert: (entry) => {
        if (cancelled) return;
        setState((prev) => {
          const existing = prev.activityLogs ?? [];
          const filtered = existing.filter((l) => l.id !== entry.id);
          const merged = [entry, ...filtered]
            .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
            .slice(0, MAX_ACTIVITY_LOGS);
          return { ...prev, activityLogs: merged };
        });
      },
      onRemoteActivityDelete: (id) => {
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          activityLogs: (prev.activityLogs ?? []).filter((l) => l.id !== id),
        }));
      },
      onStatusChange: (connected) => {
        if (!cancelled && connected) {
          setCloudSyncStatus((s) => (s === 'saving' ? 'saving' : 'synced'));
        }
      },
    });

    return () => {
      cancelled = true;
      unsubscribe();
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (logTimerRef.current) window.clearTimeout(logTimerRef.current);
    };
  }, [enableCloudSync]);

  // Fallback static snapshot hydration only when cloud sync is disabled
  useEffect(() => {
    if (enableCloudSync) return;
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
  }, [isReadOnly, hydrateFromSnapshotIfEmpty, enableCloudSync]);

  // Persist to localStorage
  useEffect(() => {
    if (isReadOnly) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, isReadOnly]);

  const scheduleCloudPush = useCallback(
    (nextState: AppState, latestLog?: ActivityLogEntry) => {
      if (!enableCloudSync) return;
      setCloudSyncStatus('saving');

      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        void pushCloudWorkspace(nextState, deviceIdRef.current).then((ok) => {
          setCloudSyncStatus(ok ? 'synced' : 'offline');
        });
      }, 450);

      if (latestLog) {
        if (logTimerRef.current) window.clearTimeout(logTimerRef.current);
        logTimerRef.current = window.setTimeout(() => {
          void upsertCloudActivityLog(latestLog);
        }, 450);
      }
    },
    [enableCloudSync]
  );

  const mutate = useCallback(
    (updater: (prev: AppState) => AppState) => {
      if (isReadOnly) return;
      setState((prev) => {
        const next = updater(prev);
        const prevTop = prev.activityLogs?.[0];
        const nextTop = next.activityLogs?.[0];
        const logChanged =
          nextTop &&
          (!prevTop ||
            prevTop.id !== nextTop.id ||
            prevTop.summary !== nextTop.summary ||
            prevTop.timestamp !== nextTop.timestamp);
        scheduleCloudPush(next, logChanged ? nextTop : undefined);
        return next;
      });
    },
    [isReadOnly, scheduleCloudPush]
  );

  const updateSettings = useCallback(
    (patch: Partial<StoreSettings>) => {
      mutate((prev) => {
        const nextSettings = { ...prev.settings, ...patch };
        const platformLabel =
          patch.platform === 'lineman'
            ? 'LINE MAN'
            : patch.platform === 'shopeefood'
              ? 'ShopeeFood'
              : patch.platform === 'grab'
                ? 'GrabFood'
                : null;
        const summary = platformLabel
          ? `สลับแอปเป็น ${platformLabel} (GP ${nextSettings.gpPercent}% + VAT ${nextSettings.vatOnGpPercent}%)`
          : patch.gpPercent !== undefined
            ? `ปรับค่า GP เป็น ${patch.gpPercent}%`
            : 'ปรับตั้งค่าร้าน / กำไรเป้าหมาย';
        return {
          ...prev,
          settings: nextSettings,
          activityLogs: appendActivity(prev.activityLogs, 'settings', summary, 'settings'),
        };
      });
    },
    [mutate]
  );

  const updateIngredient = useCallback(
    (id: string, patch: Partial<Ingredient>) => {
      mutate((prev) => {
        const current = prev.ingredients.find((i) => i.id === id);
        const name = patch.name ?? current?.name ?? id;
        let summary = `แก้ไขวัตถุดิบ "${name}"`;
        let key = `ing:${id}`;
        if (patch.name !== undefined && current && patch.name !== current.name) {
          summary = `เปลี่ยนชื่อวัตถุดิบเป็น "${patch.name}"`;
          key = `ing:name:${id}`;
        } else if (patch.packPrice !== undefined) {
          summary = `แก้ราคาวัตถุดิบ "${name}" เป็น ${patch.packPrice} บ.`;
          key = `ing:price:${id}`;
        } else if (patch.packSize !== undefined) {
          summary = `แก้ขนาดวัตถุดิบ "${name}" เป็น ${patch.packSize} ${current?.packUnit ?? ''}`.trim();
          key = `ing:size:${id}`;
        }
        const nextPatch: Partial<Ingredient> =
          patch.packPrice !== undefined && patch.packPrice > 0 && patch.isEstimated === undefined
            ? { ...patch, isEstimated: false }
            : patch;
        return {
          ...prev,
          ingredients: prev.ingredients.map((ing) => (ing.id === id ? { ...ing, ...nextPatch } : ing)),
          activityLogs: appendActivity(prev.activityLogs, 'ingredient', summary, key),
        };
      });
    },
    [mutate]
  );

  const addIngredient = useCallback(
    (item: Ingredient) => {
      mutate((prev) => ({
        ...prev,
        ingredients: [...prev.ingredients, item],
        activityLogs: appendActivity(
          prev.activityLogs,
          'ingredient',
          `เพิ่มวัตถุดิบใหม่ "${item.name}" (${item.packPrice} บ.)`
        ),
      }));
    },
    [mutate]
  );

  const deleteIngredient = useCallback(
    (id: string) => {
      mutate((prev) => {
        const found = prev.ingredients.find((ing) => ing.id === id);
        return {
          ...prev,
          ingredients: prev.ingredients.filter((ing) => ing.id !== id),
          activityLogs: appendActivity(
            prev.activityLogs,
            'ingredient',
            `ลบวัตถุดิบ "${found?.name ?? id}"`
          ),
        };
      });
    },
    [mutate]
  );

  const updatePackaging = useCallback(
    (id: string, patch: Partial<PackagingItem>) => {
      mutate((prev) => {
        const current = prev.packaging.find((p) => p.id === id);
        const name = patch.name ?? current?.name ?? id;
        let summary = `แก้ไขแพ็กเกจ "${name}"`;
        let key = `pkg:${id}`;
        if (patch.name !== undefined && current && patch.name !== current.name) {
          summary = `เปลี่ยนชื่อแพ็กเกจเป็น "${patch.name}"`;
          key = `pkg:name:${id}`;
        } else if (patch.packPrice !== undefined) {
          summary = `แก้ราคา "${name}" เป็น ${patch.packPrice} บ./แพ็ก`;
          key = `pkg:price:${id}`;
        } else if (patch.packQty !== undefined) {
          summary = `แก้จำนวน "${name}" เป็น ${patch.packQty} ${current?.unitLabel ?? 'ชิ้น'}`;
          key = `pkg:qty:${id}`;
        } else if (patch.active !== undefined) {
          summary = `${patch.active ? 'เปิดใช้' : 'ปิดใช้'} "${name}"`;
          key = `pkg:active:${id}`;
        }
        const nextPatch: Partial<PackagingItem> =
          patch.packPrice !== undefined && patch.packPrice > 0 && patch.isEstimated === undefined
            ? { ...patch, isEstimated: false }
            : patch;
        return {
          ...prev,
          packaging: prev.packaging.map((p) => (p.id === id ? { ...p, ...nextPatch } : p)),
          activityLogs: appendActivity(prev.activityLogs, 'packaging', summary, key),
        };
      });
    },
    [mutate]
  );

  const addPackaging = useCallback(
    (item: PackagingItem) => {
      mutate((prev) => ({
        ...prev,
        packaging: [...prev.packaging, item],
        activityLogs: appendActivity(
          prev.activityLogs,
          'packaging',
          `เพิ่มแพ็กเกจใหม่ "${item.name}" (${item.packPrice} บ.)`
        ),
      }));
    },
    [mutate]
  );

  const deletePackaging = useCallback(
    (id: string) => {
      mutate((prev) => {
        const found = prev.packaging.find((p) => p.id === id);
        return {
          ...prev,
          packaging: prev.packaging.filter((p) => p.id !== id),
          activityLogs: appendActivity(
            prev.activityLogs,
            'packaging',
            `ลบแพ็กเกจ "${found?.name ?? id}"`
          ),
        };
      });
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
      activityLogs: appendActivity(
        prev.activityLogs,
        'packaging',
        'สลับไปใช้ราคาขายส่งแม็คโคร (20oz 3.21 บ. / 16oz 2.82 บ.)'
      ),
    }));
  }, [mutate]);

  const restoreHandoffCostDefaults = useCallback(() => {
    const defIngById = new Map(DEFAULT_APP_STATE.ingredients.map((i) => [i.id, i]));
    const defPkgById = new Map(DEFAULT_APP_STATE.packaging.map((p) => [p.id, p]));
    mutate((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing) => {
        if (!MAKRO_INGREDIENT_OVERRIDES[ing.id]) return ing;
        const def = defIngById.get(ing.id);
        return def ? { ...ing, packPrice: def.packPrice, packSize: def.packSize, isEstimated: def.isEstimated, note: def.note } : ing;
      }),
      packaging: prev.packaging.map((pkg) => {
        if (!MAKRO_PACKAGING_OVERRIDES[pkg.id]) return pkg;
        const def = defPkgById.get(pkg.id);
        return def ? { ...pkg, packPrice: def.packPrice, packQty: def.packQty, isEstimated: def.isEstimated, note: def.note } : pkg;
      }),
      activityLogs: appendActivity(
        prev.activityLogs,
        'packaging',
        'รีเซ็ตเฉพาะราคาที่เคยกดใช้ preset แม็คโคร (เก็บรายการบิลจริงทั้งหมดไว้ครบ)'
      ),
    }));
  }, [mutate]);

  const updateMenu = useCallback(
    (id: string, patch: Partial<MenuItem>) => {
      mutate((prev) => {
        const current = prev.menus.find((m) => m.id === id);
        const name = patch.name ?? current?.name ?? id;
        let summary = `แก้ไขเมนู "${name}"`;
        let key = `menu:${id}`;
        if (patch.name !== undefined && current && patch.name !== current.name) {
          summary = `เปลี่ยนชื่อเมนูเป็น "${patch.name}"`;
          key = `menu:name:${id}`;
        } else if (patch.sellingPrice !== undefined) {
          summary = `ปรับราคาขาย "${name}" เป็น ${patch.sellingPrice} บ.`;
          key = `menu:price:${id}`;
        } else if (patch.platformPrices !== undefined) {
          summary = `ปรับราคาขายเฉพาะแอปของ "${name}"`;
          key = `menu:pprice:${id}`;
        } else if (patch.cupSize !== undefined) {
          summary = `เปลี่ยนขนาดแก้ว "${name}" เป็น ${patch.cupSize === '16oz' ? '16 oz' : '20 oz'}`;
          key = `menu:cup:${id}`;
        } else if (patch.category !== undefined) {
          summary = `ย้ายหมวดเมนู "${name}" เป็น ${patch.category === 'fried' ? 'ของทอด' : patch.category === 'other' ? 'อื่นๆ' : patch.category}`;
          key = `menu:cat:${id}`;
        } else if (patch.active !== undefined) {
          summary = `${patch.active ? 'เปิดขาย' : 'ปิดพัก'}เมนู "${name}"`;
          key = `menu:active:${id}`;
        } else if (patch.recipe !== undefined) {
          summary = `แก้สูตรชง "${name}" (${patch.recipe.length} ส่วนผสม)`;
          key = `menu:recipe:${id}`;
        }
        return {
          ...prev,
          menus: prev.menus.map((m) => (m.id === id ? { ...m, ...patch } : m)),
          activityLogs: appendActivity(prev.activityLogs, 'menu', summary, key),
        };
      });
    },
    [mutate]
  );

  const setAllMenusActive = useCallback(
    (active: boolean) => {
      mutate((prev) => ({
        ...prev,
        menus: prev.menus.map((m) => ({ ...m, active })),
        activityLogs: appendActivity(
          prev.activityLogs,
          'menu',
          active ? 'เปิดขายครบทุกเมนู' : 'ปิดพักทุกเมนูชั่วคราว'
        ),
      }));
    },
    [mutate]
  );

  const applyPricingPlan = useCallback(
    (plan: 'handoff' | 'promo_ready' | 'aezs', metricsList: MenuMetrics[]) => {
      const metricsMap = new Map(metricsList.map((m) => [m.menu.id, m]));
      const planLabel =
        plan === 'promo_ready'
          ? 'ตั้งราคาเผื่อจัดโปรลด 15% ทุกเมนู'
          : plan === 'aezs'
            ? 'ปรับราคาทุกเมนูตามสูตร @aezs.tk'
            : 'ปรับราคาทุกเมนูกลับเป็นแผนฐานเดิม';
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
        activityLogs: appendActivity(prev.activityLogs, 'menu', planLabel),
      }));
    },
    [mutate]
  );

  const addMenu = useCallback(
    (item: MenuItem) => {
      mutate((prev) => ({
        ...prev,
        menus: [...prev.menus, item],
        activityLogs: appendActivity(
          prev.activityLogs,
          'menu',
          `เพิ่มเมนูใหม่ "${item.name}" (${item.sellingPrice} บ. · ${item.cupSize === '16oz' ? '16 oz' : '20 oz'})`
        ),
      }));
    },
    [mutate]
  );

  const deleteMenu = useCallback(
    (id: string) => {
      mutate((prev) => {
        const found = prev.menus.find((m) => m.id === id);
        return {
          ...prev,
          menus: prev.menus.filter((m) => m.id !== id),
          activityLogs: appendActivity(
            prev.activityLogs,
            'menu',
            `ลบเมนู "${found?.name ?? id}"`
          ),
        };
      });
    },
    [mutate]
  );

  const updateHiddenCosts = useCallback(
    (patch: Partial<HiddenCostConfig>) => {
      mutate((prev) => ({
        ...prev,
        hiddenCosts: { ...prev.hiddenCosts, ...patch },
        activityLogs: appendActivity(
          prev.activityLogs,
          'settings',
          patch.includeHiddenCosts !== undefined
            ? `${patch.includeHiddenCosts ? 'เปิด' : 'ปิด'}หักเผื่อของหก+ค่าน้ำไฟ`
            : 'ปรับต้นทุนแฝง (Waste / น้ำไฟ / ค่าแรง)',
          'hidden_costs'
        ),
      }));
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
      mutate((prev) => ({
        ...prev,
        equipment: [...prev.equipment, item],
        activityLogs: appendActivity(
          prev.activityLogs,
          'settings',
          `เพิ่มรายจ่ายทุนจม "${item.name}" (${item.cost.toLocaleString()} บ.)`
        ),
      }));
    },
    [mutate]
  );

  const deleteEquipment = useCallback(
    (id: string) => {
      mutate((prev) => {
        const target = prev.equipment.find((eq) => eq.id === id);
        return {
          ...prev,
          equipment: prev.equipment.filter((eq) => eq.id !== id),
          activityLogs: appendActivity(
            prev.activityLogs,
            'settings',
            `ลบรายจ่ายทุนจม "${target?.name ?? id}"`
          ),
        };
      });
    },
    [mutate]
  );

  const addCashReturn = useCallback(
    (entry: CashReturnEntry) => {
      mutate((prev) => ({
        ...prev,
        cashReturns: [entry, ...(prev.cashReturns ?? [])],
        activityLogs: appendActivity(
          prev.activityLogs,
          'note',
          `บันทึกเงินเข้าจริง +${entry.netReceivedBaht.toLocaleString()} บ. (${entry.ordersCount} ออเดอร์ · ${entry.date})`
        ),
      }));
    },
    [mutate]
  );

  const deleteCashReturn = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        cashReturns: (prev.cashReturns ?? []).filter((r) => r.id !== id),
        activityLogs: appendActivity(prev.activityLogs, 'note', 'ลบรายการบันทึกเงินเข้า'),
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
    mutate((prev) => ({
      ...DEFAULT_APP_STATE,
      activityLogs: appendActivity(
        prev.activityLogs,
        'settings',
        'รีเซ็ตข้อมูลร้านกลับไปเป็นค่าตั้งต้น'
      ),
    }));
  }, [isReadOnly, mutate]);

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
      mutate((prev) => {
        const normalized = normalizeParsedState(parsed);
        return {
          ...normalized,
          activityLogs: appendActivity(
            normalized.activityLogs?.length ? normalized.activityLogs : prev.activityLogs,
            'settings',
            'นำเข้าข้อมูลร้านจากไฟล์สำรอง / ลิงก์ซิงก์'
          ),
        };
      });
    },
    [isReadOnly, mutate]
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

  const addActivityNote = useCallback(
    (note: string) => {
      const trimmed = note.trim();
      if (!trimmed) return;
      mutate((prev) => ({
        ...prev,
        activityLogs: appendActivity(prev.activityLogs, 'note', `📝 ${trimmed}`),
      }));
    },
    [mutate]
  );

  const clearActivityLogs = useCallback(() => {
    mutate((prev) => ({ ...prev, activityLogs: [] }));
    if (enableCloudSync) {
      void clearCloudActivityLogs();
    }
  }, [mutate, enableCloudSync]);

  return {
    state,
    cloudSyncStatus,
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
    addCashReturn,
    deleteCashReturn,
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
    addActivityNote,
    clearActivityLogs,
    applySyncedState,
    resetDefaults,
    exportJson,
    importJson,
  };
}
