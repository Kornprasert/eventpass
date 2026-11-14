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
        members: {
          select: { userId: true },
        },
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

    const memberUserIds = event.members
      .map((m) => m.userId)
      .filter((id): id is string => Boolean(id));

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
      memberUserIds,
      isAdmin,
      isGuest,
    });
  } catch (error) {
    console.error("Get Event Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}

// PATCH: แก้ไขข้อมูลกิจกรรม (ชื่อ, วันที่, รายละเอียด) เฉพาะ Admin
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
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
      select: { id: true, adminId: true },
    });

    if (!event) {
      return NextResponse.json({ error: "ไม่พบกิจกรรมนี้" }, { status: 404 });
    }

    const isAdmin =
      (dbUser?.role || "").toLowerCase() === "admin" ||
      event.adminId === session.user.id;

    if (!isAdmin) {
      return NextResponse.json(
        { error: "คุณไม่มีสิทธิ์แก้ไขกิจกรรมนี้" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, description, date } = body;

    if (!name || !date) {
      return NextResponse.json(
        { error: "กรุณาระบุชื่อกิจกรรมและวันที่จัดกิจกรรม" },
        { status: 400 }
      );
    }

    const updatedEvent = await prisma.event.update({
      where: { id: eventId },
      data: {
        name: name.trim(),
        description: description ? description.trim() : "",
        date: new Date(date),
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedEvent,
    });
  } catch (error) {
    console.error("Update Event Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถแก้ไขข้อมูลกิจกรรมได้" },
      { status: 500 }
    );
  }
}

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

    for (const photo of event.photos) {
      await deleteFileFromFirebase(photo.url);
      await deleteFileFromFirebase(photo.blurredUrl);
    }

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