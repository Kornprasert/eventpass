import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "ไม่ได้เข้าสู่ระบบ" }, { status: 401 });
    }

    const { detectedFaceId, forceUnlockState } = await request.json();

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

    const userRole = (session.user.role || "").toLowerCase();
    const isAdmin =
      userRole === "admin" || face.photo.event.adminId === session.user.id;

    // ถ้าเป็น User ทั่วไป จะถูกบังคับให้ปลดเบลอได้เฉพาะใบหน้าของตัวเองเท่านั้น
    // แต่ถ้าเป็น Admin จะข้ามการบล็อกนี้ทั้งหมด
    if (!isAdmin && face.matchedUserId !== session.user.id) {
      return NextResponse.json(
        { error: "คุณมีสิทธิ์ปลดเบลอเฉพาะใบหน้าของตนเองเท่านั้น" },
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
        isUnlocked: targetUnlockState,
        matchStatus: targetUnlockState ? "CONFIRMED" : "PENDING_USER",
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