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

    // กรณีผู้ใช้กด "ไม่ใช่ฉัน" (REJECT): ยกเลิกการจับคู่ และลบการแจ้งเตือนของภาพนั้นทิ้งทันที
    if (action === "REJECT") {
      await prisma.detectedFace.update({
        where: { id: detectedFaceId },
        data: {
          matchedUserId: null,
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
        isUnlocked: false,
      });
    }

    // กรณีผู้ใช้กด "ใช่ฉัน" (CONFIRM) หรือคลิกปลดเบลอในแกลเลอรี
    if (!isAdmin && face.matchedUserId && face.matchedUserId !== userId) {
      return NextResponse.json(
        { error: "คุณมีสิทธิ์จัดการเฉพาะใบหน้าของตนเองเท่านั้น" },
        { status: 403 },
      );
    }

    const targetUnlockState =
      isAdmin && typeof forceUnlockState === "boolean"
        ? forceUnlockState
        : true;

    await prisma.detectedFace.update({
      where: { id: detectedFaceId },
      data: {
        matchedUserId: face.matchedUserId || userId,
        isUnlocked: targetUnlockState,
        matchStatus: targetUnlockState ? "CONFIRMED" : "PENDING_USER",
      },
    });

    // บันทึกประวัติลงตาราง UnlockedPhoto
    if (targetUnlockState) {
      await prisma.unlockedPhoto.upsert({
        where: {
          userId_photoId: {
            userId: face.matchedUserId || userId,
            photoId: face.photoId,
          },
        },
        update: {},
        create: {
          userId: face.matchedUserId || userId,
          photoId: face.photoId,
        },
      });
    }

    // [แก้ไขตามที่ต้องการ] ลบการแจ้งเตือนของรูปภาพนี้ออกจากหน้าแจ้งเตือนทันทีเมื่อกด "ใช่ฉัน"
    await prisma.notification.deleteMany({
      where: {
        userId: userId,
        photoId: face.photoId,
      },
    });

    return NextResponse.json({
      success: true,
      isUnlocked: targetUnlockState,
    });
  } catch (error) {
    console.error("Confirm Face Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}