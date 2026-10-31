import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import UserStatusButtons from "../users/UserStatusButtons"; // เรียกใช้ปุ่มเดิมที่คุณเพิ่งแยกไฟล์ไว้

export default async function VerifyUsersPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (dbUser?.role !== "admin") redirect("/dashboard");

  // ดึงเฉพาะคนที่สถานะ PENDING เท่านั้น
  const pendingUsers = await prisma.user.findMany({
    where: { 
      role: { not: "admin" },
      approvalStatus: "PENDING"
    },
    orderBy: { createdAt: "asc" }, // เรียงตามคิว คนที่รอนานสุดขึ้นก่อน
  });

  return (
    <div className="max-w-6xl mx-auto font-sans text-black">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">ตรวจสอบสมาชิกใหม่</h1>
        <p className="text-gray-500 mt-1">
          เปิดหน้าต่างนี้ควบคู่กับไฟล์ Excel เพื่อตรวจสอบความถูกต้อง ก่อนกดยืนยันรับเข้าสู่ระบบ
        </p>
      </div>

      <Card className="shadow-sm border-gray-200 border-t-4 border-t-blue-500">
        <CardHeader className="bg-gray-50 border-b border-gray-100">
          <CardTitle className="text-lg">คิวรอตรวจสอบ</CardTitle>
          <CardDescription>มีผู้ใช้รอตรวจสอบทั้งหมด {pendingUsers.length} คน</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {pendingUsers.length === 0 ? (
            <div className="p-16 text-center">
              <span className="text-4xl block mb-4">🎉</span>
              <p className="text-gray-500 font-medium text-lg">ไม่มีคิวรอตรวจสอบแล้ว!</p>
              <p className="text-sm text-gray-400">คุณจัดการสมาชิกใหม่ครบทุกคนแล้ว</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-gray-200 text-sm text-gray-500">
                    <th className="p-4 font-semibold">ชื่อ - นามสกุล</th>
                    <th className="p-4 font-semibold">รหัสประจำตัว (เทียบ Excel)</th>
                    <th className="p-4 font-semibold">อีเมล</th>
                    <th className="p-4 font-semibold text-center">การตัดสินใจ</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingUsers.map((user) => (
                    <tr key={user.id} className="border-b hover:bg-gray-50 transition">
                      <td className="p-4 font-bold text-blue-900">{user.name}</td>
                      <td className="p-4 text-gray-800 font-mono bg-gray-50">{user.studentId || "-"}</td>
                      <td className="p-4 text-gray-600">{user.email}</td>
                      <td className="p-4 text-center">
                        {/* ใช้ปุ่มสำเร็จรูปที่คุณแยกไฟล์ไว้จัดการต่อได้เลย */}
                        <UserStatusButtons user={user} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}