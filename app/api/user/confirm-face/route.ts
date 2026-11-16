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

    // [แก้ไขจุดที่ 1] กรณีผู้ใช้กด "ไม่ใช่ฉัน" (REJECT) หรือ Admin กด "รีเซ็ตสิทธิ์ที่จับคู่ผิดคน" (ADMIN_RESET)
    // -> คืนค่ากลับเข้ากองกลาง (UNMATCHED) เพื่อให้เจ้าของตัวจริง (หรือคนที่กดผิด) กดค้นหาใหม่เจอได้!
    if (action === "REJECT" || (isAdmin && action === "ADMIN_RESET")) {
      const previousOwnerId = face.matchedUserId;

      await prisma.detectedFace.update({
        where: { id: detectedFaceId },
        data: {
          matchedUserId: null,
          isUnlocked: false,
          matchStatus: "UNMATCHED",
        },
      });

      if (previousOwnerId) {
        await prisma.unlockedPhoto.deleteMany({
          where: {
            userId: previousOwnerId,
            photoId: face.photoId,
          },
        });

        await prisma.notification.deleteMany({
          where: {
            userId: previousOwnerId,
            photoId: face.photoId,
          },
        });
      }

      return NextResponse.json({
        success: true,
        rejected: true,
        isUnlocked: false,
        message: "รีเซ็ตการจับคู่ใบหน้าและกลับไปเบลอเรียบร้อยแล้ว",
      });
    }

    // กรณีที่ 2: ผู้ใช้กด "ถอนความยินยอมใบหน้าในรูปนี้" (REVOKE_SINGLE) -> กลับไปเบลอใหม่
    // แต่ยังคง matchedUserId ไว้เพื่อให้กดที่กรอบใบหน้าตัวเองเพื่อปลดเบลอใหม่ได้ทันที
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

    // กรณีที่ 3: กดปลดเบลอใบหน้า (CONFIRM)
    const targetUnlockState =
      typeof forceUnlockState === "boolean" ? forceUnlockState : true;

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
