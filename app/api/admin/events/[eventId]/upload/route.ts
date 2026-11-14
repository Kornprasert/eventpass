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

// ฟังก์ชันคำนวณ Hamming Distance ระหว่าง Perceptual Hash 2 ค่า (Hex 16 หลัก = 64 bits)
function getHammingDistance(hash1: string, hash2: string): number {
  if (!hash1 || !hash2 || hash1.length !== 16 || hash2.length !== 16) {
    return 999;
  }
  try {
    let xor = BigInt("0x" + hash1) ^ BigInt("0x" + hash2);
    let distance = 0;
    while (xor > 0n) {
      distance += Number(xor & 1n);
      xor >>= 1n;
    }
    return distance;
  } catch {
    return 999;
  }
}

// ฟังก์ชันช่วยลบไฟล์ออกจาก Firebase Storage
async function deleteFromFirebase(fileUrl: string | null) {
  if (!fileUrl) return;
  try {
    // กรณีเป็น URL มาตรฐานของ Firebase Client SDK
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

// GET: ดึงข้อมูลรูปใน Stack, รออนุมัติจาก User, และรูปที่ตรวจพบว่าซ้ำ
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

    // 1. รูปในคิวรอ Publish (อนุมัติแล้ว, ไม่ใช่รูปซ้ำที่รอตรวจ, และยังไม่ Publish)
    const stackedPhotos = await prisma.photo.findMany({
      where: {
        eventId,
        approvalStatus: "APPROVED",
        isDuplicate: false,
        isPublished: false,
      },
      orderBy: { createdAt: "desc" },
    });

    // 2. รูปที่ User อัปโหลดเข้ามาและรอ Admin กดยินยอม (เฉพาะรูปที่ไม่ซ้ำ)
    const pendingApprovalPhotos = await prisma.photo.findMany({
      where: {
        eventId,
        approvalStatus: "PENDING_ADMIN",
        isDuplicate: false,
      },
      include: {
        uploadedBy: {
          select: { id: true, name: true, email: true, studentId: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // 3. รูปที่ตรวจพบว่าซ้ำ (isDuplicate = true) พร้อมดึงรูปต้นฉบับมาเทียบคู่กัน
    const rawDuplicates = await prisma.photo.findMany({
      where: {
        eventId,
        isDuplicate: true,
      },
      include: {
        uploadedBy: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const originalIds = rawDuplicates
      .map((p) => p.duplicateOfId)
      .filter((id): id is string => Boolean(id));

    const originalPhotos = await prisma.photo.findMany({
      where: { id: { in: originalIds } },
      select: { id: true, url: true, createdAt: true },
    });

    const originalMap = new Map(originalPhotos.map((p) => [p.id, p]));

    const duplicatePhotos = rawDuplicates.map((dup) => ({
      ...dup,
      originalPhoto: dup.duplicateOfId
        ? originalMap.get(dup.duplicateOfId) || null
        : null,
    }));

    return NextResponse.json({
      stackedPhotos,
      pendingApprovalPhotos,
      duplicatePhotos,
    });
  } catch (error) {
    console.error("GET Upload Queue Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลคิวรูปภาพได้" },
      { status: 500 },
    );
  }
}

// POST: รับไฟล์อัปโหลดจากทั้ง User และ Admin + เช็กรูปซ้ำทันทีด้วย Perceptual Hash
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

    // 1. อัปโหลดไฟล์รูปต้นฉบับขึ้น Firebase Storage
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `events/${eventId}/raw_${Date.now()}_${crypto
      .randomBytes(3)
      .toString("hex")}_${safeName}`;
    const storageRef = ref(storage, storagePath);

    await uploadBytes(storageRef, buffer, { contentType: file.type });
    const downloadUrl = await getDownloadURL(storageRef);

    // 2. ส่ง URL ให้ FastAPI คำนวณค่า Perceptual Hash (dHash 16-hex) ทันที
    let phash: string | null = null;
    try {
      const hashRes = await fetch("http://127.0.0.1:8000/compute-phash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: downloadUrl }),
      });
      if (hashRes.ok) {
        const hashData = await hashRes.json();
        phash = hashData.phash || null;
      }
    } catch (err) {
      console.error("FastAPI compute-phash error:", err);
    }

    // 3. ตรวจสอบรูปซ้ำกับรูปที่มีอยู่แล้วในกิจกรรมนี้ (Hamming Distance <= 10 ถือว่าภาพซ้ำ)
    let isDuplicate = false;
    let duplicateOfId: string | null = null;

    if (phash) {
      const existingPhotos = await prisma.photo.findMany({
        where: { eventId, fileHash: { not: null } },
        select: { id: true, fileHash: true },
      });

      for (const existing of existingPhotos) {
        if (existing.fileHash) {
          const dist = getHammingDistance(phash, existing.fileHash);
          if (dist <= 10) {
            isDuplicate = true;
            duplicateOfId = existing.id;
            break;
          }
        }
      }
    }

    // 4. กำหนดสถานะเริ่มต้น:
    // - ถ้าเป็นรูปซ้ำ: ตั้งเป็น PENDING_ADMIN และ isDuplicate = true เพื่อให้ไปอยู่ในปุ่ม "เจอภาพซ้ำ" รอ Admin ตัดสินใจ
    // - ถ้าไม่ซ้ำ และ User อัปโหลด: ตั้งเป็น PENDING_ADMIN รอ Admin กดยินยอมในปุ่ม "รูปภาพที่ต้องอนุมัติ"
    // - ถ้าไม่ซ้ำ และ Admin อัปโหลดเอง: อนุมัติทันที (APPROVED) และส่งเข้า AI เบลอหน้าเลย
    const shouldAutoProcessAI = isAdmin && !isDuplicate;

    const newPhoto = await prisma.photo.create({
      data: {
        eventId,
        uploadedById: userId,
        url: downloadUrl,
        fileHash: phash,
        isDuplicate,
        duplicateOfId,
        approvalStatus: shouldAutoProcessAI ? "APPROVED" : "PENDING_ADMIN",
        isPublished: false,
        status: shouldAutoProcessAI ? "PROCESSING" : "PENDING",
      },
    });

    // 5. ถ้ารูปไม่ซ้ำและ Admin เป็นคนอัปโหลดเอง ให้ส่งเข้า FastAPI สกัดเวกเตอร์และเบลอหน้าทันที
    if (shouldAutoProcessAI) {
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
      photo: newPhoto,
      isDuplicate,
    });
  } catch (error) {
    console.error("Upload Photo POST Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ" },
      { status: 500 },
    );
  }
}

// PUT: จัดการคำสั่งของ Admin (กดยินยอมรูป User, กดนำรูปซ้ำไปเบลอ, กดปฏิเสธลบทิ้ง, หรือกด Publish Stack)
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

    // กรณีที่ 1: Admin กดปล่อยรูปทั้งหมดใน Stack สู่แกลเลอรีสาธารณะ
    if (action === "PUBLISH_STACK") {
      await prisma.photo.updateMany({
        where: {
          eventId,
          approvalStatus: "APPROVED",
          isDuplicate: false,
          isPublished: false,
        },
        data: { isPublished: true },
      });
      return NextResponse.json({ success: true });
    }

    // กรณีที่ 2: Admin กด "ยินยอม" รูปที่ User อัปโหลด หรือ กด "นำไปเบลอ" จากหน้ารูปซ้ำ
    if (action === "APPROVE_PHOTO" || action === "PROCESS_DUPLICATE_ANYWAY") {
      const photo = await prisma.photo.findUnique({ where: { id: photoId } });
      if (!photo) {
        return NextResponse.json({ error: "ไม่พบรูปภาพนี้" }, { status: 404 });
      }

      // ถ้าเป็นการกดยินยอมจากหน้ารออนุมัติ เช็กอีกรอบเผื่อมีรูปในระบบที่เพิ่งถูกอัปโหลดมาซ้ำ
      if (action === "APPROVE_PHOTO" && photo.fileHash) {
        const otherPhotos = await prisma.photo.findMany({
          where: {
            eventId,
            id: { not: photo.id },
            fileHash: { not: null },
          },
          select: { id: true, fileHash: true },
        });

        for (const other of otherPhotos) {
          if (
            other.fileHash &&
            getHammingDistance(photo.fileHash, other.fileHash) <= 10
          ) {
            await prisma.photo.update({
              where: { id: photo.id },
              data: { isDuplicate: true, duplicateOfId: other.id },
            });
            return NextResponse.json({
              success: false,
              movedToDuplicates: true,
              message:
                "ตรวจพบว่ารูปนี้ซ้ำกับรูปที่มีอยู่ในงาน ระบบได้ย้ายไปที่แท็บ 'เจอภาพซ้ำ' เพื่อให้คุณตรวจสอบแล้ว",
            });
          }
        }
      }

      // อัปเดตสถานะเป็น APPROVED (เอาธงรูปซ้ำออกถ้าแอดมินยืนยันให้นำไปเบลอ) และเปลี่ยนเป็น PROCESSING
      const updated = await prisma.photo.update({
        where: { id: photo.id },
        data: {
          approvalStatus: "APPROVED",
          isDuplicate: false,
          duplicateOfId: null,
          status: "PROCESSING",
        },
      });

      // สั่ง FastAPI สกัดเวกเตอร์ใบหน้า + เบลอหน้า แล้วนำมาพักไว้ใน Stack รอ Publish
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

    // กรณีที่ 3: Admin กด "ปฏิเสธ" รูปของ User -> ลบทิ้งทันทีทั้งใน Firebase และ Database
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

// DELETE: ลบรูปซ้ำออกจากระบบทันที (ทั้งไฟล์ใน Firebase และข้อมูลใน Database)
export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { photoId } = await request.json();
    if (!photoId) {
      return NextResponse.json({ error: "Missing photoId" }, { status: 400 });
    }

    const photo = await prisma.photo.findUnique({ where: { id: photoId } });
    if (photo) {
      await deleteFromFirebase(photo.url);
      await deleteFromFirebase(photo.blurredUrl);
      await prisma.photo.delete({ where: { id: photoId } });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE Photo Error:", error);
    return NextResponse.json({ error: "ลบรูปภาพไม่สำเร็จ" }, { status: 500 });
  }
}
