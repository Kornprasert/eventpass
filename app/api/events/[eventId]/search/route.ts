// ไฟล์: app/api/events/[eventId]/search/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

// ค่า Threshold (0.00 = เหมือนเป๊ะ, 0.48 = ค่ามาตรฐานสำหรับ InsightFace 512 มิติ)
const MATCH_THRESHOLD = 0.48;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;

    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json(
        { error: "กรุณาเข้าสู่ระบบก่อนค้นหาใบหน้า" },
        { status: 401 },
      );
    }
    const userId = session.user.id;

    // 1. ตรวจสอบว่าผู้ใช้เคยสแกนใบหน้า 5 มุมไว้หรือยัง
    const countFaces = await prisma.userFaceEmbedding.count({
      where: { userId },
    });

    if (countFaces === 0) {
      return NextResponse.json(
        {
          error:
            "ไม่พบข้อมูลเวกเตอร์ใบหน้าของคุณ กรุณาสแกนใบหน้า 5 มุมที่หน้าโปรไฟล์ก่อนใช้งาน",
        },
        { status: 400 },
      );
    }

    // 2. ค้นหาด้วยเทคนิค Candidate Pruning + Pre-match Lookup:
    // - ตัดใบหน้าที่คนอื่นยืนยันตัวตนไปแล้ว (matchedUserId != userId) ออกจากการคำนวณทั้งหมด
    // - คำนวณเวกเตอร์ 5 มุมเฉพาะใบหน้าที่ยังว่างอยู่ (matchedUserId IS NULL) หรือใบหน้าของเราเอง
    const matchedRows: Array<{
      faceId: string;
      photoId: string;
      bboxX: number;
      bboxY: number;
      bboxWidth: number;
      bboxHeight: number;
      isUnlocked: boolean;
      matchStatus: string;
      url: string;
      blurredUrl: string | null;
      minDistance: number;
    }> = await prisma.$queryRaw`
      SELECT 
        df.id as "faceId",
        df."photoId",
        df."bboxX",
        df."bboxY",
        df."bboxWidth",
        df."bboxHeight",
        df."isUnlocked",
        df."matchStatus"::text as "matchStatus",
        p.url,
        p."blurredUrl",
        MIN(df.embedding <=> ufe.vector) as "minDistance"
      FROM "DetectedFace" df
      INNER JOIN "Photo" p ON df."photoId" = p.id
      CROSS JOIN "UserFaceEmbedding" ufe
      WHERE p."eventId" = ${eventId}
        AND p."isPublished" = true
        AND ufe."userId" = ${userId}
        AND df.embedding IS NOT NULL
        -- [Candidate Pruning] กรองเฉพาะใบหน้าที่เป็นของเราอยู่แล้ว หรือใบหน้าที่ยังไม่มีเจ้าของเท่านั้น
        AND (
          (df."matchedUserId" = ${userId} AND df."matchStatus" != 'REJECTED')
          OR
          (df."matchedUserId" IS NULL AND df."matchStatus" = 'UNMATCHED')
        )
      GROUP BY df.id, p.id
      HAVING 
        df."matchedUserId" = ${userId}
        OR MIN(df.embedding <=> ufe.vector) < ${MATCH_THRESHOLD}
      ORDER BY "minDistance" ASC
    `;

    // 3. บันทึกผลการจับคู่ (Cache matchedUserId) ลงในใบหน้าที่เพิ่งค้นเจอใหม่
    // เพื่อให้การค้นหาครั้งต่อไปดึงจาก Index ได้ทันทีโดยไม่ต้องคำนวณเวกเตอร์ซ้ำ
    const newlyMatchedFaceIds = matchedRows
      .filter((item) => !item.isUnlocked && item.matchStatus === "UNMATCHED")
      .map((item) => item.faceId);

    if (newlyMatchedFaceIds.length > 0) {
      await prisma.detectedFace.updateMany({
        where: { id: { in: newlyMatchedFaceIds } },
        data: {
          matchedUserId: userId,
          matchStatus: "PENDING_USER",
        },
      });
    }

    return NextResponse.json({
      success: true,
      matches: matchedRows,
    });
  } catch (error) {
    console.error("Face Search 5-Angles Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการค้นหาใบหน้าด้วย AI" },
      { status: 500 },
    );
  }
}