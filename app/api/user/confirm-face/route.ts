// ไฟล์: app/api/user/confirm-face/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !session.user) {
      return NextResponse.json(
        { error: "กรุณาเข้าสู่ระบบก่อนปลดล็อกใบหน้า" },
        { status: 401 },
      );
    }

    const { detectedFaceId, forceUnlockState, action } = await request.json();

    const face = await prisma.detectedFace.findUnique({
      where: { id: detectedFaceId },
      include: {
        photo: {
          include: { event: true },
        },
      },
    });

    if (!face) {
      return NextResponse.json({ error: "ไม่พบข้อมูลใบหน้า" }, { status: 404 });
    }

    const userId = session.user.id;
    const userRole = (session.user.role || "").toLowerCase();
    const isAdmin = userRole === "admin" || face.photo.event.adminId === userId;

    if (!isAdmin && face.matchedUserId !== userId) {
      return NextResponse.json(
        { error: "คุณมีสิทธิ์จัดการเฉพาะใบหน้าของตนเองเท่านั้น" },
        { status: 403 },
      );
    }

    // กรณีผู้ใช้กด "ไม่ใช่ฉัน" (REJECT): ยกเลิกการจับคู่ และลบการแจ้งเตือนของภาพนั้นทิ้ง
    if (action === "REJECT") {
      await prisma.detectedFace.update({
        where: { id: detectedFaceId },
        data: {
          isUnlocked: false,
          matchStatus: "REJECTED",
        },
      });

      await prisma.notification.deleteMany({
        where: {
          userId: userId,
          photoId: face.photoId,
        },
      });

      return NextResponse.json({
        success: true,
        rejected: true,
        message: "บันทึกข้อมูลและลบการแจ้งเตือนของรูปนี้เรียบร้อยแล้ว",
      });
    }

    // กรณีผู้ใช้กด "ใช่ฉัน" (ปลดเบลอใบหน้า) หรือ Admin กดสลับสถานะ
    const targetUnlockState =
      isAdmin && typeof forceUnlockState === "boolean"
        ? forceUnlockState
        : true;

    await prisma.detectedFace.update({
      where: { id: detectedFaceId },
      data: {
        isUnlocked: targetUnlockState,
        matchStatus: targetUnlockState ? "CONFIRMED" : "PENDING_USER",
      },
    });

    // เมื่อกด "ใช่ฉัน" แล้ว อัปเดตแจ้งเตือนของรูปนั้นว่าอ่านแล้ว
    if (targetUnlockState) {
      await prisma.notification.updateMany({
        where: {
          userId: userId,
          photoId: face.photoId,
        },
        data: { isRead: true },
      });
    }

    return NextResponse.json({
      success: true,
      isUnlocked: targetUnlockState,
    });
  } catch (error) {
    console.error("Confirm Face Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}
