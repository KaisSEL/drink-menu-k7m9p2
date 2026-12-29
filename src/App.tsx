import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  ClipboardList,
  Megaphone,
  Package,
  Rocket,
  Scale,
  Video,
} from 'lucide-react';
import { useAppState } from './hooks/useAppState';
import {
  calculateBreakEven,
  calculateMenuMetrics,
  calculateWeightedAverages,
  simulate30DayLaunch,
} from './lib/calculations';
import { decodeSyncCode } from './lib/importers';
import {
  hasValidShareLinkAccess,
  isLocalEditorHost,
  ONLINE_SHARE_URL,
} from './lib/accessControl';
import { HeaderBar } from './components/HeaderBar';
import { PrivateLinkGate } from './components/PrivateLinkGate';
import { KpiStrip } from './components/KpiStrip';
import { MenusTab } from './components/MenusTab';
import { IngredientsTab } from './components/IngredientsTab';
import { HiddenCapexTab } from './components/HiddenCapexTab';
import { SimulatorTab } from './components/SimulatorTab';
import { TikTokInsightsTab } from './components/TikTokInsightsTab';
import { LaunchExportTab } from './components/LaunchExportTab';
import { DailyOpsTab } from './components/DailyOpsTab';
import { QuickAddModal, type QuickAddMode } from './components/QuickAddModal';
import { SyncModal } from './components/SyncModal';
import { ActivityLogModal } from './components/ActivityLogModal';
import { SimpleModeView } from './components/SimpleModeView';
import type { MenuItem } from './types/costing';

type TabId = 'menus' | 'ingredients' | 'capex' | 'simulator' | 'tiktok' | 'launch' | 'ops';
type UiMode = 'simple' | 'pro';
const UI_MODE_KEY = 'grabfood_ui_mode_v1';

