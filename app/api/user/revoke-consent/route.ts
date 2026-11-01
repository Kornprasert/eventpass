import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session)
      return NextResponse.json({ error: "ไม่ได้เข้าสู่ระบบ" }, { status: 401 });

    const userId = session.user.id;

    // 1. ลบประวัติการปลดล็อกรูป
    await prisma.unlockedPhoto.deleteMany({
      where: { userId: userId },
    });

    // 2. ลบข้อมูล Face Vector (AI)
    await prisma.userFaceEmbedding.deleteMany({
      where: { userId: userId },
    });

    // 3. ล้างรูปภาพ และรีเซ็ตสถานะให้กลับไปเริ่มต้น (เพื่อให้ปุ่มสแกนหน้ากลับมา)
    await prisma.user.update({
      where: { id: userId },
      data: {
        temporaryFaceImage: null,
        approvalStatus: null, // เปิดใช้งานบรรทัดนี้ เพื่อล้างสถานะ
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Revoke Consent Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการลบข้อมูล" },
      { status: 500 },
    );
  }
}