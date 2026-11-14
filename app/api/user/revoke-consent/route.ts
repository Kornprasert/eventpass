// ไฟล์: app/api/user/revoke-consent/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function DELETE() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !session.user) {
      return NextResponse.json({ error: "ไม่ได้เข้าสู่ระบบ" }, { status: 401 });
    }

    const userId = session.user.id;

    // 1. ลบประวัติการปลดล็อกรูปภาพทั้งหมด
    await prisma.unlockedPhoto.deleteMany({
      where: { userId: userId },
    });

    // 2. ลบข้อมูล Face Vector ทั้ง 5 มุมของ User ออกจากฐานข้อมูลอย่างเด็ดขาด
    await prisma.$executeRaw`DELETE FROM "UserFaceEmbedding" WHERE "userId" = ${userId}`;

    // 3. รีเซ็ตใบหน้าในรูปกิจกรรมที่เคยจับคู่หรือปลดเบลอไว้ ให้กลับไปเบลอและเป็นสถานะตั้งต้นทั้งหมด
    await prisma.detectedFace.updateMany({
      where: { matchedUserId: userId },
      data: {
        matchedUserId: null,
        isUnlocked: false,
        matchStatus: "UNMATCHED",
      },
    });

    // 4. ลบการแจ้งเตือนจับคู่ใบหน้าที่ค้างอยู่ของผู้ใช้นี้
    await prisma.notification.deleteMany({
      where: { userId: userId },
    });

    // 5. ล้างรูปใบหน้าอ้างอิง แต่คงสถานะ APPROVED ไว้ เพื่อไม่ให้ตอน Login เด้งไปหน้า waiting
    await prisma.user.update({
      where: { id: userId },
      data: {
        temporaryFaceImage: null,
        approvalStatus: "APPROVED",
      },
    });

    // 6. อัปเดตตารางความยินยอม (Consent) ให้เป็น WITHDRAWN
    await prisma.consent.updateMany({
      where: { userId: userId },
      data: {
        status: "WITHDRAWN",
      },
    });

    return NextResponse.json({
      success: true,
      message: "เพิกถอนความยินยอมและลบข้อมูลใบหน้าสำเร็จ",
    });
  } catch (error) {
    console.error("Revoke Consent Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการลบข้อมูล" },
      { status: 500 },
    );
  }
}
