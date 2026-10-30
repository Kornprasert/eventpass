import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

// 1. Server Action: ฟังก์ชันนี้จะทำงานบนฝั่ง Server เมื่อแอดมินกดปุ่มอนุมัติ
async function approveUserAction(formData: FormData) {
  "use server";
  
  const userId = formData.get("userId") as string;
  if (!userId) return;

  // อัปเดตสถานะเป็น APPROVED และเปลี่ยน Role ให้เป็น member
  await prisma.user.update({
    where: { id: userId },
    data: { 
      approvalStatus: "APPROVED",
      role: "member" 
    },
  });

  // สั่งให้ Next.js รีเฟรชข้อมูลหน้านี้ใหม่ทันที
  revalidatePath("/dashboard/admin/users");
}

export default async function AdminUsersPage() {
  // 2. ตรวจสอบ Session และสิทธิ์ Admin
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

  // 3. ดึงรายชื่อผู้ใช้ (ไม่รวมแอดมินด้วยกันเอง) 
  // จัดเรียงให้ PENDING ขึ้นก่อน แล้วตามด้วยวันที่สมัครล่าสุด
  const users = await prisma.user.findMany({
    where: { role: { not: "admin" } },
    orderBy: [
      { approvalStatus: "desc" },
      { createdAt: "desc" }
    ],
  });

  return (
    <div className="max-w-6xl mx-auto font-sans text-black">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">จัดการผู้ใช้งาน</h1>
        <p className="text-gray-500 mt-1">
          ตรวจสอบและอนุมัติสิทธิ์การใช้งานสำหรับบุคลากรภายในองค์กร
        </p>
      </div>

      <Card className="shadow-sm border-gray-200">
        <CardHeader className="bg-gray-50 border-b border-gray-100 rounded-t-xl">
          <CardTitle className="text-lg">รายชื่อผู้สมัครสมาชิก</CardTitle>
          <CardDescription>พบผู้ใช้ทั้งหมด {users.length} คนในระบบ</CardDescription>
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
                    <th className="p-4 font-semibold text-center">สถานะ</th>
                    <th className="p-4 font-semibold text-center">การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50 transition">
                      <td className="p-4 font-medium text-gray-900">{user.name}</td>
                      <td className="p-4 text-gray-600">{user.studentId || "-"}</td>
                      <td className="p-4 text-gray-500">{user.email}</td>
                      
                      {/* ป้ายสถานะ */}
                      <td className="p-4 text-center">
                        {user.approvalStatus === "APPROVED" ? (
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold border border-green-200">
                            ใช้งานได้
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold border border-yellow-200">
                            รอตรวจสอบ
                          </span>
                        )}
                      </td>

                      {/* ปุ่มจัดการ (ใช้ Form คู่กับ Server Action) */}
                      <td className="p-4 text-center">
                        {user.approvalStatus === "PENDING" ? (
                          <form action={approveUserAction}>
                            <input type="hidden" name="userId" value={user.id} />
                            <Button type="submit" size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
                              อนุมัติสิทธิ์
                            </Button>
                          </form>
                        ) : (
                          <Button size="sm" variant="outline" className="text-red-500 hover:text-red-600 hover:bg-red-50 border-red-200" disabled>
                            ระงับบัญชี
                          </Button>
                        )}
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