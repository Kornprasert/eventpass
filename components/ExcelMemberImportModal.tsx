"use client";

import { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { FileSpreadsheet, UserPlus, CheckCircle2, AlertCircle, X } from "lucide-react";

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
  const [manualText, setManualText] = useState("");
  const [loading, setLoading] = useState(false);
  const [importResult, setImportResult] = useState<{
    importedCount: number;
    unmatchedIdentifiers: string[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // อ่านและแกะข้อมูลจากตาราง Excel (.xlsx, .xls, .csv)
  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportResult(null);
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];

    // แปลงตาราง Excel เป็น JSON
    const jsonData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, {
      defval: "",
    });

    const parsed: ExcelRowPreview[] = [];

    jsonData.forEach((row, index) => {
      let studentId = "";
      let email = "";
      let name = "";

      // ค้นหาคอลัมน์รหัสนิสิต อีเมล และชื่อ โดยอัตโนมัติ (รองรับทั้งหัวตารางภาษาไทยและอังกฤษ)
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
        } else if (k.includes("email") || k.includes("อีเมล") || v.includes("@")) {
          if (!email) email = v;
        } else if (k.includes("name") || k.includes("ชื่อ")) {
          if (!name) name = v;
        }
      }

      if (studentId || email) {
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

  // ส่งข้อมูลจากตาราง Excel ไปเทียบกับ Database เพื่อ Import เข้า Gallery
  const handleConfirmImport = async () => {
    const identifiers: string[] = [];

    previewRows.forEach((r) => {
      if (r.studentId) identifiers.push(r.studentId);
      if (r.email) identifiers.push(r.email);
    });

    if (manualText.trim()) {
      manualText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((id) => identifiers.push(id));
    }

    if (identifiers.length === 0) {
      alert("กรุณาเลือกไฟล์ตาราง Excel หรือกรอกรหัสนิสิต/อีเมลก่อน");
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
        });
        setPreviewRows([]);
        setManualText("");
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
      {/* ปุ่มกดเปิดหน้าต่าง Import สมาชิกในหน้า Gallery */}
      <button
        onClick={() => {
          setIsOpen(true);
          setImportResult(null);
        }}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
      >
        <UserPlus className="w-4 h-4" />
        <span>Import สมาชิกเข้าแกลเลอรี (Excel)</span>
      </button>

      {/* Modal เทียบตาราง Excel */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 font-bold text-lg text-gray-900">
                <FileSpreadsheet className="w-5 h-5 text-green-600" />
                <span>นำเข้าสมาชิกเข้าแกลเลอรีด้วยตาราง Excel</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ปุ่มอัปโหลดไฟล์ Excel (.xlsx, .xls, .csv) */}
            <div className="space-y-2">
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-green-400 bg-green-50/50 hover:bg-green-50 rounded-xl p-5 cursor-pointer transition">
                <FileSpreadsheet className="w-8 h-8 text-green-600 mb-1.5" />
                <span className="text-sm font-semibold text-green-800">
                  คลิกเพื่อเลือกไฟล์ Excel (.xlsx, .xls, .csv)
                </span>
                <span className="text-xs text-gray-500 mt-0.5">
                  ระบบจะดึงคอลัมน์ รหัสนิสิต (studentId) และ อีเมล (email) มาเทียบกับฐานข้อมูลให้อัตโนมัติ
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

            {/* ตาราง Preview ข้อมูลที่อ่านได้จากไฟล์ Excel ก่อนกดยืนยัน */}
            {previewRows.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                  <span>พบข้อมูลในตาราง Excel จำนวน {previewRows.length} แถว</span>
                  <button
                    onClick={() => setPreviewRows([])}
                    className="text-red-600 hover:underline"
                  >
                    ล้างตาราง
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto border rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-100 text-gray-700 sticky top-0">
                      <tr>
                        <th className="p-2 border-b">แถวที่</th>
                        <th className="p-2 border-b">รหัสนิสิต</th>
                        <th className="p-2 border-b">อีเมล</th>
                        <th className="p-2 border-b">ชื่อ-นามสกุล</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, idx) => (
                        <tr key={idx} className="border-b last:border-b-0">
                          <td className="p-2 text-gray-500">{row.rowNumber}</td>
                          <td className="p-2 font-medium">{row.studentId || "-"}</td>
                          <td className="p-2 text-blue-600">{row.email || "-"}</td>
                          <td className="p-2">{row.name || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ช่องพิมพ์เพิ่มด้วยมือ (เผื่อกรณีต้องการเพิ่มรายคน) */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-700">
                หรือกรอกรหัสนิสิต / อีเมลเพิ่มเติม (คั่นด้วยลูกน้ำหรือเว้นบรรทัด)
              </label>
              <textarea
                rows={2}
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="เช่น 6521650181, user@ku.th"
                className="w-full border rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* แสดงผลลัพธ์การเทียบตารางกับฐานข้อมูล */}
            {importResult && (
              <div className="p-4 rounded-xl bg-gray-50 border space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-green-700 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    เทียบตารางและ Import สมาชิกเข้าแกลเลอรีสำเร็จ {importResult.importedCount} บัญชี!
                  </span>
                </div>
                {importResult.unmatchedIdentifiers.length > 0 && (
                  <div className="text-amber-700 space-y-1">
                    <div className="flex items-center gap-1 font-semibold">
                      <AlertCircle className="w-4 h-4" />
                      <span>
                        รายชื่อจาก Excel ที่ยังไม่พบบัญชีในระบบ ({importResult.unmatchedIdentifiers.length} รายการ):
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
                disabled={loading || (previewRows.length === 0 && !manualText.trim())}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-sm font-semibold transition"
              >
                {loading
                  ? "กำลังเทียบตารางกับฐานข้อมูล..."
                  : `ยืนยันการ Import (${previewRows.length} แถว)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}