export default function App() {
  const isLocalEditor = isLocalEditorHost();
  const isReadOnly = false;
  const [hasAccess, setHasAccess] = useState<boolean>(() => hasValidShareLinkAccess());
  const [isPublishing, setIsPublishing] = useState(false);

  const {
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
  } = useAppState({
    isReadOnly,
    hydrateFromSnapshotIfEmpty: !isLocalEditor,
    enableCloudSync: hasAccess,
  });

  const [uiMode, setUiMode] = useState<UiMode>(() => {
    try {
      return localStorage.getItem(UI_MODE_KEY) === 'pro' ? 'pro' : 'simple';
    } catch {
      return 'simple';
    }
  });
  const [activeTab, setActiveTab] = useState<TabId>('menus');
  const [onlyEstimated, setOnlyEstimated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddMode, setQuickAddMode] = useState<QuickAddMode>('menu');
  const [duplicateMenu, setDuplicateMenu] = useState<MenuItem | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const switchUiMode = (next: UiMode) => {
    if (isReadOnly) return;
    setUiMode(next);
    try {
      localStorage.setItem(UI_MODE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  // Auto-detect #sync=GFCOST1:... link when opened on local editor
  useEffect(() => {
    if (typeof window === 'undefined' || isReadOnly) return;
    if (window.location.hash.startsWith('#sync=')) {
      const decoded = decodeSyncCode(window.location.hash);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      if (
        decoded &&
        window.confirm('พบลิงก์ซิงก์ข้อมูลร้านจากอีกเครื่อง ต้องการนำเข้าข้อมูลนี้แทนที่เครื่องนี้หรือไม่?')
      ) {
        applySyncedState(decoded);
        setToast('ซิงก์ข้อมูลจากอีกเครื่องเรียบร้อยแล้ว!');
        window.setTimeout(() => setToast(null), 3500);
      }
    }
  }, [applySyncedState, isReadOnly]);

  const openQuickAdd = (mode: QuickAddMode) => {
    setDuplicateMenu(null);
    setQuickAddMode(mode);
    setQuickAddOpen(true);
  };

  const openDuplicateMenu = (menu: MenuItem) => {
    setDuplicateMenu(menu);
    setQuickAddMode('menu');
    setQuickAddOpen(true);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleCopyOnlineLink = async () => {
    try {
      await navigator.clipboard.writeText(ONLINE_SHARE_URL);
      showToast('คัดลอกลิงก์ร้านแล้ว! ส่งให้คนอื่นเปิดดูและแก้ไขได้ทันที');
    } catch {
      window.prompt('คัดลอกลิงก์ร้าน:', ONLINE_SHARE_URL);
    }
  };

  const handlePublishOnline = async () => {
    if (!isLocalEditor || isPublishing) return;
    setIsPublishing(true);
    try {
      const res = await fetch('/__local/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        changed?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      showToast(
        data.changed
          ? 'อัปเดตเว็บออนไลน์แล้ว! (รอ GitHub อัปเดตหน้าเว็บ ~1 นาที)'
          : 'เว็บออนไลน์เป็นข้อมูลล่าสุดอยู่แล้ว'
      );
    } catch (err) {
      showToast(
        `อัปเดตเว็บไม่สำเร็จ: ${err instanceof Error ? err.message : 'โปรดลองใหม่'}`
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const metricsList = useMemo(
    () =>
      state.menus.map((menu) =>
        calculateMenuMetrics(
          menu,
          state.ingredients,
          state.packaging,
          state.settings,
          state.hiddenCosts
        )
      ),
    [state.menus, state.ingredients, state.packaging, state.settings, state.hiddenCosts]
  );

  const activeMetricsList = useMemo(
    () => metricsList.filter((m) => m.menu.active !== false),
    [metricsList]
  );

  const weighted = useMemo(
    () => calculateWeightedAverages(activeMetricsList, state.hiddenCosts.includeHiddenCosts),
    [activeMetricsList, state.hiddenCosts.includeHiddenCosts]
  );

  const breakEven = useMemo(
    () =>
      calculateBreakEven(
        state.equipment,
        weighted.avgActiveProfit,
        state.hiddenCosts.expectedCupsPerDay,
        state.hiddenCosts.openDaysPerMonth
      ),
    [
      state.equipment,
      weighted.avgActiveProfit,
      state.hiddenCosts.expectedCupsPerDay,
      state.hiddenCosts.openDaysPerMonth,
    ]
  );

  const launchProjection = useMemo(
    () =>
      simulate30DayLaunch({
        avgCupPrice: weighted.avgPrice,
        avgCupCost: weighted.avgActiveCost,
        settings: state.settings,
        grabAdsSim: state.grabAdsSim,
        totalCapex: breakEven.totalCapex,
        openDaysPerMonth: state.hiddenCosts.openDaysPerMonth,
      }),
    [
      weighted.avgPrice,
      weighted.avgActiveCost,
      state.settings,
      state.grabAdsSim,
      breakEven.totalCapex,
      state.hiddenCosts.openDaysPerMonth,
    ]
  );

  const estimatedCount = useMemo(() => {
    const ingEst = state.ingredients.filter((i) => i.isEstimated).length;
    const pkgEst = state.packaging.filter((p) => p.active && p.isEstimated).length;
    return ingEst + pkgEst;
  }, [state.ingredients, state.packaging]);

  const handleImport = (text: string) => {
    const ok = importJson(text);
    showToast(ok ? 'นำเข้าข้อมูลสำรองเรียบร้อยแล้ว' : 'ไฟล์ JSON ไม่ถูกต้อง');
  };

  const handleReset = () => {
    if (window.confirm('รีเซ็ตข้อมูลทั้งหมดกลับไปเป็นค่าตั้งต้นจาก Project Handoff ใช่หรือไม่?')) {
      resetDefaults();
      setActiveTab('menus');
      setOnlyEstimated(false);
      showToast('รีเซ็ตข้อมูลกลับค่าตั้งต้นแล้ว');
    }
  };

  const handleSimulateMenuPromo = (menu: MenuItem) => {
    updatePromoSim({
      menuId: menu.id,
      listPrice: menu.sellingPrice + 10,
    });
    setActiveTab('simulator');
    showToast(`โหลดเมนู "${menu.name}" เข้าตัวจำลองโปรโมชันแล้ว`);
  };

  const tabs: { id: TabId; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'menus',
      label: 'เมนู & ตั้งราคา',
      icon: <Calculator className="h-4 w-4" />,
      badge: `${activeMetricsList.length}/${state.menus.length}`,
    },
    {
      id: 'ingredients',
      label: 'วัตถุดิบ & แพ็กเกจ',
      icon: <Package className="h-4 w-4" />,
      badge: estimatedCount > 0 ? `${estimatedCount} รอจริง` : undefined,
    },
    {
      id: 'capex',
      label: 'ต้นทุนแฝง & จุดคุ้มทุน',
      icon: <Scale className="h-4 w-4" />,
    },
    {
      id: 'simulator',
      label: 'จำลองโปร & GrabAds',
      icon: <Megaphone className="h-4 w-4" />,
    },
    {
      id: 'tiktok',
      label: 'สรุปคลิป @aezs.tk',
      icon: <Video className="h-4 w-4" />,
    },
    {
      id: 'launch',
      label: 'แผนเปิดร้าน & ส่งออก',
      icon: <Rocket className="h-4 w-4" />,
    },
    {
      id: 'ops',
      label: 'ขายจริง & ใบสั่งของ',
      icon: <ClipboardList className="h-4 w-4" />,
      badge: state.dailyLogs && state.dailyLogs.length > 0 ? `${state.dailyLogs.length} วัน` : undefined,
    },
  ];

  if (!hasAccess) {
    return <PrivateLinkGate onUnlock={() => setHasAccess(true)} />;
  }

  const effectiveUiMode: UiMode = isReadOnly ? 'simple' : uiMode;

  return (
    <div className="min-h-screen bg-slate-50 pb-14 print:bg-white print:pb-0">
      {effectiveUiMode === 'simple' ? (
        <SimpleModeView
          metricsList={metricsList}
          activeMetricsList={activeMetricsList}
          weighted={weighted}
          ingredients={state.ingredients}
          packaging={state.packaging}
          settings={state.settings}
          hiddenCosts={state.hiddenCosts}
          onUpdateSettings={updateSettings}
          isReadOnly={isReadOnly}
          canPublishOnline={isLocalEditor}
          isPublishing={isPublishing}
          cloudSyncStatus={cloudSyncStatus}
          activityCount={state.activityLogs?.length ?? 0}
          onOpenHistory={() => setHistoryOpen(true)}
          onPublishOnline={handlePublishOnline}
          onCopyOnlineLink={handleCopyOnlineLink}
          onSwitchToPro={() => switchUiMode('pro')}
          onOpenQuickAdd={openQuickAdd}
          onDuplicateMenu={openDuplicateMenu}
          onUpdateMenu={updateMenu}
          onDeleteMenu={deleteMenu}
          onApplyPricingPlan={(plan) => {
            applyPricingPlan(plan, metricsList);
            showToast(
              plan === 'promo_ready'
                ? 'ปรับราคาทุกเมนูเผื่อลด 15% ให้แล้ว'
                : 'กลับไปใช้ราคาเดิมแล้ว'
            );
          }}
          onToggleHiddenCosts={(include) => updateHiddenCosts({ includeHiddenCosts: include })}
          onUpdateIngredient={updateIngredient}
          onUpdatePackaging={updatePackaging}
          onApplyMakroPreset={() => {
            applyMakroWholesalePreset();
            showToast('ใช้ราคาแม็คโคร (ค่าแก้ว+น้ำแข็ง 3.21 บ.) ให้แล้ว');
          }}
          onRestoreHandoffCosts={() => {
            restoreHandoffCostDefaults();
            showToast('กลับไปใช้ราคาประมาณการเดิม (6.00 บ.) แล้ว');
          }}
        />
      ) : (
        <>
          <HeaderBar
            settings={state.settings}
            hiddenCosts={state.hiddenCosts}
            onUpdateSettings={updateSettings}
            onToggleHiddenCosts={(include) => updateHiddenCosts({ includeHiddenCosts: include })}
            onOpenQuickAdd={openQuickAdd}
            onOpenSync={() => setSyncOpen(true)}
            cloudSyncStatus={cloudSyncStatus}
            activityCount={state.activityLogs?.length ?? 0}
            onOpenHistory={() => setHistoryOpen(true)}
            onSwitchToSimple={() => switchUiMode('simple')}
            canPublishOnline={isLocalEditor}
            onPublishOnline={handlePublishOnline}
            onCopyOnlineLink={handleCopyOnlineLink}
            isPublishing={isPublishing}
            onReset={handleReset}
          />

          <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5 sm:px-6 print:max-w-none print:p-0">
        <KpiStrip
          activeMetricsList={activeMetricsList}
          totalMenuCount={state.menus.length}
          weighted={weighted}
          breakEven={breakEven}
          estimatedCount={estimatedCount}
          includeHiddenCosts={state.hiddenCosts.includeHiddenCosts}
          onJumpToEstimated={() => {
            setOnlyEstimated(true);
            setActiveTab('ingredients');
          }}
        />

        {/* Navigation Tabs */}
        <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs print:hidden">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : tab.id === 'ingredients'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Tab View */}
        {activeTab === 'menus' && (
          <MenusTab
            metricsList={metricsList}
            ingredients={state.ingredients}
            settings={state.settings}
            includeHiddenCosts={state.hiddenCosts.includeHiddenCosts}
            onUpdateMenu={updateMenu}
            onSetAllMenusActive={(active) => {
              setAllMenusActive(active);
              showToast(
                active
                  ? 'เปิดขายครบทุกเมนูแล้ว'
                  : 'พักทุกเมนูไว้แล้ว — กดเปิดเฉพาะเมนูที่คุณขายได้เลย'
              );
            }}
            onApplyPricingPlan={(plan) => {
              applyPricingPlan(plan, metricsList);
              const label =
                plan === 'handoff'
                  ? 'แผน A (ฐานเดิม)'
                  : plan === 'promo_ready'
                    ? 'แผน B (แนะนำพร้อมโปร 15%)'
                    : 'แผน C (สูตร @aezs.tk)';
              showToast(`อัปเดตราคาขายทั้ง ${state.menus.length} เมนูตาม${label}แล้ว`);
            }}
            onDeleteMenu={deleteMenu}
            onUpdateSettings={updateSettings}
            onOpenQuickAdd={openQuickAdd}
            onDuplicateMenu={openDuplicateMenu}
            onSimulateMenuPromo={handleSimulateMenuPromo}
            onJumpToIngredients={() => setActiveTab('ingredients')}
            onJumpToSimulator={() => setActiveTab('simulator')}
          />
        )}

        {activeTab === 'ingredients' && (
          <IngredientsTab
            ingredients={state.ingredients}
            packaging={state.packaging}
            onlyEstimated={onlyEstimated}
            onSetOnlyEstimated={setOnlyEstimated}
            onUpdateIngredient={updateIngredient}
            onDeleteIngredient={deleteIngredient}
            onUpdatePackaging={updatePackaging}
            onDeletePackaging={deletePackaging}
            onApplyMakroPreset={() => {
              applyMakroWholesalePreset();
              setOnlyEstimated(false);
              showToast('โหลดราคาขายส่งจริง (Makro PRO) ครบทั้ง 8 รายการแล้ว');
            }}
            onRestoreHandoffCosts={() => {
              restoreHandoffCostDefaults();
              showToast('สลับกลับราคาตั้งต้นตาม Handoff แล้ว');
            }}
            onOpenQuickAdd={openQuickAdd}
          />
        )}

        {activeTab === 'capex' && (
          <HiddenCapexTab
            hiddenCosts={state.hiddenCosts}
            equipment={state.equipment}
            breakEven={breakEven}
            avgRawIngredientCost={weighted.avgRawIngredientCost}
            onUpdateHiddenCosts={updateHiddenCosts}
            onUpdateEquipment={updateEquipment}
            onDeleteEquipment={deleteEquipment}
            onOpenQuickAdd={openQuickAdd}
          />
        )}

        {activeTab === 'simulator' && (
          <SimulatorTab
            metricsList={metricsList}
            weighted={weighted}
            settings={state.settings}
            includeHiddenCosts={state.hiddenCosts.includeHiddenCosts}
            openDaysPerMonth={state.hiddenCosts.openDaysPerMonth}
            promoSim={state.promoSim}
            combos={state.combos}
            grabAdsSim={state.grabAdsSim}
            onUpdatePromoSim={updatePromoSim}
            onUpdateCombo={updateCombo}
            onAddCombo={addCombo}
            onDeleteCombo={deleteCombo}
            onUpdateGrabAdsSim={updateGrabAdsSim}
          />
        )}

        {activeTab === 'tiktok' && (
          <TikTokInsightsTab
            metricsList={metricsList}
            settings={state.settings}
            onJumpToSimulator={() => setActiveTab('simulator')}
          />
        )}

        {activeTab === 'launch' && (
          <LaunchExportTab
            metricsList={metricsList}
            combos={state.combos}
            settings={state.settings}
            includeHiddenCosts={state.hiddenCosts.includeHiddenCosts}
            launchProjection={launchProjection}
            checklist={state.launchChecklist ?? {}}
            onToggleChecklist={toggleChecklistItem}
            onExportJson={() => {
              exportJson();
              showToast('ดาวน์โหลดไฟล์สำรอง JSON แล้ว');
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'ops' && (
          <DailyOpsTab
            menus={state.menus}
            ingredients={state.ingredients}
            packaging={state.packaging}
            metricsList={metricsList}
            settings={state.settings}
            hiddenCosts={state.hiddenCosts}
            totalCapex={breakEven.totalCapex}
            dailyLogs={state.dailyLogs ?? []}
            onAddDailyLog={addDailyLog}
            onAddDailyLogsBulk={addDailyLogsBulk}
            onDeleteDailyLog={deleteDailyLog}
            onLoadDemoLogs={loadDemoDailyLogs}
            onClearDailyLogs={clearDailyLogs}
            onNotify={showToast}
          />
        )}
          </main>
        </>
      )}

      {/* Unified Easy Add Modal (Local Editor Only) */}
      {!isReadOnly && (
        <QuickAddModal
          open={quickAddOpen}
          initialMode={quickAddMode}
          duplicateFromMenu={duplicateMenu}
          menus={state.menus}
          ingredients={state.ingredients}
          packaging={state.packaging}
          settings={state.settings}
          hiddenCosts={state.hiddenCosts}
          avgActiveProfitPerCup={weighted.avgActiveProfit}
          onClose={() => setQuickAddOpen(false)}
          onAddMenu={addMenu}
          onAddIngredient={addIngredient}
          onAddPackaging={addPackaging}
          onAddEquipment={addEquipment}
          onNotify={showToast}
        />
      )}

      {/* Cross-Device Sync & Backup Modal (Local Editor Only) */}
      {!isReadOnly && (
        <SyncModal
          open={syncOpen}
          state={state}
          onClose={() => setSyncOpen(false)}
          onApplySyncedState={applySyncedState}
          onExportJson={() => {
            exportJson();
            showToast('ดาวน์โหลดไฟล์สำรอง JSON แล้ว');
          }}
          onImportJson={handleImport}
          onReset={handleReset}
          onNotify={showToast}
        />
      )}

      {/* Activity Log / Change History Modal */}
      <ActivityLogModal
        open={historyOpen}
        logs={state.activityLogs ?? []}
        onClose={() => setHistoryOpen(false)}
        onAddNote={addActivityNote}
        onClearLogs={clearActivityLogs}
        onNotify={showToast}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg print:hidden">
          {toast}
        </div>
      )}
    </div>
  );
}
