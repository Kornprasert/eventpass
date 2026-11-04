"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { CheckCircle2, FileSpreadsheet, AlertTriangle } from "lucide-react";

interface ExcelRow {
  รหัสประจำตัว?: string | number;
  อีเมล?: string;
  ชื่อ?: string;
}

export default function VerifyAccountByExcelPage() {
  const [excelData, setExcelData] = useState<ExcelRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [processing, setProcessing] = useState(false);

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const data = event.target?.result;
      const workbook = XLSX.read(data, { type: "binary" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      setExcelData(XLSX.utils.sheet_to_json<ExcelRow>(sheet));
    };
    reader.readAsBinaryString(file);
    e.target.value = "";
  };

  const handleConfirmVerification = async () => {
    if (excelData.length === 0) return;
    setProcessing(true);

    const identifiers = excelData
      .map((row) => (row.อีเมล ? String(row.อีเมล) : String(row.รหัสประจำตัว)))
      .filter((id) => id && id.trim() !== "" && id !== "undefined");

    try {
      const res = await fetch("/api/admin/verify-users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiers }),
      });

      const data = await res.json();
      if (res.ok) {
        alert(`อนุมัติบัญชีสำเร็จจำนวน ${data.verifiedCount} บัญชี`);
        setExcelData([]);
        setFileName("");
      } else {
        alert(data.error || "เกิดข้อผิดพลาดในการอนุมัติบัญชี");
      }
    } catch (error) {
      alert("เซิร์ฟเวอร์ขัดข้อง");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6 font-sans">
      <div className="bg-white p-6 rounded-2xl shadow-sm border">
        <div className="flex items-center gap-2 font-bold text-gray-900 text-xl mb-4">
          <FileSpreadsheet className="w-6 h-6 text-blue-600" />
          <h1>อนุมัติบัญชีผู้ใช้งาน (Verify Accounts) ด้วย Excel</h1>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          อัปโหลดไฟล์ Excel ที่มีคอลัมน์ "อีเมล" หรือ "รหัสประจำตัว"
          เพื่อยืนยันตัวตนและปลดล็อคบัญชีที่รอการอนุมัติ
        </p>

        <div className="p-6 border-2 border-dashed border-blue-200 rounded-xl bg-blue-50/50 mb-6">
          <input
            type="file"
            accept=".xlsx, .xls, .csv"
            onChange={handleExcelUpload}
            className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-blue-600 file:text-white file:font-semibold hover:file:bg-blue-700 cursor-pointer"
          />
          {fileName && (
            <p className="mt-3 text-sm text-green-600 font-medium">
              ไฟล์ที่เลือก: {fileName}
            </p>
          )}
        </div>

        {excelData.length > 0 && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <span className="font-semibold text-gray-700">
                ข้อมูลที่เตรียมอนุมัติ ({excelData.length} รายการ)
              </span>
              <button
                onClick={handleConfirmVerification}
                disabled={processing}
                className="bg-green-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400 flex items-center gap-2"
              >
                {processing ? (
                  <AlertTriangle className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                {processing ? "กำลังอนุมัติบัญชี..." : "ยืนยันการอนุมัติบัญชี"}
              </button>
            </div>

            <div className="max-h-64 overflow-y-auto border rounded-lg">
              <table className="w-full text-left text-sm bg-white">
                <thead className="bg-gray-100 sticky top-0">
                  <tr>
                    <th className="p-3 border-b">รหัสประจำตัว</th>
                    <th className="p-3 border-b">ชื่อ</th>
                    <th className="p-3 border-b">อีเมล</th>
                  </tr>
                </thead>
                <tbody>
                  {excelData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 border-b">
                      <td className="p-3">{row.รหัสประจำตัว || "-"}</td>
                      <td className="p-3">{row.ชื่อ || "-"}</td>
                      <td className="p-3">{row.อีเมล || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}