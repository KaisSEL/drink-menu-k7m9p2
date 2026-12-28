import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  ListChecks,
  Video,
} from 'lucide-react';
import type { MenuMetrics } from '../lib/calculations';
import type { StoreSettings } from '../types/costing';

interface TikTokInsightsTabProps {
  metricsList: MenuMetrics[];
  settings: StoreSettings;
  onJumpToSimulator: () => void;
}

const TIKTOK_URL =
  'https://www.tiktok.com/@aezs.tk/video/7535792974836321544';

export function TikTokInsightsTab({
  metricsList,
  settings,
  onJumpToSimulator,
}: TikTokInsightsTabProps) {
  return (
    <div className="space-y-6">
      {/* Hero Summary Card */}
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50/40 p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-emerald-600 p-2.5 text-white">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                สรุปตัวเลขและสูตรจากคลิป TikTok · ทำธุรกิจแบบโปรแกรมเมอร์ (@aezs.tk)
              </span>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                วิธีหาลูกค้าคนแรกบน GrabMerchant ด้วย &quot;โฆษณาหน้าค้นหา&quot; (CPO)
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                ความยาว 01:06 · ยอดไลก์ 10.3K · 233 คอมเมนต์ · รวบรวมทั้งเนื้อหาในคลิปและคำตอบสูตรตั้งราคาจากครีเอเตอร์ในคอมเมนต์
              </p>
            </div>
          </div>

          <a
            href={TIKTOK_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            เปิดคลิปต้นฉบับ
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* 6 Key Extracted Numbers */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 tabular-nums">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="text-[11px] text-slate-500">งบขั้นต่ำต่อวัน</div>
            <div className="mt-1 text-lg font-bold text-slate-900">~฿200</div>
            <div className="text-[10px] text-slate-400">เพดานสูงสุด (ไม่เหมาจ่าย)</div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-white p-3">
            <div className="text-[11px] text-emerald-700">งบแนะนำร้านใหม่</div>
            <div className="mt-1 text-lg font-bold text-emerald-700">฿300/วัน</div>
            <div className="text-[10px] text-slate-500">Grab ประเมิน 58–71 บิล/สัปดาห์</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="text-[11px] text-slate-500">ค่าเริ่มต้นของแอป</div>
            <div className="mt-1 text-lg font-bold text-slate-900">฿500/วัน</div>
            <div className="text-[10px] text-slate-400">ประเมิน 97–119 บิล/สัปดาห์</div>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-white p-3">
            <div className="text-[11px] text-indigo-700">เครดิตฟรีร้านใหม่</div>
            <div className="mt-1 text-lg font-bold text-indigo-700">฿400</div>
            <div className="text-[10px] text-slate-500">ทดลองฟรี (เช็กวันหมดอายุในเมล)</div>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3">
            <div className="text-[11px] text-rose-700">Auto CPO (เคสคอมเมนต์)</div>
            <div className="mt-1 text-lg font-bold text-rose-700">฿30–41/บิล</div>
            <div className="text-[10px] text-rose-600">เสี่ยงขาดทุนหนักกับร้านน้ำ!</div>
          </div>
          <div className="rounded-xl border border-emerald-300 bg-emerald-50/60 p-3">
            <div className="text-[11px] text-emerald-800">เพดาน CPO แนะนำ</div>
            <div className="mt-1 text-lg font-bold text-emerald-800">≤ 10%</div>
            <div className="text-[10px] text-emerald-700">ตั้ง &quot;กำหนดเอง&quot; ไม่เกิน 10%/บิล</div>
          </div>
        </div>
      </section>

      {/* Two Columns: 5-Step Setup + Drink Shop Warning */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* GrabMerchant 5-Step Checklist */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ListChecks className="h-4 w-4 text-emerald-600" />
            ขั้นตอนตั้งค่า GrabMerchant โฆษณาหน้าค้นหา (ปรับให้ปลอดภัยกับร้านน้ำ)
          </h3>

          <ol className="mt-4 space-y-3 text-xs">
            <li className="flex gap-3 rounded-xl bg-slate-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 font-bold text-white">
                0
              </span>
              <div>
                <div className="font-bold text-slate-900">ก่อนยิงแอด: ใส่เมนูและรูปจริงให้ครบทุกแก้ว</div>
                <p className="mt-0.5 text-slate-600">
                  และตรวจสอบหมวดร้านค้าให้ตรง (หากลงทะเบียนผิดหมวด เช่น Breakfast ให้ทักแชต Grab Support ขอเปลี่ยน)
                </p>
              </div>
            </li>
            <li className="flex gap-3 rounded-xl bg-slate-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-bold text-white">
                1
              </span>
              <div>
                <div className="font-bold text-slate-900">
                  เข้าเมนู: เพิ่มยอดขาย → สร้าง → สร้างแคมเปญของคุณเอง → โฆษณาหน้าค้นหา
                </div>
                <p className="mt-0.5 text-slate-600">
                  ขั้นตอนที่ 1 กำหนดคำค้นหา: เลือก <strong>อัตโนมัติ (แนะนำ)</strong>
                </p>
              </div>
            </li>
            <li className="flex gap-3 rounded-xl bg-slate-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-bold text-white">
                2
              </span>
              <div>
                <div className="font-bold text-slate-900">
                  กลุ่มเป้าหมายและเวลา: เลือก &quot;ทุกคน&quot; + เปิด &quot;ทุกวันที่ร้านเปิด&quot;
                </div>
                <p className="mt-0.5 text-slate-600">
                  โฆษณาจะแสดงเฉพาะตอนร้านเปิดเท่านั้น (ตัวอย่างในคลิปรันแคมเปญ 60 วัน ปิด/ยกเลิกได้ตลอด)
                </p>
              </div>
            </li>
            <li className="flex gap-3 rounded-xl border-2 border-amber-300 bg-amber-50/70 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-600 font-bold text-white">
                3
              </span>
              <div>
                <div className="font-bold text-amber-950">
                  งบประมาณและ CPO (จุดชี้เป็นชี้ตายของร้านน้ำ!):
                </div>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-amber-900">
                  <li>
                    <strong>งบสูงสุดต่อวัน:</strong> ตั้ง <strong>฿200–300/วัน</strong> (เป็นเพดานสูงสุด — ถ้าไม่มีออเดอร์จากแอด จ่าย <strong>฿0</strong> และใช้เครดิตฟรี ฿400 ก่อน)
                  </li>
                  <li>
                    <strong>ค่าใช้จ่ายต่อคำสั่งซื้อ:</strong> อย่าปล่อยเป็น <em>อัตโนมัติ</em> เพราะร้านน้ำราคาแก้วละ 39–55 บ. ถ้าโดนเก็บ 30–41 บ./ออเดอร์จะขาดทุนทันที! ให้กด{' '}
                    <strong>&quot;กำหนดเอง (Manual)&quot;</strong> แล้วล็อกไม่เกิน <strong>10% ของยอดสั่งซื้อเฉลี่ย</strong> (เช่น ฿5–10/ออเดอร์)
                  </li>
                </ul>
              </div>
            </li>
            <li className="flex gap-3 rounded-xl bg-slate-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-bold text-white">
                4
              </span>
              <div>
                <div className="font-bold text-slate-900">
                  ตรวจสอบ → สร้างโฆษณา · และดัน &quot;เซตจับคู่ 2 แก้ว&quot; ขึ้นด้านบนเมนู
                </div>
                <p className="mt-0.5 text-slate-600">
                  ลูกค้าสั่ง 2 แก้วต่อบิล (AOV 85–95 บ.) จะช่วยให้เพดานแอด 10% (8.5–9.5 บ./บิล) แข่งประมูลตำแหน่งหน้าแรกได้ดีขึ้นโดยไม่กินกำไร
                </p>
              </div>
            </li>
          </ol>
        </div>

        {/* Formula & Billing Rules */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              สูตรตั้งราคาขายจากคอมเมนต์ครีเอเตอร์ (@aezs.tk)
            </h3>
            <div className="mt-3 space-y-2 rounded-xl bg-slate-900 p-4 font-mono text-xs text-emerald-300">
              <div>1) ราคาหน้าร้าน = (ต้นทุนรวม + ค่าแรง) × 2</div>
              <div>
                2) ราคาขายบน App = (ราคาหน้าร้าน + งบแอด {settings.aezsAdBufferPct}%) ÷ 0.679
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              ครีเอเตอร์ตอบคอมเมนต์ <code>Banbiwshop</code> และ <code>ออกแบบ</code>{' '}
              ว่าสูตรนี้ทำให้ร้านมีงบการตลาด <strong>10%</strong> เผื่อยิงแอดและทำโปรโดยไม่ขาดทุน
              (ตัวอย่างในคอมเมนต์: ราคาหน้าร้าน 50 บ. → ขายบนแอป ~80 บ.)
            </p>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5 shadow-xs">
            <h3 className="flex items-center gap-2 text-sm font-bold text-rose-900">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              ข้อควรระวังสำหรับร้านน้ำแก้วละ 39–55 บาท
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs text-rose-950">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                <span>
                  ราคาปัจจุบัน (39–55 บ.) ต่ำกว่าสูตร @aezs.tk อยู่พอสมควร ทำให้มีกำไรพื้นฐานแค่{' '}
                  <strong>+9.38 ถึง +14.93 บ./แก้ว</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                <span>
                  หากเปิด Auto CPO แล้วโดนเก็บ 32 บ./บิล กับลูกค้าที่สั่งแค่ 1 แก้ว ={' '}
                  <strong>ขาดทุนทันที -17 ถึง -22 บ./บิล</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>
                  <strong>ทางแก้ที่ดีที่สุด:</strong> (1) ล็อก Manual CPO ≤10% (2) ปักหมุดเซตคู่ 2 แก้ว
                  (3) หรือตั้งราคาป้ายสูงขึ้น 10 บ. แล้วใส่ส่วนลด 15%
                </span>
              </li>
            </ul>
            <button
              type="button"
              onClick={onJumpToSimulator}
              className="mt-4 w-full rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              ไปทดลองจำลองยิงแอด &amp; เซตคู่ในแท็บ Simulator →
            </button>
          </div>
        </div>
      </div>

      {/* Live Comparison Table: Current Prices vs @aezs.tk Formula */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-slate-900">
            ตารางเปรียบเทียบ: ราคาขายปัจจุบันของคุณ vs ราคาตามสูตร @aezs.tk (คำนวณสดจากต้นทุนจริง)
          </h3>
          <p className="text-xs text-slate-500">
            ช่วยให้เห็นช่องว่างราคาหากต้องการปรับราคาป้ายเผื่อจัดโปรโมชันหรือยิงแอด GrabAds
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2.5">เมนู</th>
                <th className="px-3 py-2.5 text-right">ต้นทุนจริง/แก้ว</th>
                <th className="px-3 py-2.5 text-right">ราคาขายปัจจุบัน</th>
                <th className="px-3 py-2.5 text-right">กำไรจริงปัจจุบัน</th>
                <th className="px-3 py-2.5 text-right">ราคาตามสูตร @aezs.tk</th>
                <th className="px-3 py-2.5 text-right">ส่วนต่างราคา</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metricsList.map((m) => {
                const aezsRounded = Math.ceil(m.aezsFormulaPrice);
                const diff = aezsRounded - m.menu.sellingPrice;
                return (
                  <tr key={m.menu.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{m.menu.name}</td>
                    <td className="px-3 py-2.5 text-right text-slate-600">
                      {m.realTotalCost.toFixed(2)} ฿
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                      {m.menu.sellingPrice} ฿
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-semibold ${
                        m.realNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {m.realNetProfit >= 0 ? '+' : ''}
                      {m.realNetProfit.toFixed(2)} ฿
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-indigo-700">
                      {aezsRounded} ฿
                    </td>
                    <td className="px-3 py-2.5 text-right text-amber-700">
                      {diff > 0 ? `+${diff} ฿` : `${diff} ฿`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
