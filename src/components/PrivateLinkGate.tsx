import { useState } from 'react';
import { Coffee, KeyRound, Lock } from 'lucide-react';
import { unlockWithKey } from '../lib/accessControl';

interface PrivateLinkGateProps {
  onUnlock: () => void;
}

export function PrivateLinkGate({ onUnlock }: PrivateLinkGateProps) {
  const [keyInput, setKeyInput] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockWithKey(keyInput)) {
      setError(false);
      onUnlock();
    } else {
      setError(true);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-lg">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
          <Lock className="h-7 w-7" />
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          <Coffee className="h-3.5 w-3.5 text-emerald-600" />
          <span>คิดเงินร้านน้ำ (แก้ว 16 &amp; 20 oz)</span>
        </div>

        <h1 className="mt-3 text-xl font-extrabold text-slate-900">
          ลิงก์ส่วนตัวของร้าน
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          หน้านี้เข้าดูได้เฉพาะผู้ที่มี <strong>ลิงก์เต็มจากเจ้าของร้าน</strong> เท่านั้น
          และสามารถเปิดดูสูตร/ราคาได้อย่างเดียว (แก้ไขได้เฉพาะบนเครื่องหลัก)
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3 text-left">
          <label className="block text-xs font-bold text-slate-700">
            หรือกรอกรหัสลิงก์เพื่อเปิดดู (โหมดดูอย่างเดียว)
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                placeholder="กรอกรหัสลิงก์..."
                value={keyInput}
                onChange={(e) => {
                  setKeyInput(e.target.value);
                  setError(false);
                }}
                className="w-full rounded-xl border border-slate-300 py-2.5 pr-3 pl-9 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              เปิดดู
            </button>
          </div>
          {error && (
            <p className="text-xs font-semibold text-rose-600">
              รหัสลิงก์ไม่ถูกต้อง กรุณาเปิดจากลิงก์เต็มที่เจ้าของร้านส่งให้
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
