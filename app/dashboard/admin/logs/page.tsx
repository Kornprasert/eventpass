import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function AdminLogsPage() {
  // 1. ตรวจสอบ Session และสิทธิ์ Admin
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (dbUser?.role !== "admin") {
    redirect("/dashboard");
  }

  // 2. ดึงข้อมูลกิจกรรมล่าสุดจากตารางต่างๆ เพื่อจำลองเป็น Log
  // ดึงผู้สมัครสมาชิกใหม่ 20 คนล่าสุด
  const recentUsers = await prisma.user.findMany({
    take: 20,
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  // ดึงรูปภาพที่อัปโหลด 20 รูปล่าสุด
  const recentPhotos = await prisma.photo.findMany({
    take: 20,
    orderBy: { createdAt: "desc" },
    include: { event: { select: { name: true } } },
  });

  // 3. นำข้อมูลมารวมกัน แปลงเป็นรูปแบบ Log และเรียงลำดับเวลาจากใหม่ไปเก่า
  const logs = [
    ...recentUsers.map((user) => ({
      id: `user-${user.id}`,
      type: "USER_REGISTER",
      message: `ผู้ใช้ใหม่สมัครสมาชิก: ${user.name} (${user.email})`,
      date: user.createdAt,
      status: "info",
    })),
    ...recentPhotos.map((photo) => ({
      id: `photo-${photo.id}`,
      type: "PHOTO_UPLOAD",
      message: `อัปโหลดรูปภาพใหม่ในกิจกรรม "${photo.event.name}"`,
      date: photo.createdAt,
      status: photo.status === "COMPLETED" ? "success" : "processing",
    })),
  ]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 30); // ตัดเอาแค่ 30 รายการล่าสุด

  // ฟังก์ชันช่วยแสดงสีของป้ายกำกับ (Badge) ตามประเภท
  const getTypeBadge = (type: string) => {
    if (type === "USER_REGISTER") return <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-bold border border-purple-200">สมัครสมาชิก</span>;
    if (type === "PHOTO_UPLOAD") return <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold border border-blue-200">อัปโหลดรูป</span>;
    return <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-bold border border-gray-200">ระบบ</span>;
  };

  const getStatusIcon = (status: string) => {
    if (status === "success") return "🟢";
    if (status === "processing") return "🟡";
    return "🔵";
  };

  return (
    <div className="max-w-6xl mx-auto font-sans text-black">
      {/* ส่วนหัว */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">System Logs</h1>
        <p className="text-gray-500 mt-1">บันทึกกิจกรรมและการทำงานของระบบ (Recent Activities)</p>
      </div>

      {/* ตารางแสดง Logs */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            ยังไม่มีบันทึกกิจกรรมในระบบ
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-sm text-gray-600">
                <th className="p-4 font-semibold w-16 text-center">สถานะ</th>
                <th className="p-4 font-semibold w-40">วัน-เวลา</th>
                <th className="p-4 font-semibold w-32">ประเภท</th>
                <th className="p-4 font-semibold">รายละเอียดกิจกรรม</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50 transition">
                  <td className="p-4 text-center text-lg">{getStatusIcon(log.status)}</td>
                  <td className="p-4 text-gray-500 whitespace-nowrap">
                    {new Date(log.date).toLocaleString("th-TH", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </td>
                  <td className="p-4">{getTypeBadge(log.type)}</td>
                  <td className="p-4 font-medium text-gray-800">{log.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-4 text-xs text-gray-400 text-right">
        * ข้อมูล Log นี้ถูกสร้างขึ้นจากการดึงข้อมูลล่าสุดของตาราง User และ Photo
      </div>
    </div>
  );
}