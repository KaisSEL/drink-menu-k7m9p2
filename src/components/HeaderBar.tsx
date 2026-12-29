import { useState } from 'react';
import {
  ChevronDown,
  CloudUpload,
  Coffee,
  History,
  Link2,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { HiddenCostConfig, StoreSettings } from '../types/costing';
import { getEffectiveGpRate, getNetReceiveRate } from '../lib/calculations';
import { DELIVERY_PLATFORM_ORDER, DELIVERY_PLATFORMS, getPlatformInfo } from '../data/platforms';
import type { QuickAddMode } from './QuickAddModal';
import type { CloudSyncStatus } from '../lib/supabaseClient';

interface HeaderBarProps {
  settings: StoreSettings;
  hiddenCosts: HiddenCostConfig;
  onUpdateSettings: (patch: Partial<StoreSettings>) => void;
  onToggleHiddenCosts: (include: boolean) => void;
  onOpenQuickAdd: (mode: QuickAddMode) => void;
  onOpenSync: () => void;
  cloudSyncStatus: CloudSyncStatus;
  activityCount: number;
  onOpenHistory: () => void;
  onSwitchToSimple: () => void;
  canPublishOnline: boolean;
  onPublishOnline: () => void;
  onCopyOnlineLink: () => void;
  isPublishing: boolean;
  onReset: () => void;
}

export function HeaderBar({
  settings,
  hiddenCosts,
  onUpdateSettings,
  onToggleHiddenCosts,
  onOpenQuickAdd,
  onOpenSync,
  cloudSyncStatus,
  activityCount,
  onOpenHistory,
  onSwitchToSimple,
  canPublishOnline,
  onPublishOnline,
  onCopyOnlineLink,
  isPublishing,
  onReset,
}: HeaderBarProps) {
  const [showGpEditor, setShowGpEditor] = useState(false);
  const [showQuickMenu, setShowQuickMenu] = useState(false);

  const effectiveGpPct = getEffectiveGpRate(settings.gpPercent, settings.vatOnGpPercent) * 100;
  const netReceivePct = getNetReceiveRate(settings) * 100;
  const activePlatform = getPlatformInfo(settings.platform);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Coffee className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              GrabFood Drink Cost Studio
            </h1>
            <p className="text-xs text-slate-500">
              ระบบคำนวณต้นทุน · ตั้งราคาขาย · จุดคุ้มทุน · จำลองโปร &amp; GrabAds (แก้ว 16 &amp; 20 oz)
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Switch back to Easy Mode */}
          <button
            type="button"
            onClick={onSwitchToSimple}
            className="flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
          >
            <span>กลับโหมดใช้ง่าย</span>
          </button>

          {/* Publish Online (Localhost Only) & Copy Share Link */}
          {canPublishOnline && (
            <button
              type="button"
              disabled={isPublishing}
              onClick={onPublishOnline}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
              title="บันทึกข้อมูลปัจจุบันแล้วอัปเดตเป็นค่าเริ่มต้นบนเว็บออนไลน์"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>{isPublishing ? 'กำลังอัปเดต...' : 'อัปเดตเว็บ'}</span>
            </button>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              cloudSyncStatus === 'synced'
                ? 'bg-emerald-50 text-emerald-700'
                : cloudSyncStatus === 'saving'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-slate-100 text-slate-600'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                cloudSyncStatus === 'synced'
                  ? 'bg-emerald-500'
                  : cloudSyncStatus === 'saving'
                    ? 'animate-pulse bg-amber-500'
                    : 'bg-slate-400'
              }`}
            />
            {cloudSyncStatus === 'synced'
              ? 'ซิงก์สด'
              : cloudSyncStatus === 'saving'
                ? 'กำลังซิงก์...'
                : 'เชื่อมคลาวด์...'}
          </span>

          <button
            type="button"
            onClick={onOpenHistory}
            className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            title="ดูประวัติการแก้ไขและจดบันทึก"
          >
            <History className="h-3.5 w-3.5" />
            <span>ประวัติ</span>
            {activityCount > 0 && (
              <span className="rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                {activityCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onCopyOnlineLink}
            className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
            title="คัดลอกลิงก์ส่วนตัวของร้านสำหรับส่งให้คนอื่น"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">แชร์ลิงก์</span>
          </button>

          {/* Global Quick Add Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowQuickMenu((v) => !v);
                setShowGpEditor(false);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>เพิ่มด่วน</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-80" />
            </button>

            {showQuickMenu && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                {(
                  [
                    {
                      mode: 'menu' as const,
                      label: 'เพิ่มเมนูเครื่องดื่มใหม่',
                      desc: 'เลือกสูตรยอดฮิต / คัดลอก / เห็นกำไรสด',
                      icon: <Coffee className="h-4 w-4 text-emerald-600" />,
                    },
                    {
                      mode: 'ingredient' as const,
                      label: 'เพิ่มวัตถุดิบ / ท็อปปิ้ง',
                      desc: 'ผงชง, ไซรัป, ไข่มุก, บุก, วิปครีม',
                      icon: <Sparkles className="h-4 w-4 text-amber-600" />,
                    },
                    {
                      mode: 'packaging' as const,
                      label: 'เพิ่มแพ็กเกจต่อแก้ว',
                      desc: 'สติกเกอร์, ปลอกแก้ว, หลอดไข่มุก',
                      icon: <Package className="h-4 w-4 text-indigo-600" />,
                    },
                    {
                      mode: 'equipment' as const,
                      label: 'เพิ่มอุปกรณ์ลงทุน (CAPEX)',
                      desc: 'คำนวณจำนวนแก้วคืนทุนให้ทันที',
                      icon: <Wrench className="h-4 w-4 text-slate-600" />,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.mode}
                    type="button"
                    onClick={() => {
                      setShowQuickMenu(false);
                      onOpenQuickAdd(item.mode);
                    }}
                    className="flex w-full items-start gap-2.5 rounded-lg p-2 text-left transition hover:bg-slate-50"
                  >
                    <span className="mt-0.5">{item.icon}</span>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{item.label}</div>
                      <div className="text-[10px] text-slate-500">{item.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* GP / VAT Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowGpEditor((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                GP {settings.gpPercent}% + VAT {settings.vatOnGpPercent}% = หัก{' '}
                <strong>{effectiveGpPct.toFixed(1)}%</strong> (รับ{' '}
                <strong>{netReceivePct.toFixed(1)}%</strong>)
              </span>
            </button>

            {showGpEditor && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    เลือกแอปเดลิเวอรี &amp; ค่า GP ({activePlatform.name})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowGpEditor(false)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    ปิด
                  </button>
                </div>
                <div className="mb-3 grid grid-cols-3 gap-1.5 text-[11px] font-bold">
                  {DELIVERY_PLATFORM_ORDER.map((pid) => {
                    const p = DELIVERY_PLATFORMS[pid];
                    const selected = activePlatform.id === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            platform: pid,
                            gpPercent: p.defaultGpPercent,
                            vatOnGpPercent: p.defaultVatPercent,
                          })
                        }
                        className={`rounded-lg border px-2 py-1.5 text-center transition ${
                          selected
                            ? p.activeButtonClass
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div>{p.shortName}</div>
                        <div className="text-[10px] opacity-80">{p.effectiveGpPct}%</div>
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-3 text-xs">
                  <label className="block">
                    <span className="text-slate-600">ค่า GP (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      step={0.5}
                      value={settings.gpPercent}
                      onChange={(e) =>
                        onUpdateSettings({ gpPercent: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 tabular-nums focus:border-emerald-500 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-600">VAT บนค่า GP (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      value={settings.vatOnGpPercent}
                      onChange={(e) =>
                        onUpdateSettings({ vatOnGpPercent: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 tabular-nums focus:border-emerald-500 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-600">กำไรสุทธิเป้าหมาย (บาท/แก้ว)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={settings.targetProfitPerCup}
                      onChange={(e) =>
                        onUpdateSettings({ targetProfitPerCup: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 tabular-nums focus:border-emerald-500 focus:outline-none"
                    />
                  </label>
                  <div className="rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600 tabular-nums">
                    หักจริง: <strong>{effectiveGpPct.toFixed(2)}%</strong> · รับสุทธิ:{' '}
                    <strong className="text-emerald-700">{netReceivePct.toFixed(2)}%</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Toggle Hidden Costs */}
          <button
            type="button"
            onClick={() => onToggleHiddenCosts(!hiddenCosts.includeHiddenCosts)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              hiddenCosts.includeHiddenCosts
                ? 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            title="สลับระหว่างต้นทุนพื้นฐาน (วัตถุดิบ+แก้ว) กับต้นทุนจริง (รวม Waste + น้ำ/ไฟ + ค่าแรง)"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              {hiddenCosts.includeHiddenCosts
                ? 'โหมด: รวมต้นทุนแฝง'
                : 'โหมด: ฐานเดิม (ไม่รวมแฝง)'}
            </span>
          </button>

          {/* Sync / Backup & Reset */}
          <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
            <button
              type="button"
              onClick={onOpenSync}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              title="ซิงก์ข้ามเครื่อง (PC ↔ มือถือ) และสำรองไฟล์ JSON"
            >
              <RefreshCw className="h-3.5 w-3.5 text-indigo-600" />
              <span className="hidden sm:inline">ซิงก์ / สำรอง</span>
            </button>
            <button
              type="button"
              onClick={onReset}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              title="รีเซ็ตกลับค่าตั้งต้นตาม Handoff"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
