import { useMemo, useState } from 'react';
import { Copy, History, Plus, Trash2, X } from 'lucide-react';
import type { ActivityCategory, ActivityLogEntry } from '../types/costing';

interface ActivityLogModalProps {
  open: boolean;
  logs: ActivityLogEntry[];
  onClose: () => void;
  onAddNote: (note: string) => void;
  onClearLogs: () => void;
  onNotify: (msg: string) => void;
}

type FilterKey = 'all' | 'menu' | 'costs' | 'other';

const CATEGORY_BADGE: Record<ActivityCategory, { label: string; cls: string }> = {
  menu: { label: 'เมนู', cls: 'bg-emerald-100 text-emerald-800' },
  ingredient: { label: 'วัตถุดิบ', cls: 'bg-amber-100 text-amber-900' },
  packaging: { label: 'แก้ว/แพ็กเกจ', cls: 'bg-sky-100 text-sky-800' },
  settings: { label: 'ตั้งค่า', cls: 'bg-indigo-100 text-indigo-800' },
  note: { label: 'โน้ต', cls: 'bg-slate-200 text-slate-800' },
};

function formatThaiTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('th-TH', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function ActivityLogModal({
  open,
  logs,
  onClose,
  onAddNote,
  onClearLogs,
  onNotify,
}: ActivityLogModalProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [noteInput, setNoteInput] = useState('');

  const filteredLogs = useMemo(() => {
    return logs.filter((entry) => {
      if (filter === 'all') return true;
      if (filter === 'menu') return entry.category === 'menu';
      if (filter === 'costs') {
        return entry.category === 'ingredient' || entry.category === 'packaging';
      }
      return entry.category === 'settings' || entry.category === 'note';
    });
  }, [logs, filter]);

  if (!open) return null;

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    onAddNote(noteInput);
    setNoteInput('');
    onNotify('จดบันทึกลงประวัติแล้ว');
  };

  const handleCopyAll = async () => {
    if (filteredLogs.length === 0) return;
    const text = filteredLogs
      .map((l) => `• [${formatThaiTimestamp(l.timestamp)}] ${l.summary}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`คัดลอกประวัติ ${filteredLogs.length} รายการแล้ว (วางส่งใน LINE ได้เลย)`);
    } catch {
      window.prompt('คัดลอกประวัติ:', text);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                ประวัติการแก้ไขของร้าน ({logs.length})
              </h2>
              <p className="text-xs text-slate-500">
                บันทึกอัตโนมัติทุกครั้งที่แก้ชื่อ ราคา สูตร หรือวัตถุดิบ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="ปิดหน้าต่างประวัติ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Manual Note Input */}
        <form
          onSubmit={handleAddNote}
          className="flex gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3"
        >
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="จดบันทึกเพิ่มเอง เช่น วันนี้เปลี่ยนยี่ห้อผงโกโก้..."
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!noteInput.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span>จดไว้</span>
          </button>
        </form>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 px-5 py-2.5 text-xs font-bold">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${logs.length})` },
              { id: 'menu', label: 'เมนู & ราคา' },
              { id: 'costs', label: 'วัตถุดิบ & แก้ว' },
              { id: 'other', label: 'โน้ต & ตั้งค่า' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 transition ${
                filter === f.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Timeline List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {filteredLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
              ยังไม่มีประวัติการแก้ไขในหมวดนี้ — ลองแก้ราคา เปลี่ยนชื่อ หรือจดบันทึกด้านบนได้เลยครับ
            </div>
          ) : (
            <ul className="space-y-2">
              {filteredLogs.map((entry) => {
                const badge = CATEGORY_BADGE[entry.category] ?? CATEGORY_BADGE.note;
                return (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-2xs"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="font-semibold text-slate-900">{entry.summary}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-400 tabular-nums">
                      {entry.deviceLabel && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {entry.deviceLabel}
                        </span>
                      )}
                      <span>{formatThaiTimestamp(entry.timestamp)} น.</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={filteredLogs.length === 0}
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>คัดลอกส่ง LINE</span>
            </button>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('ล้างประวัติการแก้ไขทั้งหมดในเครื่องนี้ใช่ไหม?')) {
                    onClearLogs();
                    onNotify('ล้างประวัติเรียบร้อยแล้ว');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>ล้างประวัติ</span>
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-500">
            ซิงก์ประวัติร่วมกันทุกเครื่องแบบเรียลไทม์ (สูงสุด 200 รายการ)
          </span>
        </div>
      </div>
    </div>
  );
}
