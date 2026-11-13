import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

const prisma = new PrismaClient();

// [แก้ไข] เปลี่ยนจาก PATCH เป็น DELETE สำหรับการลบบัญชีทิ้งถาวร
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ userId: string }> | { userId: string } }
) {
  try {
    // ป้องกันการลบข้อมูลโดยคนที่ไม่ใช่ Admin
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const resolvedParams = await params;
    const userId = resolvedParams.userId;

    // คำสั่งนี้จะลบ User คนนี้ทิ้ง และด้วย Prisma Relation (onDelete: Cascade)
    // ข้อมูลใบหน้า Vector, Session, Account ต่างๆ ที่โยงกับ User นี้จะถูกลบไปด้วยทั้งหมด
    await prisma.user.delete({
      where: { id: userId },
    });

    return NextResponse.json({
      success: true,
      message: "ลบบัญชีผู้ใช้งานออกจากระบบสำเร็จ",
    });
  } catch (error) {
    console.error("Delete User Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถลบบัญชีผู้ใช้งานได้ หรือไม่พบบัญชีนี้แล้ว" },
      { status: 500 },
    );
  }
}