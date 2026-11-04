"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Bell,
  Trash2,
  UserPlus,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Send,
  Users,
  FileSpreadsheet,
} from "lucide-react";

// ... (Type definitions และ State declarations เหมือนเดิม) ...

export default function AdminEventUploadAndStackPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.eventId as string;

  // States
  const [stackedPhotos, setStackedPhotos] = useState<StackedPhoto[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<
    AdminNotification[]
  >([]);
  const [members, setMembers] = useState<ImportedMember[]>([]);
  const [memberInput, setMemberInput] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const [loadingData, setLoadingData] = useState(true);
  const [importing, setImporting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ... (ฟังก์ชัน fetchAdminEventData, handleUploadToStack, handleDeletePhoto, handlePublishStack เหมือนเดิม) ...

  // ฟังก์ชัน Import สมาชิกด้วยการพิมพ์เอง
  const handleImportMembersText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberInput.trim()) return;

    const identifiers = memberInput
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    await executeImport(identifiers);
  };

  // ฟังก์ชัน Import สมาชิกด้วยไฟล์ (CSV/TXT)
  const handleImportMembersFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // เคลียร์ค่า input file เผื่อกรณีเลือกไฟล์เดิมซ้ำ
    if (fileInputRef.current) fileInputRef.current.value = "";

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      // อ่านข้อความจากไฟล์ แล้วแยกบรรทัดและลูกน้ำ
      const identifiers = text
        .split(/[\n\r,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (identifiers.length === 0) {
        alert("ไม่พบข้อมูลในไฟล์");
        return;
      }

      await executeImport(identifiers);
    };
    reader.readAsText(file);
  };

  // ฟังก์ชันกลางสำหรับเรียก API Import
  const executeImport = async (identifiers: string[]) => {
    setImporting(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/upload`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "IMPORT_MEMBERS", identifiers }),
      });

      const data = await res.json();
      if (res.ok) {
        alert(`นำเข้าสมาชิกสำเร็จ ${data.importedCount} บัญชี`);
        setMemberInput(""); // เคลียร์ช่องข้อความเผื่อพิมพ์ค้างไว้
        await fetchAdminEventData();
      } else {
        alert(data.error || "นำเข้าสมาชิกไม่สำเร็จ");
      }
    } catch (error) {
      console.error("Import error:", error);
      alert("เกิดข้อผิดพลาดในการนำเข้า");
    } finally {
      setImporting(false);
    }
  };

  const duplicateInStack = stackedPhotos.filter((p) => p.isDuplicate);

  if (loadingData) {
    return (
      <div className="p-8 text-center text-gray-600">
        กำลังโหลดข้อมูลจัดการแกลเลอรี...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 font-sans">
      {/* ... (ส่วนหัว และ Admin Notification เหมือนเดิม) ... */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* กล่อง Import สมาชิก */}
        <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-gray-900">
              <UserPlus className="w-5 h-5 text-blue-600" />
              <h2>1. Import สมาชิกเข้าถึงแกลเลอรีนี้</h2>
            </div>
            <span className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-medium">
              สมาชิกในงาน: {members.length} คน
            </span>
          </div>

          <p className="text-xs text-gray-500">
            เฉพาะบัญชีที่ถูก Import เท่านั้นจึงจะเปิดดูแกลเลอรีนี้ได้ (ยกเว้น
            Admin ที่เข้าได้ทุกแกลเลอรี)
          </p>

          <form onSubmit={handleImportMembersText} className="space-y-3">
            <textarea
              rows={3}
              value={memberInput}
              onChange={(e) => setMemberInput(e.target.value)}
              placeholder="กรอกอีเมล หรือ รหัสนิสิต คั่นด้วยลูกน้ำ (,) หรือขึ้นบรรทัดใหม่"
              className="w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="submit"
                disabled={importing || !memberInput.trim()}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-semibold rounded-xl text-sm transition"
              >
                {importing ? "กำลังนำเข้า..." : "Import จากข้อความ"}
              </button>

              {/* ปุ่ม Import จากไฟล์ */}
              <label className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white border-2 border-blue-600 text-blue-700 hover:bg-blue-50 cursor-pointer font-semibold rounded-xl text-sm transition">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Import จากไฟล์ CSV</span>
                <input
                  type="file"
                  accept=".csv, .txt"
                  ref={fileInputRef}
                  onChange={handleImportMembersFile}
                  className="hidden"
                  disabled={importing}
                />
              </label>
            </div>
          </form>

          {/* รายชื่อสมาชิกที่ถูก Import แล้ว */}
          <div className="border-t pt-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 mb-2">
              <Users className="w-4 h-4" />
              <span>รายชื่อสมาชิกที่มีสิทธิ์เข้าถึง ({members.length})</span>
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {members.length === 0 ? (
                <p className="text-xs text-gray-400">
                  ยังไม่มีสมาชิกที่ถูก Import
                </p>
              ) : (
                members.map((m) => (
                  <div
                    key={m.id}
                    className="text-xs flex justify-between items-center bg-gray-50 px-3 py-1.5 rounded-lg"
                  >
                    <span className="font-medium text-gray-800">
                      {m.user.name}
                    </span>
                    <span className="text-gray-500">
                      {m.user.email}{" "}
                      {m.user.studentId ? `(${m.user.studentId})` : ""}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* ... (กล่องอัปโหลดรูปเข้า Stack และคิวรูปภาพที่รอกด Publish เหมือนเดิม) ... */}
      </div>
    </div>
  );
}