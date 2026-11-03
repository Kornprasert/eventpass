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

    // 1. ลบประวัติการปลดล็อกรูปภาพทั้งหมด
    await prisma.unlockedPhoto.deleteMany({
      where: { userId: userId },
    });

    // 2. ลบข้อมูล Face Vector ของ User ออกจากฐานข้อมูลทั้งหมดอย่างเด็ดขาด
    await prisma.$executeRaw`DELETE FROM "UserFaceEmbedding" WHERE "userId" = ${userId}`;

    // 3. รีเซ็ตใบหน้าในรูปกิจกรรมที่ระบบเคยจับคู่กับ User คนนี้ไว้ ให้กลับไปสถานะตั้งต้น
    await prisma.detectedFace.updateMany({
      where: { matchedUserId: userId },
      data: {
        matchedUserId: null,
        matchStatus: "UNMATCHED",
      },
    });

    // 4. ล้างข้อมูลรูปชั่วคราว และรีเซ็ตสถานะเป็น PENDING เพื่อให้สามารถสแกนหน้าใหม่ได้
    await prisma.user.update({
      where: { id: userId },
      data: {
        temporaryFaceImage: null,
        approvalStatus: "PENDING",
      },
    });

    // 5. อัปเดตตารางความยินยอม (Consent) ให้เป็น WITHDRAWN
    await prisma.consent.updateMany({
      where: { userId: userId },
      data: {
        status: "WITHDRAWN",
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