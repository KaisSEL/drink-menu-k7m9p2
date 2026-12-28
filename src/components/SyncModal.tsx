import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Link2,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { decodeSyncCode, encodeSyncCode } from '../lib/importers';
import type { AppState } from '../types/costing';

interface SyncModalProps {
  open: boolean;
  state: AppState;
  onClose: () => void;
  onApplySyncedState: (partial: Partial<AppState>) => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onReset: () => void;
  onNotify: (msg: string) => void;
}

export function SyncModal({
  open,
  state,
  onClose,
  onApplySyncedState,
  onExportJson,
  onImportJson,
  onReset,
  onNotify,
}: SyncModalProps) {
  const [pasteInput, setPasteInput] = useState('');
  const [copiedType, setCopiedType] = useState<'link' | 'code' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const syncCode = useMemo(() => (open ? encodeSyncCode(state) : ''), [open, state]);
  const syncUrl = useMemo(() => {
    if (!open || typeof window === 'undefined') return '';
    return `${window.location.origin}/#sync=${encodeURIComponent(syncCode)}`;
  }, [open, syncCode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async (text: string, type: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2000);
      onNotify(
        type === 'link'
          ? 'คัดลอกลิงก์ซิงก์แล้ว — ส่งเข้า LINE แล้วเปิดบนมือถือได้เลย'
          : 'คัดลอกโค้ดซิงก์แล้ว — วางในเครื่องอื่นเพื่อนำเข้าข้อมูล'
      );
    } catch {
      onNotify('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกด้วยมือ');
    }
  };

  const handleApplyPaste = () => {
    const decoded = decodeSyncCode(pasteInput);
    if (!decoded) {
      onNotify('โค้ดหรือลิงก์ซิงก์ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
      return;
    }
    onApplySyncedState(decoded);
    setPasteInput('');
    onNotify('นำเข้าข้อมูลซิงก์ข้ามเครื่องเรียบร้อยแล้ว!');
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
        onClose();
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-indigo-600 p-1.5 text-white">
              <RefreshCw className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                ซิงก์ข้ามเครื่อง (PC ↔ มือถือ) &amp; สำรองข้อมูล
              </h2>
              <p className="text-[11px] text-slate-500">
                ไม่ต้องสมัครบัญชี ไม่ส่งข้อมูลขึ้นเซิร์ฟเวอร์ภายนอก — ปลอดภัย 100%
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

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {/* Section 1: Cross-Device Sync */}
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div className="flex items-center gap-2 font-bold text-indigo-950">
              <Smartphone className="h-4 w-4 text-indigo-600" />
              <span>1. ส่งข้อมูลทั้งหมดไปเปิดบนมือถือ / คอมอีกเครื่อง</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              กด <strong>&quot;คัดลอกลิงก์ซิงก์&quot;</strong> แล้วส่งเข้า LINE ตัวเอง (ใน Wi-Fi วงเดียวกัน
              เปิดผ่าน IP เครื่องคอมพ์ได้ทันที) หรือก๊อป <strong>โค้ดซิงก์</strong> ไปวางในอีกเครื่อง
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleCopy(syncUrl, 'link')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 font-bold text-white shadow-xs hover:bg-indigo-700"
              >
                {copiedType === 'link' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                {copiedType === 'link' ? 'คัดลอกลิงก์แล้ว!' : 'คัดลอกลิงก์ซิงก์ (แนะนำ)'}
              </button>
              <button
                type="button"
                onClick={() => handleCopy(syncCode, 'code')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 font-semibold text-indigo-800 hover:bg-indigo-50"
              >
                {copiedType === 'code' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedType === 'code' ? 'คัดลอกโค้ดแล้ว!' : 'คัดลอกโค้ดซิงก์'}
              </button>
            </div>

            {/* Paste Box */}
            <div className="mt-4 border-t border-indigo-200/70 pt-3">
              <label className="block font-semibold text-slate-700">
                รับข้อมูลจากเครื่องอื่น (วางลิงก์หรือโค้ดขึ้นต้นด้วย <code>GFCOST1:</code>)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="text"
                  placeholder="วางโค้ด GFCOST1:... หรือลิงก์ #sync=... ที่นี่"
                  value={pasteInput}
                  onChange={(e) => setPasteInput(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyPaste}
                  disabled={!pasteInput.trim()}
                  className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 font-bold text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  นำเข้า
                </button>
              </div>
            </div>
          </div>

          {/* Section 2: JSON File Backup */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="font-bold text-slate-900">2. ไฟล์สำรองบนเครื่อง (JSON Backup)</div>
            <p className="mt-1 text-[11px] text-slate-500">
              แนะนำกดดาวน์โหลดเก็บไว้ในโฟลเดอร์ Google Drive สัปดาห์ละครั้ง เผื่อล้างแคชเบราว์เซอร์
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white hover:bg-emerald-700"
              >
                <Download className="h-3.5 w-3.5" />
                ดาวน์โหลดไฟล์สำรอง (.json)
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                กู้คืนจากไฟล์ (.json)
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Section 3: Reset */}
          <div className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50/40 px-4 py-3">
            <div>
              <div className="font-semibold text-rose-900">รีเซ็ตกลับค่าตั้งต้นทั้งหมด</div>
              <div className="text-[10px] text-rose-700">
                คืนค่าเมนู 11 รายการ วัตถุดิบ และสูตรทั้งหมดกลับตาม Handoff เดิม
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onReset();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              รีเซ็ต
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
