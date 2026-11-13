import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import UserStatusButtons from "./UserStatusButtons";
import { CheckCircle2, AlertCircle } from "lucide-react";

export default async function AdminUsersPage() {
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

  const users = await prisma.user.findMany({
    where: { role: { not: "admin" } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-6xl mx-auto font-sans text-black">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">จัดการผู้ใช้งาน</h1>
        <p className="text-gray-500 mt-1">
          ตรวจสอบรายชื่อและจัดการลบบัญชีผู้ใช้งานภายในองค์กร
        </p>
      </div>

      <Card className="shadow-sm border-gray-200">
        <CardHeader className="bg-gray-50 border-b border-gray-100 rounded-t-xl">
          <CardTitle className="text-lg">รายชื่อสมาชิกในระบบ</CardTitle>
          <CardDescription>
            พบผู้ใช้ทั้งหมด {users.length} คนในระบบ
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {users.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              ยังไม่มีผู้สมัครสมาชิกในระบบ
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-gray-200 text-sm text-gray-500">
                    <th className="p-4 font-semibold">ชื่อ - นามสกุล</th>
                    <th className="p-4 font-semibold">รหัสประจำตัว</th>
                    <th className="p-4 font-semibold">อีเมล</th>
                    <th className="p-4 font-semibold text-center">
                      สถานะใช้งาน
                    </th>
                    <th className="p-4 font-semibold text-center">การจัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b hover:bg-gray-50 transition"
                    >
                      <td className="p-4 font-medium text-gray-800">
                        {user.name}
                      </td>
                      <td className="p-4 text-gray-600">
                        {user.studentId || "-"}
                      </td>
                      <td className="p-4 text-gray-600">{user.email}</td>
                      <td className="p-4 text-center">
                        {user.onboardingComplete ? (
                          <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> พร้อมใช้งาน
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-bold">
                            <AlertCircle className="w-3.5 h-3.5" />{" "}
                            ยังสมัครไม่เสร็จ
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        {/* ส่งแค่ userId ไปให้ปุ่มลบทำงาน */}
                        <UserStatusButtons
                          userId={user.id}
                          userName={user.name}
                        />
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