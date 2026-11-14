import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { photo_id, status, blurred_url, faces } = body;

    // 1. ดึงข้อมูลรูปภาพเพื่อเอา eventId ไปใช้ผูกกับการสร้าง Notification
    const photo = await prisma.photo.findUnique({
      where: { id: photo_id },
      select: { eventId: true },
    });

    if (!photo) {
      return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    }

    // 2. อัปเดตสถานะรูปภาพ และบันทึก URL ของรูปเบลอลงไป
    await prisma.photo.update({
      where: { id: photo_id },
      data: {
        status: status, // อัปเดตเป็น COMPLETED
        blurredUrl: blurred_url,
      },
    });

    // 3. บันทึกข้อมูลใบหน้าที่ AI สกัดมาได้ และทำการเทียบคู่ (Face Matching) ทันที
    if (faces && faces.length > 0) {
      for (const face of faces) {
        // 3.1 สร้างกล่องใบหน้าลงตาราง DetectedFace
        const newFace = await prisma.detectedFace.create({
          data: {
            photoId: photo_id,
            bboxX: face.bboxX,
            bboxY: face.bboxY,
            bboxWidth: face.bboxWidth,
            bboxHeight: face.bboxHeight,
            matchStatus: "UNMATCHED", // ค่าเริ่มต้นจาก Enum MatchStatus
          },
        });

        // 3.2 บันทึก Vector ลงฐานข้อมูล pgvector ในคอลัมน์ embedding
        const embeddingString = `[${face.embedding.join(",")}]`;
        await prisma.$executeRaw`
          UPDATE "DetectedFace" 
          SET embedding = ${embeddingString}::vector 
          WHERE id = ${newFace.id}
        `;

        // ==========================================
        // 4. ทำการจับคู่ Vector กับตาราง "UserFaceEmbedding"
        // ==========================================
        const THRESHOLD = 0.45; // ปรับค่าความแม่นยำได้ตามต้องการ (ค่าน้อย = ยิ่งเหมือน)

        // ใช้คำสั่ง SQL ค้นหาคนที่หน้าเหมือนที่สุด 1 คนแรก
        const matchedUsers: any[] = await prisma.$queryRaw`
          SELECT "userId", (vector <=> ${embeddingString}::vector) as distance
          FROM "UserFaceEmbedding"
          WHERE (vector <=> ${embeddingString}::vector) < ${THRESHOLD}
          ORDER BY distance ASC
          LIMIT 1
        `;

        // 5. ถ้าเจอใบหน้าที่ตรงกัน (คล้ายกันมากพอ)
        if (matchedUsers.length > 0) {
          const matchedUserId = matchedUsers[0].userId;

          // 5.1 อัปเดตสถานะใบหน้านี้ว่า รอ User มายืนยัน
          await prisma.detectedFace.update({
            where: { id: newFace.id },
            data: {
              matchedUserId: matchedUserId,
              matchStatus: "PENDING_USER", // ใช้สถานะตรงตาม Schema ของคุณ
            },
          });

          // 5.2 สร้างการแจ้งเตือน (Notification) ไปหา User คนนั้น
          await prisma.notification.create({
            data: {
              userId: matchedUserId,
              eventId: photo.eventId,
              photoId: photo_id,
              linkUrl: `/events/${photo.eventId}?photoId=${photo_id}`,
              message:
                "ระบบพบใบหน้าของคุณในรูปภาพใหม่ กดยืนยันเพื่อปลดล็อครูปภาพ",
              isRead: false,
            },
          });
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Webhook Error:", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}