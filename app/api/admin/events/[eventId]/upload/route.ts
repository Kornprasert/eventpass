// ไฟล์: app/api/admin/events/[eventId]/upload/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/firebase";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import crypto from "crypto";

// ฟังก์ชันช่วยลบไฟล์ออกจาก Firebase Storage
async function deleteFromFirebase(fileUrl: string | null) {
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
    console.warn("Firebase file delete warning:", err);
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const stackedPhotos = await prisma.photo.findMany({
      where: { eventId, approvalStatus: "APPROVED", isPublished: false },
      orderBy: { createdAt: "desc" },
    });

    const pendingApprovalPhotos = await prisma.photo.findMany({
      where: { eventId, approvalStatus: "PENDING_ADMIN" },
      include: {
        uploadedBy: {
          select: { id: true, name: true, email: true, studentId: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ stackedPhotos, pendingApprovalPhotos });
  } catch (error) {
    console.error("GET Upload Queue Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลคิวรูปภาพได้" },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, adminId: true },
    });

    if (!event) {
      return NextResponse.json({ error: "ไม่พบกิจกรรมนี้" }, { status: 404 });
    }

    const isAdmin =
      (session.user.role || "").toLowerCase() === "admin" ||
      event.adminId === userId;

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "ไม่พบไฟล์รูปภาพ" }, { status: 400 });
    }

    // 1. [PERFORMANCE TEST] จับเวลาการอ่านไฟล์เป็น Buffer และคำนวณ SHA-256 ทันที
    const startHashTime = performance.now();

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const sha256Hash = crypto.createHash("sha256").update(buffer).digest("hex");

    const endHashTime = performance.now();
    console.log(
      `[Testing] SHA-256 Check Time for ${file.name}: ${(endHashTime - startHashTime).toFixed(2)} ms`,
    );

    // 2. ตรวจสอบในฐานข้อมูลว่ากิจกรรมนี้มีรูปที่มีค่า SHA-256 เดียวกันเป๊ะอยู่แล้วหรือไม่
    const existingDuplicate = await prisma.photo.findFirst({
      where: { eventId, fileHash: sha256Hash },
      select: { id: true },
    });

    // 3. หากพบว่าเป็นไฟล์ซ้ำ 100% ให้บล็อกและตัดจบตั้งแต่ต้นทางทันที
    if (existingDuplicate) {
      return NextResponse.json({
        success: true,
        skippedDuplicate: true,
        message: "ข้ามไฟล์รูปภาพที่ซ้ำกับในระบบ",
      });
    }

    // 4. ถ้าไม่ซ้ำ จึงทำการอัปโหลดขึ้น Firebase Storage
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `events/${eventId}/raw_${Date.now()}_${crypto.randomBytes(3).toString("hex")}_${safeName}`;
    const storageRef = ref(storage, storagePath);

    await uploadBytes(storageRef, buffer, { contentType: file.type });
    const downloadUrl = await getDownloadURL(storageRef);

    // 5. บันทึกข้อมูลลงฐานข้อมูล
    const newPhoto = await prisma.photo.create({
      data: {
        eventId,
        uploadedById: userId,
        url: downloadUrl,
        fileHash: sha256Hash,
        isDuplicate: false,
        approvalStatus: isAdmin ? "APPROVED" : "PENDING_ADMIN",
        isPublished: false,
        status: isAdmin ? "PROCESSING" : "PENDING",
      },
    });

    if (isAdmin) {
      const origin = new URL(request.url).origin;
      fetch("http://127.0.0.1:8000/process-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photo_id: newPhoto.id,
          image_url: newPhoto.url,
          webhook_url: `${origin}/api/webhooks/process-result`,
        }),
      }).catch((e) => console.error("Trigger FastAPI Error:", e));
    }

    return NextResponse.json({
      success: true,
      skippedDuplicate: false,
      photo: newPhoto,
    });
  } catch (error) {
    console.error("Upload Photo POST Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action, photoId } = body;
    const origin = new URL(request.url).origin;

    if (action === "PUBLISH_STACK") {
      await prisma.photo.updateMany({
        where: { eventId, approvalStatus: "APPROVED", isPublished: false },
        data: { isPublished: true },
      });
      return NextResponse.json({ success: true });
    }

    if (action === "APPROVE_PHOTO") {
      const photo = await prisma.photo.findUnique({ where: { id: photoId } });
      if (!photo)
        return NextResponse.json({ error: "ไม่พบรูปภาพนี้" }, { status: 404 });

      const updated = await prisma.photo.update({
        where: { id: photo.id },
        data: { approvalStatus: "APPROVED", status: "PROCESSING" },
      });

      fetch("http://127.0.0.1:8000/process-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photo_id: updated.id,
          image_url: updated.url,
          webhook_url: `${origin}/api/webhooks/process-result`,
        }),
      }).catch((e) => console.error("Trigger FastAPI Error:", e));

      return NextResponse.json({ success: true });
    }

    if (action === "REJECT_PHOTO") {
      const photo = await prisma.photo.findUnique({ where: { id: photoId } });
      if (photo) {
        await deleteFromFirebase(photo.url);
        await deleteFromFirebase(photo.blurredUrl);
        await prisma.photo.delete({ where: { id: photoId } });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("PUT Upload Action Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดำเนินการได้" },
      { status: 500 },
    );
  }
}