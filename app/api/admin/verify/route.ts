import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

const prisma = new PrismaClient();

// ดึงข้อมูลผู้ใช้ที่รอการอนุมัติ (PENDING)
export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json(
        { error: "ไม่มีสิทธิ์เข้าถึง" },
        { status: 403 },
      );
    }

    const pendingUsers = await prisma.user.findMany({
      where: {
        role: { not: "admin" },
        approvalStatus: "PENDING",
      },
      select: {
        id: true,
        name: true,
        studentId: true,
        // หมายเหตุ: ถ้าใน schema.prisma ของคุณใช้ชื่อฟิลด์ว่า image ให้เปลี่ยนเป็น image แทน
        image: true,
      },
      orderBy: { createdAt: "asc" },
    });

    // แมปข้อมูลให้ตรงกับ interface PendingUser ในหน้าเว็บของคุณ
    const formattedUsers = pendingUsers.map((user) => ({
      id: user.id,
      name: user.name,
      studentId: user.studentId,
      temporaryFaceImage: user.image || null, // จับคู่ฟิลด์รูปภาพ
    }));

    return NextResponse.json(formattedUsers);
  } catch (error) {
    console.error("Fetch Pending Users Error:", error);
    return NextResponse.json(
      { error: "เซิร์ฟเวอร์เกิดข้อผิดพลาด" },
      { status: 500 },
    );
  }
}

// อัปเดตสถานะ (อนุมัติ / ปฏิเสธ)
export async function PATCH(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json(
        { error: "ไม่มีสิทธิ์เข้าถึง" },
        { status: 403 },
      );
    }

    const { userId, status } = await request.json();

    await prisma.user.update({
      where: { id: userId },
      data: { approvalStatus: status },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Verify Update Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถอัปเดตสถานะได้" },
      { status: 500 },
    );
  }
}