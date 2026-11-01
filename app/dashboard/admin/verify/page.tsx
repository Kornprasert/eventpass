"use client";

import { useState, useEffect } from "react";
import * as XLSX from "xlsx";

interface ExcelRow {
  รหัสประจำตัว: string | number;
  ชื่อ: string;
  นามสกุล: string;
  อีเมล: string;
}

interface PendingUser {
  id: string;
  name: string;
  studentId: string;
  temporaryFaceImage: string | null;
}

export default function AdminVerifyPage() {
  const [excelData, setExcelData] = useState<ExcelRow[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);

  // ดึงข้อมูล PENDING จาก Database เมื่อโหลดหน้าเว็บ
  useEffect(() => {
    fetchPendingUsers();
  }, []);

  const fetchPendingUsers = async () => {
    const res = await fetch("/api/admin/verify");
    if (res.ok) {
      const data = await res.json();
      setPendingUsers(data);
    }
  };

  // ฟังก์ชันอัปเดตสถานะและรีเฟรชหน้าจอ
  const handleVerify = async (
    userId: string,
    status: "APPROVED" | "REJECTED",
  ) => {
    try {
      const res = await fetch("/api/admin/verify", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, status }),
      });

      if (res.ok) {
        // อัปเดต UI โดยลบคนที่จัดการแล้วออกจากลิสต์ทันที
        setPendingUsers((prev) => prev.filter((user) => user.id !== userId));
        alert(`ดำเนินการ ${status} เรียบร้อยแล้ว`);
      } else {
        // หากเซิร์ฟเวอร์ตอบกลับมาเป็น Error (เช่น 403, 500)
        const data = await res.json();
        alert(`เซิร์ฟเวอร์ปฏิเสธการทำงาน: ${data.error}`);
      }
    } catch (error) {
      console.error(error);
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้ โปรดตรวจสอบหน้าจอ Terminal ของระบบ");
    }
  };
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  return (
    <div className="p-8 font-sans">
      <h1 className="text-2xl font-bold mb-4">
        ตรวจสอบและอนุมัติผู้ใช้งานใหม่
      </h1>

      <div className="mb-8 p-4 border-2 border-dashed rounded-lg bg-gray-50">
        <label className="block mb-2 font-semibold">
          อัปโหลดไฟล์รายชื่ออ้างอิง (.xlsx, .csv)
        </label>
        <input
          type="file"
          accept=".xlsx, .xls, .csv"
          onChange={handleFileUpload}
          className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />
        {fileName && (
          <p className="mt-2 text-sm text-green-600">อัปโหลดแล้ว: {fileName}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* ฝั่งซ้าย: Excel */}
        <div className="border rounded-lg p-4 shadow-sm h-[500px] overflow-auto">
          <h2 className="text-xl font-bold mb-4">ฐานข้อมูลจาก Excel</h2>
          {excelData.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="p-2 border">รหัสประจำตัว</th>
                  <th className="p-2 border">ชื่อ-นามสกุล</th>
                  <th className="p-2 border">อีเมล</th>
                </tr>
              </thead>
              <tbody>
                {excelData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="p-2 border">{row.รหัสประจำตัว || "-"}</td>
                    <td className="p-2 border">
                      {row.ชื่อ} {row.นามสกุล}
                    </td>
                    <td className="p-2 border text-gray-600">
                      {row.อีเมล || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-gray-500 text-center mt-10">
              ยังไม่มีข้อมูลอ้างอิง
            </p>
          )}
        </div>

        {/* ฝั่งขวา: Database ดึงจาก API */}
        <div className="border rounded-lg p-4 shadow-sm h-[500px] overflow-auto">
          <h2 className="text-xl font-bold mb-4">
            ผู้ใช้งานรอการอนุมัติ ({pendingUsers.length})
          </h2>
          <div className="space-y-4">
            {pendingUsers.length > 0 ? (
              pendingUsers.map((user) => (
                <div
                  key={user.id}
                  className="p-4 border rounded-md flex gap-4 items-center bg-white"
                >
                  <div className="w-24 h-24 bg-gray-200 rounded-md flex items-center justify-center overflow-hidden">
                    {user.temporaryFaceImage ? (
                      <img
                        src={user.temporaryFaceImage}
                        alt="Face"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-gray-500">ไม่มีรูปภาพ</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <p>
                      <strong>ชื่อ:</strong> {user.name}
                    </p>
                    <p>
                      <strong>รหัส:</strong> {user.studentId}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() => handleVerify(user.id, "APPROVED")}
                        className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                      >
                        อนุมัติ
                      </button>
                      <button
                        onClick={() => handleVerify(user.id, "REJECTED")}
                        className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600"
                      >
                        ปฏิเสธ
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center mt-10">
                ไม่มีผู้ใช้รอการอนุมัติ
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}