// ไฟล์: app/api/events/[eventId]/photo/[photoId]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { storage } from "@/lib/firebase";
import { ref, deleteObject } from "firebase/storage";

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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ eventId: string; photoId: string }> },
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { photoId } = await params;
    const body = await request.json();
    const { isPublished } = body;

    const updatedPhoto = await prisma.photo.update({
      where: { id: photoId },
      data: { isPublished },
    });

    return NextResponse.json({ success: true, photo: updatedPhoto });
  } catch (error) {
    console.error("Update photo error:", error);
    return NextResponse.json(
      { error: "Failed to update photo" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ eventId: string; photoId: string }> },
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { eventId, photoId } = await params;

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { adminId: true },
    });

    const userRole = (session.user.role || "").toLowerCase();
    const isAdmin =
      userRole === "admin" || (event && event.adminId === session.user.id);

    if (!isAdmin) {
      return NextResponse.json(
        { error: "เฉพาะผู้ดูแลระบบเท่านั้นที่สามารถลบรูปภาพได้" },
        { status: 403 },
      );
    }

    const photo = await prisma.photo.findUnique({
      where: { id: photoId },
      select: { url: true, blurredUrl: true },
    });

    if (photo) {
      await deleteFileFromFirebase(photo.url);
      await deleteFileFromFirebase(photo.blurredUrl);
      await prisma.photo.delete({
        where: { id: photoId },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete photo error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถลบรูปภาพได้" },
      { status: 500 },
    );
  }
}
