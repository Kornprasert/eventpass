import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

const prisma = new PrismaClient();

// กำหนดค่าความแม่นยำ (Threshold) ยิ่งน้อยยิ่งต้องเหมือนกันเป๊ะ (0 - 1)
const MATCH_THRESHOLD = 0.55;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> | { eventId: string } },
) {
  try {
    const resolvedParams = await params;
    const eventId = resolvedParams.eventId;

    // 1. ตรวจสอบ Session ผู้ใช้งาน
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json(
        { error: "กรุณาล็อกอินก่อนทำรายการ" },
        { status: 401 },
      );
    }
    const userId = session.user.id;

    // 2. ดึง Vector 5 มุมของผู้ใช้จาก Database
    const userFaces = await prisma.userFaceEmbedding.findMany({
      where: { userId: userId },
    });

    if (userFaces.length === 0) {
      return NextResponse.json(
        { error: "คุณยังไม่ได้ลงทะเบียนใบหน้า กรุณาไปที่หน้าโปรไฟล์" },
        { status: 400 },
      );
    }

    let matchCount = 0;

    // 3. ดึงรูปภาพทั้งหมดในกิจกรรมนี้ที่ Published แล้ว
    const eventPhotos = await prisma.photo.findMany({
      where: { eventId: eventId, isPublished: true },
      select: { id: true },
    });

    if (eventPhotos.length === 0) {
      return NextResponse.json(
        { error: "ยังไม่มีรูปภาพในกิจกรรมนี้" },
        { status: 404 },
      );
    }

    const photoIds = eventPhotos.map((p) => p.id);

    // 4. นำ Vector ผู้ใช้ไปเปรียบเทียบกับใบหน้าที่ AI ตัดไว้แล้ว (DetectedFace) ในรูปภาพของงานนี้
    for (const userFace of userFaces) {
      const userVectorStr = `[${(userFace.vector as number[]).join(",")}]`;

      // ค้นหาใบหน้าที่ความเหมือน (Distance) < MATCH_THRESHOLD ด้วย Operator <=> ของ pgvector
      const matches: any[] = await prisma.$queryRaw`
        SELECT id, "photoId" 
        FROM "DetectedFace" 
        WHERE "photoId" = ANY(${photoIds})
          AND "matchStatus" = 'UNMATCHED'
          AND vector <=> ${userVectorStr}::vector < ${MATCH_THRESHOLD}
      `;

      // 5. อัปเดตสถานะใบหน้าที่ตรงกัน ให้ส่งไปรอ Admin ตรวจสอบ (Double Verification - Step 1)
      for (const match of matches) {
        await prisma.detectedFace.update({
          where: { id: match.id },
          data: {
            matchedUserId: userId,
            matchStatus: "PENDING_ADMIN", // ส่งให้แอดมินยืนยันก่อน
          },
        });
        matchCount++;
      }
    }

    if (matchCount > 0) {
      return NextResponse.json({
        success: true,
        message: `ค้นพบใบหน้าที่อาจเป็นคุณ ${matchCount} รายการ ระบบได้ส่งให้ผู้ดูแลระบบยืนยันความถูกต้องแล้ว`,
      });
    } else {
      return NextResponse.json({
        success: true,
        message: "สแกนเสร็จสิ้น แต่ไม่พบรูปภาพของคุณในกิจกรรมนี้เลย",
      });
    }
  } catch (error) {
    console.error("Face Search Error:", error);
    return NextResponse.json(
      { error: "เซิร์ฟเวอร์เกิดข้อผิดพลาดในการประมวลผล AI" },
      { status: 500 },
    );
  }
}