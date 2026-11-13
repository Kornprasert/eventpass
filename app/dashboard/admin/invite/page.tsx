"use client";

import { useState, useEffect } from "react";
import { 
  MailPlus, 
  Send, 
  Copy, 
  Check, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  KeyRound,
  RefreshCw
} from "lucide-react";

interface InviteItem {
  id: string;
  code: string;
  email: string;
  isUsed: boolean;
  expiresAt: string;
  createdAt: string;
}

export default function AdminInvitePage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [invites, setInvites] = useState<InviteItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  
  // เก็บรหัสล่าสุดที่เพิ่งสร้างเสร็จ เพื่อโชว์ให้แอดมินเห็นชัดๆ
  const [latestInvite, setLatestInvite] = useState<InviteItem | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const fetchInvites = async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/admin/invite");
      if (res.ok) {
        const data = await res.json();
        setInvites(data.invites || []);
      }
    } catch (error) {
      console.error("Fetch invites error:", error);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchInvites();
  }, []);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    setLatestInvite(null);

    try {
      const res = await fetch("/api/admin/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (res.ok && data.invite) {
        setLatestInvite(data.invite);
        setEmail("");
        // อัปเดตตารางด้านล่างทันที
        setInvites((prev) => [data.invite, ...prev]);
      } else {
        alert(data.error || "ไม่สามารถสร้างรหัสเชิญได้");
      }
    } catch (error) {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6 font-sans min-h-screen bg-gray-50/50">
      
      {/* ส่วนหัว */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
          <MailPlus className="w-8 h-8 text-blue-600" />
          ส่งรหัสเชิญเข้าใช้งาน (Invite Users)
        </h1>
        <p className="text-sm text-gray-500 mt-2 ml-11">
          สร้างรหัสเชิญ (Invite Code) และส่งไปยังอีเมลของผู้ใช้งานเพื่ออนุญาตให้ลงทะเบียนเข้าสู่ระบบ EventPass
        </p>
      </div>

      {/* การ์ดฟอร์มสร้างรหัสเชิญ */}
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-blue-600" />
          ออกรหัสเชิญใหม่
        </h2>

        <form onSubmit={handleSendInvite} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="email"
              required
              placeholder="กรอกอีเมลผู้ใช้งาน (เช่น student@ku.th)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !email}
            className="px-6 py-3 bg-blue-600 text-white font-bold text-sm rounded-xl hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 transition-all shadow-sm disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                กำลังสร้างรหัส...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                สร้างและส่งรหัสเชิญ
              </>
            )}
          </button>
        </form>

        {/* แสดงผลรหัสที่เพิ่งสร้างเสร็จหมาดๆ */}
        {latestInvite && (
          <div className="mt-6 p-4 bg-blue-50/80 border border-blue-200 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-fadeIn">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-100 px-2.5 py-0.5 rounded-md">
                สร้างและส่งอีเมลสำเร็จ
              </span>
              <p className="text-sm text-gray-700 mt-1.5">
                ส่งรหัสเชิญไปที่ <strong>{latestInvite.email}</strong> เรียบร้อยแล้ว
              </p>
            </div>
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg border border-blue-200 shadow-sm">
              <span className="font-mono text-lg font-extrabold text-blue-700 tracking-wider">
                {latestInvite.code}
              </span>
              <button
                type="button"
                onClick={() => handleCopyCode(latestInvite.code)}
                className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition"
                title="คัดลอกรหัส"
              >
                {copiedCode === latestInvite.code ? (
                  <Check className="w-4 h-4 text-green-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ตารางประวัติการส่งรหัสเชิญ */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h3 className="text-sm font-bold text-gray-800">
            ประวัติการออกรหัสเชิญ ({invites.length} รายการล่าสุด)
          </h3>
          <button
            onClick={fetchInvites}
            className="text-xs text-gray-600 hover:text-blue-600 flex items-center gap-1 font-medium transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? "animate-spin" : ""}`} />
            รีเฟรช
          </button>
        </div>

        {loadingList ? (
          <div className="py-16 flex justify-center items-center text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : invites.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-500">
            ยังไม่มีประวัติการสร้างรหัสเชิญ
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-white sticky top-0 z-10 border-b border-gray-100 text-xs uppercase text-gray-500 font-semibold">
                <tr>
                  <th className="px-6 py-3.5">รหัสเชิญ (Code)</th>
                  <th className="px-6 py-3.5">อีเมลผู้รับ</th>
                  <th className="px-6 py-3.5">สถานะ</th>
                  <th className="px-6 py-3.5">วันหมดอายุ</th>
                  <th className="px-6 py-3.5 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invites.map((item) => {
                  const isExpired = new Date() > new Date(item.expiresAt);
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-6 py-3.5 font-mono font-bold text-gray-900">
                        {item.code}
                      </td>
                      <td className="px-6 py-3.5 text-gray-700">
                        {item.email}
                      </td>
                      <td className="px-6 py-3.5">
                        {item.isUsed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
                            <CheckCircle2 className="w-3.5 h-3.5" /> ใช้งานแล้ว
                          </span>
                        ) : isExpired ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
                            <XCircle className="w-3.5 h-3.5" /> หมดอายุ
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3.5 h-3.5" /> รอใช้งาน
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-gray-500">
                        {new Date(item.expiresAt).toLocaleString("th-TH", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          onClick={() => handleCopyCode(item.code)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-blue-600 bg-gray-100 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition"
                        >
                          {copiedCode === item.code ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-green-600" />
                              <span className="text-green-600">คัดลอกแล้ว</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>คัดลอกรหัส</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}