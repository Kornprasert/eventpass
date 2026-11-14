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
        { error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" },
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

    // ตรวจสอบสิทธิ์: ถ้าไม่ใช่ Admin ต้องเป็นเจ้าของใบหน้านั้นเท่านั้น
    if (!isAdmin && face.matchedUserId && face.matchedUserId !== userId) {
      return NextResponse.json(
        { error: "คุณมีสิทธิ์จัดการเฉพาะใบหน้าของตนเองเท่านั้น" },
        { status: 403 },
      );
    }

    // กรณีที่ 1: ผู้ใช้กด "ไม่ใช่ฉัน" (REJECT) ตอนค้นหาใบหน้า -> ยกเลิกการจับคู่และลบแจ้งเตือน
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

    // กรณีที่ 2: ผู้ใช้กด "ถอนความยินยอมใบหน้าในรูปนี้" (REVOKE_SINGLE) -> กลับไปเบลอใหม่
    // แต่ยังคง matchedUserId ไว้เพื่อให้กดที่กรอบใบหน้าตัวเองเพื่อปลดเบลอใหม่ หรือกดค้นหาใหม่ได้
    if (action === "REVOKE_SINGLE") {
      await prisma.detectedFace.update({
        where: { id: detectedFaceId },
        data: {
          isUnlocked: false,
          matchStatus: "PENDING_USER",
        },
      });

      await prisma.unlockedPhoto.deleteMany({
        where: {
          userId: face.matchedUserId || userId,
          photoId: face.photoId,
        },
      });

      return NextResponse.json({
        success: true,
        isUnlocked: false,
        message: "ถอนความยินยอมและเบลอใบหน้าในรูปนี้เรียบร้อยแล้ว",
      });
    }

    // กรณีที่ 3: กดปลดเบลอใบหน้า (CONFIRM) หรือ Admin กดสลับสถานะ ল็อก/ปลดล็อก
    const targetUnlockState =
      isAdmin && typeof forceUnlockState === "boolean"
        ? forceUnlockState
        : typeof forceUnlockState === "boolean"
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
    } else {
      await prisma.unlockedPhoto.deleteMany({
        where: {
          userId: face.matchedUserId || userId,
          photoId: face.photoId,
        },
      });
    }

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