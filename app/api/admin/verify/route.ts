import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // แก้ไขบรรทัดนี้: ดึง prisma จากโฟลเดอร์ lib
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

// ดึงข้อมูลผู้ใช้ที่รอการอนุมัติ (PENDING)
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
        temporaryFaceImage: true, // 1. แก้จาก image: true เป็น temporaryFaceImage: true
      },
      orderBy: { createdAt: "asc" },
    });

    const formattedUsers = pendingUsers.map((user) => ({
      id: user.id,
      name: user.name,
      studentId: user.studentId || "-", // 2. ดักไว้ว่าถ้าไม่มีรหัสในระบบ ให้แสดงเครื่องหมาย "-"
      temporaryFaceImage: user.temporaryFaceImage || null, // 3. ดึงค่าจาก temporaryFaceImage โดยตรง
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

    // ทำการอัปเดตสถานะผู้ใช้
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