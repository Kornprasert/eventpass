"use client";

import { useState, useRef, useEffect } from "react";
import * as XLSX from "xlsx";
import {
  FileSpreadsheet,
  UploadCloud,
  Trash2,
  CheckCircle2,
  XCircle,
  UserCircle,
  Loader2,
} from "lucide-react";

// --- Types ---
interface ExcelRow {
  รหัสประจำตัว?: string | number;
  ชื่อ?: string;
  นามสกุล?: string;
}

interface PendingUser {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  faceImages: string[]; // รูป 5 มุม
}

export default function VerifyAccountPage() {
  // State ฝั่ง Excel
  const [excelData, setExcelData] = useState<ExcelRow[]>([]);
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State ฝั่ง รายชื่อรออนุมัติ
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // 1. จำลองการดึงข้อมูลคนที่เพิ่งลงทะเบียนมา (สถานะ PENDING)
  const fetchPendingUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch("/api/admin/pending-users");
      if (res.ok) {
        const data = await res.json();
        setPendingUsers(data.users || []);
      }
    } catch (error) {
      console.error("Fetch pending users error:", error);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  // 2. ฟังก์ชันอัปโหลด Excel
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
  };

  const handleClearFile = () => {
    setExcelData([]);
    setFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // 3. ฟังก์ชันกดยินยอม (อนุมัติ)
  const handleApprove = async (userId: string) => {
    setProcessingId(userId);
    try {
      const res = await fetch(`/api/admin/approve-user/${userId}`, {
        method: "PUT",
      });
      if (res.ok) {
        alert("✅ อนุมัติบัญชีสำเร็จ");
        // ลบคนนี้ออกจาก UI ฝั่งขวา
        setPendingUsers((prev) => prev.filter((user) => user.id !== userId));
      } else {
        alert("เกิดข้อผิดพลาดในการอนุมัติ");
      }
    } catch (error) {
      alert("เซิร์ฟเวอร์ขัดข้อง");
    } finally {
      setProcessingId(null);
    }
  };

  // 4. ฟังก์ชันกดปฏิเสธ (ลบข้อมูลทิ้งทั้งหมด)
  const handleReject = async (userId: string) => {
    if (
      !confirm(
        "⚠️ คุณแน่ใจหรือไม่ว่าต้องการปฏิเสธ? ข้อมูลภาพและบัญชีของผู้ใช้นี้จะถูกลบทิ้งทั้งหมด",
      )
    )
      return;

    setProcessingId(userId);
    try {
      const res = await fetch(`/api/admin/reject-user/${userId}`, {
        method: "DELETE", // ส่งคำสั่งไปลบทิ้ง
      });
      if (res.ok) {
        alert("🗑️ ปฏิเสธและลบข้อมูลบัญชีนี้เรียบร้อยแล้ว");
        // ลบคนนี้ออกจาก UI ฝั่งขวา
        setPendingUsers((prev) => prev.filter((user) => user.id !== userId));
      } else {
        alert("เกิดข้อผิดพลาดในการลบข้อมูล");
      }
    } catch (error) {
      alert("เซิร์ฟเวอร์ขัดข้อง");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto min-h-screen bg-gray-50/50 font-sans">
      <div className="mb-6 border-b pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
          <FileSpreadsheet className="w-8 h-8 text-blue-600" />
          ตรวจสอบและอนุมัติบัญชีผู้ใช้งาน
        </h1>
        <p className="text-sm text-gray-500 mt-2 ml-11">
          ใช้รายชื่อจากไฟล์ Excel อ้างอิงเพื่อตรวจสอบความถูกต้อง
          ก่อนกดอนุมัติรูปภาพใบหน้าที่ส่งเข้ามา
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ================= ฝั่งซ้าย: ตาราง Excel อ้างอิง ================= */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl shadow-sm border border-gray-200 sticky top-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-gray-500" />
            1. รายชื่ออ้างอิง (Excel)
          </h2>

          {!fileName ? (
            <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-gray-300 border-dashed rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-all">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <UploadCloud className="w-8 h-8 text-blue-500 mb-2" />
                <p className="text-sm text-gray-700 font-semibold">
                  อัปโหลดไฟล์ Excel (.xlsx)
                </p>
              </div>
              <input
                type="file"
                className="hidden"
                accept=".xlsx, .xls"
                ref={fileInputRef}
                onChange={handleExcelUpload}
              />
            </label>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-blue-50 p-3 rounded-lg border border-blue-100">
                <span className="text-sm font-semibold text-blue-800 line-clamp-1">
                  {fileName}
                </span>
                <button
                  onClick={handleClearFile}
                  className="text-red-500 hover:bg-red-100 p-1.5 rounded-md transition"
                  title="ลบไฟล์"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-[500px] overflow-y-auto border border-gray-200 rounded-lg">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-gray-100 sticky top-0 z-10 shadow-sm">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-gray-600 text-xs border-b">
                        รหัสประจำตัว
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600 text-xs border-b">
                        ชื่อ
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600 text-xs border-b">
                        นามสกุล
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {excelData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/50">
                        <td className="px-4 py-2 font-medium text-gray-900">
                          {row.รหัสประจำตัว || "-"}
                        </td>
                        <td className="px-4 py-2 text-gray-700">
                          {row.ชื่อ || "-"}
                        </td>
                        <td className="px-4 py-2 text-gray-700">
                          {row.นามสกุล || "-"}
                        </td>
                      </tr>
                    ))}
                    {excelData.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="text-center py-4 text-gray-400"
                        >
                          ไม่มีข้อมูล
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-gray-500 text-right">
                ข้อมูล {excelData.length} รายการ
              </p>
            </div>
          )}
        </div>

        {/* ================= ฝั่งขวา: รายชื่อรออนุมัติ พร้อมรูป 5 มุม ================= */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-bold text-gray-800 mb-2 flex items-center gap-2">
            <UserCircle className="w-5 h-5 text-gray-500" />
            2. คำขอลงทะเบียนบัญชี (รอดำเนินการ)
          </h2>

          {loadingUsers ? (
            <div className="flex justify-center items-center py-20 text-gray-400">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : pendingUsers.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-200 text-center text-gray-500">
              ไม่มีบัญชีที่รอการอนุมัติในขณะนี้
            </div>
          ) : (
            pendingUsers.map((user) => (
              <div
                key={user.id}
                className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 flex flex-col xl:flex-row gap-5 hover:border-blue-300 transition-colors"
              >
                {/* ข้อมูลโปรไฟล์ */}
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="bg-yellow-100 text-yellow-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                        Pending
                      </span>
                      <h3 className="font-bold text-lg text-gray-900 mt-2">
                        {user.firstName} {user.lastName}
                      </h3>
                      <p className="text-sm text-gray-600 font-medium">
                        รหัสประจำตัว:{" "}
                        <span className="text-blue-600">{user.studentId}</span>
                      </p>
                      <p className="text-xs text-gray-500 mt-1">{user.email}</p>
                    </div>
                  </div>

                  {/* ปุ่ม Action */}
                  <div className="flex gap-2 mt-5">
                    <button
                      onClick={() => handleApprove(user.id)}
                      disabled={processingId === user.id}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg text-sm font-bold flex justify-center items-center gap-1.5 transition disabled:opacity-50"
                    >
                      {processingId === user.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      ยินยอม (อนุมัติ)
                    </button>
                    <button
                      onClick={() => handleReject(user.id)}
                      disabled={processingId === user.id}
                      className="flex-1 bg-white hover:bg-red-50 text-red-600 border border-red-200 hover:border-red-300 py-2 rounded-lg text-sm font-bold flex justify-center items-center gap-1.5 transition disabled:opacity-50"
                    >
                      {processingId === user.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      ปฏิเสธ (ลบข้อมูล)
                    </button>
                  </div>
                </div>

                {/* รูปภาพ 5 มุม */}
                <div className="xl:w-[280px]">
                  <p className="text-xs font-semibold text-gray-500 mb-2">
                    ภาพถ่าย 5 มุมที่ใช้ยืนยัน
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {user.faceImages.map((imgUrl, i) => (
                      <div
                        key={i}
                        className={`bg-gray-100 rounded-md overflow-hidden aspect-square border ${i === 0 ? "col-span-3 aspect-[3/1.5]" : ""}`}
                      >
                        <img
                          src={imgUrl}
                          alt={`Face angle ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                    {/* กรณีมีรูปไม่ครบ 5 รูป ให้เติมกล่องว่าง */}
                    {Array.from({
                      length: Math.max(0, 5 - user.faceImages.length),
                    }).map((_, i) => (
                      <div
                        key={`empty-${i}`}
                        className="bg-gray-50 rounded-md aspect-square border border-dashed flex items-center justify-center text-xs text-gray-300"
                      >
                        N/A
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}