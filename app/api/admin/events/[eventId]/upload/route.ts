import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { createHash } from "crypto";

export const dynamic = "force-dynamic";

// 1. ดึงข้อมูลรูปใน Stack, แจ้งเตือนรูปซ้ำของ Admin และรายชื่อสมาชิกที่ Import แล้ว
export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { eventId } = await params;

    const [stackedPhotos, adminNotifications, members] = await Promise.all([
      prisma.photo.findMany({
        where: { eventId, isPublished: false },
        orderBy: { createdAt: "desc" },
        include: {
          uploadedBy: {
            select: { name: true, email: true, role: true },
          },
        },
      }),
      prisma.notification.findMany({
        where: {
          eventId,
          type: "DUPLICATE_PHOTO",
          isRead: false,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.eventMember.findMany({
        where: { eventId },
        include: {
          user: {
            select: { id: true, name: true, email: true, studentId: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({
      stackedPhotos,
      adminNotifications,
      members,
    });
  } catch (error) {
    console.error("GET Admin Stack Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}

// 2. อัปโหลดรูปเข้า Stack (ใช้ได้ทั้ง User และ Admin) พร้อมเช็ครูปซ้ำและแจ้งเตือน Admin
export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
    }

    const { eventId } = await params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      return NextResponse.json({ error: "ไม่พบกิจกรรม" }, { status: 404 });
    }

    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "ไม่พบไฟล์รูปภาพ" }, { status: 400 });
    }

    let duplicateCount = 0;

    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // คำนวณ SHA-256 Hash จากเนื้อไฟล์ภาพเพื่อเช็ครูปซ้ำ
      const fileHash = createHash("sha256").update(buffer).digest("hex");

      const existingPhoto = await prisma.photo.findFirst({
        where: { eventId, fileHash },
      });

      const isDuplicate = Boolean(existingPhoto);
      if (isDuplicate) duplicateCount++;

      // ส่งไปประมวลผลเบลอหน้าและสกัดใบหน้าที่ FastAPI ของคุณ
      const aiForm = new FormData();
      aiForm.append("file", new Blob([buffer]), file.name);
      aiForm.append("eventId", eventId);

      let originalUrl = "";
      let blurredUrl = "";
      let detectedFaces: any[] = [];

      try {
        const aiRes = await fetch("http://127.0.0.1:8000/process-photo", {
          method: "POST",
          body: aiForm,
        });
        if (aiRes.ok) {
          const aiData = await aiRes.json();
          originalUrl = aiData.url || aiData.originalUrl || "";
          blurredUrl = aiData.blurredUrl || originalUrl;
          detectedFaces = aiData.faces || aiData.detectedFaces || [];
        }
      } catch (err) {
        console.error("FastAPI Process Error:", err);
      }

      // ถ้า FastAPI ยังไม่ได้คืน URL ให้เก็บเป็น Base64 สำรองไว้ก่อนเพื่อไม่ให้รูปหาย
      if (!originalUrl) {
        originalUrl = `data:${file.type || "image/jpeg"};base64,${buffer.toString("base64")}`;
        blurredUrl = originalUrl;
      }

      // บันทึกรูปเข้า Stack (isPublished: false)
      const createdPhoto = await prisma.photo.create({
        data: {
          eventId,
          uploadedById: session.user.id,
          url: originalUrl,
          blurredUrl,
          fileHash,
          isDuplicate,
          duplicateOfId: existingPhoto ? existingPhoto.id : null,
          isPublished: false,
          status: "COMPLETED",
          faces: {
            create: detectedFaces.map((f: any) => ({
              matchedUserId: f.matchedUserId || f.userId || null,
              bboxX: f.bboxX ?? f.boxX ?? 0,
              bboxY: f.bboxY ?? f.boxY ?? 0,
              bboxWidth: f.bboxWidth ?? f.boxWidth ?? 0,
              bboxHeight: f.bboxHeight ?? f.boxHeight ?? 0,
              isUnlocked: false,
              matchStatus: f.matchedUserId ? "PENDING_USER" : "UNMATCHED",
            })),
          },
        },
      });

      // หากเป็นรูปซ้ำ ให้สร้าง Notification แจ้งเตือนไปหา Admin ของกิจกรรมนี้ทันที
      if (isDuplicate) {
        await prisma.notification.create({
          data: {
            userId: event.adminId,
            eventId,
            photoId: createdPhoto.id,
            type: "DUPLICATE_PHOTO",
            message: `ตรวจพบรูปภาพซ้ำในงาน "${event.name}" (อัปโหลดโดย ${session.user.name}) กดเพื่อตรวจสอบและลบออก`,
            linkUrl: `/dashboard/admin/events/${eventId}/upload`,
          },
        });
      }
    }

    return NextResponse.json({ success: true, duplicateCount });
  } catch (error) {
    console.error("POST Upload Stack Error:", error);
    return NextResponse.json({ error: "อัปโหลดล้มเหลว" }, { status: 500 });
  }
}

// 3. จัดการการ Import สมาชิก และการกดปล่อย Publish ทั้ง Stack
// ... (ส่วนหัวและฟังก์ชัน GET, POST เหมือนเดิม) ...

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { eventId } = await params;
    const body = await request.json();

    // 1. นำเข้าสมาชิก (รองรับทั้งการพิมพ์ตรงๆ และข้อมูลที่แปลงจาก Excel)
    if (body.action === "IMPORT_MEMBERS") {
      const identifiers: string[] = body.identifiers || [];
      if (identifiers.length === 0) {
        return NextResponse.json(
          { error: "กรุณาระบุรายชื่อสมาชิก" },
          { status: 400 },
        );
      }

      // ค้นหาผู้ใช้จากอีเมลหรือรหัสนิสิต (รองรับเผื่อ Excel มีช่องว่างหรือพิมพ์ตัวเล็กใหญ่)
      const matchedUsers = await prisma.user.findMany({
        where: {
          OR: [
            { email: { in: identifiers.map((id) => id.trim().toLowerCase()) } },
            { studentId: { in: identifiers.map((id) => id.trim()) } },
          ],
        },
        select: { id: true },
      });

      if (matchedUsers.length === 0) {
        return NextResponse.json(
          { error: "ไม่พบบัญชีผู้ใช้ที่ตรงกับข้อมูลที่ระบุ" },
          { status: 404 },
        );
      }

      await prisma.eventMember.createMany({
        data: matchedUsers.map((u) => ({
          eventId,
          userId: u.id,
        })),
        skipDuplicates: true,
      });

      return NextResponse.json({
        success: true,
        importedCount: matchedUsers.length,
      });
    }

    // ... (ส่วนของ PUBLISH_STACK และฟังก์ชัน DELETE เหมือนเดิม) ...

    // กรณีที่ 2: Admin กด Publish รูปทั้งหมดใน Stack (ที่ไม่ใช่รูปซ้ำ)
    if (body.action === "PUBLISH_STACK") {
      // ดึงรายชื่อสมาชิกที่ถูก Import เข้ามาในแกลเลอรีนี้แล้ว
      const importedMembers = await prisma.eventMember.findMany({
        where: { eventId },
        select: { userId: true },
      });
      const importedUserIds = new Set(importedMembers.map((m) => m.userId));

      // ดึงรูปใน Stack ที่ไม่ใช่รูปซ้ำ
      const photosToPublish = await prisma.photo.findMany({
        where: { eventId, isPublished: false, isDuplicate: false },
        include: { faces: true, event: true },
      });

      if (photosToPublish.length === 0) {
        return NextResponse.json(
          { error: "ไม่มีรูปภาพที่พร้อม Publish ใน Stack" },
          { status: 400 },
        );
      }

      // อัปเดตเป็น isPublished: true รวดเดียว
      await prisma.photo.updateMany({
        where: { id: { in: photosToPublish.map((p) => p.id) } },
        data: { isPublished: true },
      });

      // สร้างแจ้งเตือนไปยังสมาชิกที่ถูก Import และมีใบหน้าอยู่ในรูปที่เพิ่ง Publish
      const notificationsData: {
        userId: string;
        eventId: string;
        photoId: string;
        type: string;
        message: string;
        linkUrl: string;
      }[] = [];

      for (const photo of photosToPublish) {
        for (const face of photo.faces) {
          if (face.matchedUserId && importedUserIds.has(face.matchedUserId)) {
            notificationsData.push({
              userId: face.matchedUserId,
              eventId,
              photoId: photo.id,
              type: "FACE_MATCH",
              message: `พบใบหน้าของคุณในแกลเลอรีงาน "${photo.event.name}" คลิกเพื่อไปที่รูปและปลดเบลอใบหน้าของคุณ`,
              linkUrl: `/events/${eventId}?photoId=${photo.id}`,
            });
          }
        }
      }

      if (notificationsData.length > 0) {
        await prisma.notification.createMany({
          data: notificationsData,
        });
      }

      return NextResponse.json({
        success: true,
        publishedCount: photosToPublish.length,
        notifiedCount: notificationsData.length,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("PUT Admin Stack Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}

// 4. ลบรูปซ้ำออกจากระบบพร้อมเคลียร์แจ้งเตือนของ Admin
export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { photoId, notificationId } = await request.json();

    if (notificationId) {
      await prisma.notification.deleteMany({ where: { id: notificationId } });
    }

    await prisma.photo.delete({ where: { id: photoId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE Duplicate Photo Error:", error);
    return NextResponse.json({ error: "ลบรูปภาพไม่สำเร็จ" }, { status: 500 });
  }
}