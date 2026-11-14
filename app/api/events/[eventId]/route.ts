// ไฟล์: app/api/events/[eventId]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { storage } from "@/lib/firebase";
import { ref, deleteObject } from "firebase/storage";

export const dynamic = "force-dynamic";

async function deleteFileFromFirebase(fileUrl: string | null) {
  if (!fileUrl) return;
  try {
    if (fileUrl.includes("/o/")) {
      const encodedPath = fileUrl.split("/o/")[1]?.split("?")[0];
      if (encodedPath) {
        const filePath = decodeURIComponent(encodedPath);
        await deleteObject(ref(storage, filePath));
      }
    }
  } catch (err) {
    console.warn("Firebase delete warning:", err);
  }
}

// GET: ดึงข้อมูลกิจกรรมและรูปภาพ (รองรับทั้ง Guest ที่ไม่ Login, User, และ Admin)
export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;
    const session = await auth.api.getSession({ headers: await headers() });

    const eventMeta = await prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, adminId: true },
    });

    if (!eventMeta) {
      return NextResponse.json({ error: "ไม่พบกิจกรรม" }, { status: 404 });
    }

    const isGuest = !session || !session.user;
    const userRole = isGuest
      ? "guest"
      : (session.user.role || "user").toLowerCase();
    const isAdmin =
      !isGuest &&
      (userRole === "admin" || eventMeta.adminId === session.user.id);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        photos: {
          where: isAdmin
            ? {}
            : {
                isPublished: true,
                status: "COMPLETED",
              },
          orderBy: { createdAt: "desc" },
          include: {
            faces: {
              include: {
                matchedUser: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    studentId: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "ไม่พบกิจกรรม" }, { status: 404 });
    }

    // หากเป็น Guest (ไม่ได้ Login): บังคับให้เห็นเฉพาะภาพเบลอเท่านั้น (ซ่อน URL ภาพชัดและปิดสถานะ isUnlocked)
    const sanitizedPhotos = event.photos.map((photo) => {
      if (isGuest) {
        const fallbackBlurred = photo.blurredUrl || photo.url;
        return {
          ...photo,
          url: fallbackBlurred,
          originalUrl: fallbackBlurred,
          blurredUrl: fallbackBlurred,
          faces: photo.faces.map((f) => ({
            ...f,
            isUnlocked: false,
            matchStatus: "UNMATCHED",
          })),
        };
      }
      return photo;
    });

    return NextResponse.json({
      ...event,
      photos: sanitizedPhotos,
      isAdmin,
      isGuest,
    });
  } catch (error) {
    console.error("Get Event Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}

// DELETE: ลบกิจกรรมและรูปภาพทั้งหมด (เฉพาะ Admin)
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session || !session.user) {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        photos: {
          select: { url: true, blurredUrl: true },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "ไม่พบกิจกรรมนี้" }, { status: 404 });
    }

    const isAdmin =
      (dbUser?.role || "").toLowerCase() === "admin" ||
      event.adminId === session.user.id;

    if (!isAdmin) {
      return NextResponse.json(
        { error: "คุณไม่มีสิทธิ์ลบกิจกรรมนี้" },
        { status: 403 },
      );
    }

    // 1. ลบไฟล์รูปภาพต้นฉบับและรูปเบลอในกิจกรรมนี้ออกจาก Firebase Storage
    for (const photo of event.photos) {
      await deleteFileFromFirebase(photo.url);
      await deleteFileFromFirebase(photo.blurredUrl);
    }

    // 2. ลบ Event ออกจากฐานข้อมูล (Cascade จะลบ Photo, DetectedFace, Notification ทั้งหมดอัตโนมัติ)
    await prisma.event.delete({
      where: { id: eventId },
    });

    return NextResponse.json({
      success: true,
      message: "ลบกิจกรรมและรูปภาพทั้งหมดเรียบร้อยแล้ว",
    });
  } catch (error) {
    console.error("Delete Event Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถลบกิจกรรมได้" },
      { status: 500 },
    );
  }
}
