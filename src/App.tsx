import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useAppState } from './hooks/useAppState';
import {
  calculateBreakEven,
  calculateMenuMetrics,
  calculateWeightedAverages,
} from './lib/calculations';
import { decodeSyncCode } from './lib/importers';
import {
  hasValidShareLinkAccess,
  isLocalEditorHost,
  ONLINE_SHARE_URL,
} from './lib/accessControl';
import { PrivateLinkGate } from './components/PrivateLinkGate';
import { SimpleModeView } from './components/SimpleModeView';
import type { QuickAddMode } from './components/QuickAddModal';
import type { MenuItem } from './types/costing';

// Lazy-load secondary modals only when opened
const QuickAddModal = lazy(() =>
  import('./components/QuickAddModal').then((m) => ({ default: m.QuickAddModal }))
);
const ActivityLogModal = lazy(() =>
  import('./components/ActivityLogModal').then((m) => ({ default: m.ActivityLogModal }))
);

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
    updatePackaging,
    addPackaging,
    applyMakroWholesalePreset,
    restoreHandoffCostDefaults,
    updateMenu,
    applyPricingPlan,
    addMenu,
    deleteMenu,
    updateHiddenCosts,
    updateEquipment,
    addEquipment,
    deleteEquipment,
    addActivityNote,
    clearActivityLogs,
    applySyncedState,
  } = useAppState({
    isReadOnly,
    hydrateFromSnapshotIfEmpty: !isLocalEditor,
    enableCloudSync: hasAccess,
  });

  const [toast, setToast] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddMode, setQuickAddMode] = useState<QuickAddMode>('menu');
  const [duplicateMenu, setDuplicateMenu] = useState<MenuItem | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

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

  if (!hasAccess) {
    return <PrivateLinkGate onUnlock={() => setHasAccess(true)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-14 print:bg-white print:pb-0">
      <SimpleModeView
        metricsList={metricsList}
        activeMetricsList={activeMetricsList}
        weighted={weighted}
        ingredients={state.ingredients}
        packaging={state.packaging}
        equipment={state.equipment}
        breakEven={breakEven}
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
        onUpdateHiddenCosts={updateHiddenCosts}
        onUpdateEquipment={updateEquipment}
        onDeleteEquipment={deleteEquipment}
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

      {/* Unified Easy Add Modal (Lazy-loaded only when opened) */}
      {!isReadOnly && quickAddOpen && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}

      {/* Activity Log / Change History Modal (Lazy-loaded only when opened) */}
      {historyOpen && (
        <Suspense fallback={null}>
          <ActivityLogModal
            open={historyOpen}
            logs={state.activityLogs ?? []}
            onClose={() => setHistoryOpen(false)}
            onAddNote={addActivityNote}
            onClearLogs={clearActivityLogs}
            onNotify={showToast}
          />
        </Suspense>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg print:hidden">
          {toast}
        </div>
      )}
    </div>
  );
}
