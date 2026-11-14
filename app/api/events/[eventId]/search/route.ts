// ไฟล์: app/api/events/[eventId]/search/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

// ค่า Threshold (0.00 = เหมือนเป๊ะ, แนะนำ 0.48 สำหรับ InsightFace 512 มิติ)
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
            "ไม่พบข้อมูลเวกเตอร์ใบหน้าของคุณ กรุณาสแกนใบหน้า 5 มุมก่อนใช้งาน",
        },
        { status: 400 },
      );
    }

    // 2. ใช้ pgvector ค้นหาใบหน้าในรูปของกิจกรรมนี้ โดยเทียบกับเวกเตอร์ทั้ง 5 มุมของผู้ใช้
    // เลือกค่า Distance ที่น้อยที่สุด (มุมที่คล้ายที่สุดจาก 5 มุม)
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
        AND (df."matchStatus" != 'REJECTED' OR df."matchedUserId" IS DISTINCT FROM ${userId})
      GROUP BY df.id, p.id
      HAVING MIN(df.embedding <=> ufe.vector) < ${MATCH_THRESHOLD}
      ORDER BY "minDistance" ASC
    `;

    // 3. ผูก matchedUserId ให้เป็นของผู้ใช้คนนี้ สำหรับใบหน้าที่ยังไม่ได้ยืนยัน
    for (const item of matchedRows) {
      if (!item.isUnlocked && item.matchStatus !== "CONFIRMED") {
        await prisma.detectedFace.update({
          where: { id: item.faceId },
          data: {
            matchedUserId: userId,
            matchStatus: "PENDING_USER",
          },
        });
      }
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
