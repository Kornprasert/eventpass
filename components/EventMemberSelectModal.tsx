// ไฟล์: components/EventMemberSelectModal.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Search,
  CheckSquare,
  Square,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Save,
} from "lucide-react";

interface UserItem {
  id: string;
  name: string;
  email: string;
  studentId: string | null;
  hasScannedFace: boolean;
}

export default function EventMemberSelectModal({
  eventId,
}: {
  eventId: string;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/members`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
        setSelectedIds(new Set(data.selectedUserIds || []));
      }
    } catch (error) {
      console.error("Fetch members error:", error);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (isOpen) {
      fetchMembers();
    }
  }, [isOpen, fetchMembers]);

  // สลับการติ๊กเลือกรายคน
  const toggleUser = (userId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  // กรองรายชื่อตามคำค้นหา
  const filteredUsers = users.filter((u) => {
    const q = searchQuery.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.studentId || "").toLowerCase().includes(q)
    );
  });

  // ปุ่มเลือกทั้งหมด (ตามที่แสดงผลอยู่)
  const handleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredUsers.forEach((u) => next.add(u.id));
      return next;
    });
  };

  // ปุ่มเอาติ๊กออกทั้งหมด
  const handleClearAll = () => {
    setSelectedIds(new Set());
  };

  // บันทึกรายชื่อลงฐานข้อมูล
  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: Array.from(selectedIds) }),
      });

      if (res.ok) {
        setIsOpen(false);
        // ส่งสัญญาณบอกให้ตาราง EventAttendancePanel อัปเดตข้อมูลทั้ง 3 กลุ่มทันที
        window.dispatchEvent(new Event("attendance-updated"));
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "บันทึกรายชื่อไม่สำเร็จ");
      }
    } catch {
      alert("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm transition cursor-pointer"
      >
        <Users className="w-4 h-4" />
        <span>เลือกรายชื่อผู้เข้าร่วม</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden">
            {/* ส่วนหัว Modal */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-gray-900">
                    จัดการรายชื่อผู้มีสิทธิ์เข้าร่วมกิจกรรม
                  </h3>
                  <p className="text-xs text-gray-500">
                    ติ๊กเลือกสมาชิกที่มีรายชื่อในกิจกรรมนี้ เพื่อใช้ตรวจสอบสถานะการเข้าร่วมด้วย AI
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !saving && setIsOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-200 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* แถบค้นหา และปุ่มเลือกทั้งหมด */}
            <div className="p-4 border-b border-gray-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อ, รหัสประจำตัว หรืออีเมล..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="px-3 py-1.5 text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition cursor-pointer"
                >
                  เลือกทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-3 py-1.5 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition cursor-pointer"
                >
                  ล้างทั้งหมด
                </button>
              </div>
            </div>

            {/* รายการสมาชิกให้กดติ๊กเลือก */}
            <div className="p-4 overflow-y-auto flex-1 space-y-2">
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center text-gray-500">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-600 mb-2" />
                  <p className="text-sm">กำลังดึงรายชื่อสมาชิกในระบบ...</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-sm">
                  ไม่พบรายชื่อสมาชิกที่ค้นหา
                </div>
              ) : (
                filteredUsers.map((user) => {
                  const isChecked = selectedIds.has(user.id);
                  return (
                    <div
                      key={user.id}
                      onClick={() => toggleUser(user.id)}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition select-none ${
                        isChecked
                          ? "bg-blue-50/60 border-blue-400"
                          : "bg-white border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {isChecked ? (
                          <CheckSquare className="w-5 h-5 text-blue-600 shrink-0" />
                        ) : (
                          <Square className="w-5 h-5 text-gray-400 shrink-0" />
                        )}
                        <div className="truncate">
                          <p className="text-sm font-bold text-gray-900 truncate">
                            {user.name}{" "}
                            {user.studentId && (
                              <span className="text-xs font-normal text-gray-500">
                                ({user.studentId})
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {user.hasScannedFace ? (
                          <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-[11px] font-bold">
                            <CheckCircle2 className="w-3 h-3" /> มีใบหน้า AI
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full text-[11px] font-bold">
                            <AlertCircle className="w-3 h-3" /> ยังไม่สแกนหน้า
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* ส่วนท้าย Modal: สรุปจำนวนที่เลือก และปุ่มบันทึก */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-700">
                เลือกแล้ว{" "}
                <strong className="text-blue-600">{selectedIds.size}</strong> คน
                จากทั้งหมด {users.length} คน
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-200 rounded-xl transition cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      กำลังบันทึก...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      บันทึกรายชื่อ
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}