import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
// ค่าความแม่นยำ (Threshold) ค่ายิ่งเข้าใกล้ 1 ยิ่งต้องเหมือนมาก (แนะนำ 0.55 - 0.6 สำหรับ InsightFace)
const MATCH_THRESHOLD = 0.55; 

export async function POST(request: Request, { params }: { params: { eventId: string } }) {
  try {
    // สมมติว่าดึง userId จาก Session การล็อกอิน (คุณสามารถใช้ lib/auth.ts ของคุณได้)
    const body = await request.json();
    const userId = body.userId; 

    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // 1. ดึง Face Vectors ทั้ง 5 มุมของผู้ใช้ที่เคยลงทะเบียนไว้
    const userEmbeddings = await prisma.userFaceEmbedding.findMany({
      where: { userId: userId }
    });

    if (userEmbeddings.length === 0) {
      return NextResponse.json({ error: "ไม่พบข้อมูลใบหน้าของคุณในระบบ กรุณาลงทะเบียนใบหน้าก่อน" }, { status: 400 });
    }

    let totalMatched = 0;
    const matchedFaceIds: string[] = [];

    // 2. วนลูปนำ Vector ทั้ง 5 มุมไปค้นหาในฐานข้อมูลด้วย pgvector (<=> คือ Cosine Distance)
    for (const userFace of userEmbeddings) {
      // แปลง Buffer/String จาก DB ให้เป็นฟอร์แมต '[0.1, 0.2, ...]' ของ pgvector
      const vectorString = `[${userFace.vector}]`; 

      // ค้นหาใบหน้าที่อยู่ใน Event นี้, สถานะยังเป็น UNMATCHED และมีความคล้ายมากกว่า Threshold
      const matches: any[] = await prisma.$queryRaw`
        SELECT df.id, (1 - (df.embedding <=> ${vectorString}::vector)) as similarity
        FROM "DetectedFace" df
        JOIN "Photo" p ON df."photoId" = p.id
        WHERE p."eventId" = ${params.eventId}
          AND df."matchStatus" = 'UNMATCHED'
          AND (1 - (df.embedding <=> ${vectorString}::vector)) >= ${MATCH_THRESHOLD}
      `;

      // เก็บ ID ของใบหน้าที่ค้นเจอเพื่อนำไปอัปเดตสถานะ
      for (const match of matches) {
        if (!matchedFaceIds.includes(match.id)) {
          matchedFaceIds.push(match.id);
        }
      }
    }

    // 3. อัปเดตสถานะใบหน้าที่ค้นเจอให้เป็น PENDING_ADMIN เพื่อรอแอดมินตรวจ
    if (matchedFaceIds.length > 0) {
      await prisma.detectedFace.updateMany({
        where: { id: { in: matchedFaceIds } },
        data: { 
          matchedUserId: userId,
          matchStatus: 'PENDING_ADMIN' 
        }
      });
      totalMatched = matchedFaceIds.length;
    }

    return NextResponse.json({ 
      success: true, 
      matchedCount: totalMatched,
      message: `ค้นพบรูปภาพที่อาจเป็นคุณจำนวน ${totalMatched} รูป ระบบได้ส่งให้ผู้ดูแลระบบยืนยันแล้ว`
    });

  } catch (error) {
    console.error("Search Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}