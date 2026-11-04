"use client";

import { useState, useRef } from "react";
import * as XLSX from "xlsx";
import {
  FileSpreadsheet,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
} from "lucide-react";

type ExcelRowPreview = {
  rowNumber: number;
  studentId: string;
  email: string;
  name: string;
};

export default function ExcelMemberImportModal({
  eventId,
  onSuccess,
}: {
  eventId: string;
  onSuccess?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [previewRows, setPreviewRows] = useState<ExcelRowPreview[]>([]);
  const [manualIdentifiers, setManualIdentifiers] = useState("");
  const [loading, setLoading] = useState(false);
  const [importResult, setImportResult] = useState<{
    importedCount: number;
    unmatchedIdentifiers: string[];
    matchedUsers?: any[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. อ่านไฟล์ Excel เพื่อนำมาแสดงดูรายชื่อพรีวิวเฉยๆ
  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportResult(null);
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];

    const jsonData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, {
      defval: "",
    });

    const parsed: ExcelRowPreview[] = [];

    jsonData.forEach((row, index) => {
      let studentId = "";
      let email = "";
      let name = "";

      for (const [key, val] of Object.entries(row)) {
        const k = key.toLowerCase().trim();
        const v = String(val).trim();
        if (!v) continue;

        if (
          k.includes("student") ||
          k.includes("รหัส") ||
          k.includes("id") ||
          /^\d{8,12}$/.test(v)
        ) {
          if (!studentId) studentId = v;
        } else if (
          k.includes("email") ||
          k.includes("อีเมล") ||
          v.includes("@")
        ) {
          if (!email) email = v;
        } else if (k.includes("name") || k.includes("ชื่อ")) {
          if (!name) name = v;
        }
      }

      if (studentId || email || name) {
        parsed.push({
          rowNumber: index + 2,
          studentId,
          email,
          name,
        });
      }
    });

    setPreviewRows(parsed);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // 2. นำข้อมูลจากตารางที่พรีวิว หรือพิมพ์ชื่อ/รหัส User ในระบบด้วยตัวเองเพื่อกดยืนยัน Import
  const handleConfirmImport = async () => {
    const identifiers: string[] = [];

    // ดึงค่าจากตาราง Excel ที่อัปโหลดเข้ามาพรีวิว
    previewRows.forEach((r) => {
      if (r.studentId) identifiers.push(r.studentId);
      if (r.email) identifiers.push(r.email);
    });

    // รวมกับข้อความที่ Admin กรอก/พิมพ์ชื่อหรือรหัส User เพิ่มเติมในช่องกรอก
    if (manualIdentifiers.trim()) {
      manualIdentifiers
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((id) => identifiers.push(id));
    }

    if (identifiers.length === 0) {
      alert(
        "กรุณาอัปโหลดไฟล์ Excel เพื่อดูรายชื่อ หรือกรอกชื่อ/รหัสนิสิต/อีเมล User ในระบบก่อน",
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/upload`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "IMPORT_MEMBERS",
          identifiers,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setImportResult({
          importedCount: data.importedCount,
          unmatchedIdentifiers: data.unmatchedIdentifiers || [],
          matchedUsers: data.matchedUsers || [],
        });
        if (onSuccess) onSuccess();
      } else {
        alert(data.error || "นำเข้าสมาชิกไม่สำเร็จ");
      }
    } catch (error) {
      console.error("Excel Import Error:", error);
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => {
          setIsOpen(true);
          setImportResult(null);
          setPreviewRows([]);
          setManualIdentifiers("");
        }}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
      >
        <UserPlus className="w-4 h-4" />
        <span>Import สมาชิกเข้าแกลเลอรี (Excel / กรอกชื่อ)</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 font-bold text-lg text-gray-900">
                <FileSpreadsheet className="w-5 h-5 text-green-600" />
                <span>นำเข้าและตรวจสอบสมาชิกเข้าแกลเลอรี</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ส่วนที่ 1: อัปโหลด Excel มาดูเฉยๆ (Preview) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <FileSpreadsheet className="w-4 h-4 text-green-600" />
                <span>
                  ขั้นตอนที่ 1: อัปโหลดไฟล์ Excel เพื่อดูรายชื่อ (Preview)
                </span>
              </label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-green-400 bg-green-50/50 hover:bg-green-50 rounded-xl p-4 cursor-pointer transition">
                <span className="text-xs font-semibold text-green-800">
                  คลิกเพื่อเลือกไฟล์ Excel (.xlsx, .xls, .csv)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleExcelUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* ตารางแสดงผล Preview รายชื่อจาก Excel */}
            {previewRows.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                  <span>
                    รายชื่อที่อ่านจากไฟล์ Excel ({previewRows.length} แถว):
                  </span>
                  <button
                    onClick={() => setPreviewRows([])}
                    className="text-red-600 hover:underline"
                  >
                    ล้างข้อมูลพรีวิว
                  </button>
                </div>
                <div className="max-h-36 overflow-y-auto border rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-100 text-gray-700 sticky top-0">
                      <tr>
                        <th className="p-2 border-b">แถว</th>
                        <th className="p-2 border-b">รหัสนิสิต</th>
                        <th className="p-2 border-b">อีเมล</th>
                        <th className="p-2 border-b">ชื่อใน Excel</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, idx) => (
                        <tr key={idx} className="border-b last:border-b-0">
                          <td className="p-2 text-gray-500">{row.rowNumber}</td>
                          <td className="p-2 font-medium">
                            {row.studentId || "-"}
                          </td>
                          <td className="p-2 text-blue-600">
                            {row.email || "-"}
                          </td>
                          <td className="p-2">{row.name || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ส่วนที่ 2: ช่องกรอกชื่อ/รหัส User ในระบบเพื่อ Import */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <Search className="w-4 h-4 text-blue-600" />
                <span>
                  ขั้นตอนที่ 2: กรอกชื่อ, อีเมล หรือรหัสนิสิตของ User
                  ในระบบเพื่อ Import
                </span>
              </label>
              <textarea
                rows={3}
                value={manualIdentifiers}
                onChange={(e) => setManualIdentifiers(e.target.value)}
                placeholder="คุณสามารถพิมพ์หรือวางรายชื่อ User ในระบบเพิ่มเติมได้ที่นี่ (คั่นด้วยลูกน้ำหรือขึ้นบรรทัดใหม่) เช่น 6521650181, user@ku.th"
                className="w-full border rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[11px] text-gray-500">
                *ระบบจะนำข้อมูลจากตาราง Excel
                ด้านบนรวมกับข้อความที่คุณพิมพ์ในช่องนี้ ไปเทียบกับฐานข้อมูล User
                เพื่อให้สิทธิ์เข้าถึงแกลเลอรีทันที
              </p>
            </div>

            {/* แสดงผลสรุปหลังกด Import */}
            {importResult && (
              <div className="p-4 rounded-xl bg-gray-50 border space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-green-700 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Import สมาชิกเข้าแกลเลอรีสำเร็จจำนวน{" "}
                    {importResult.importedCount} บัญชี!
                  </span>
                </div>
                {importResult.matchedUsers &&
                  importResult.matchedUsers.length > 0 && (
                    <p className="text-gray-600">
                      รายชื่อที่พบและให้สิทธิ์:{" "}
                      {importResult.matchedUsers
                        .map((u) => u.name || u.email)
                        .join(", ")}
                    </p>
                  )}
                {importResult.unmatchedIdentifiers.length > 0 && (
                  <div className="text-amber-700 space-y-1 pt-1 border-t">
                    <div className="flex items-center gap-1 font-semibold">
                      <AlertCircle className="w-4 h-4" />
                      <span>
                        ไม่พบบัญชีผู้ใช้ในระบบสำหรับข้อมูลเหล่านี้ (
                        {importResult.unmatchedIdentifiers.length} รายการ):
                      </span>
                    </div>
                    <p className="text-gray-600 break-all">
                      {importResult.unmatchedIdentifiers.join(", ")}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 rounded-xl border text-sm hover:bg-gray-50"
              >
                ปิดหน้าต่าง
              </button>
              <button
                onClick={handleConfirmImport}
                disabled={
                  loading ||
                  (previewRows.length === 0 && !manualIdentifiers.trim())
                }
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-sm font-semibold transition"
              >
                {loading
                  ? "กำลังเทียบข้อมูลและ Import..."
                  : "ยืนยันการ Import สมาชิกเข้าแกลเลอรี"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}