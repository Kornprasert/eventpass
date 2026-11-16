// ไฟล์: app/api/events/[eventId]/search/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

// ค่า Threshold (0.00 = เหมือนเป๊ะ, 0.48 = ค่ามาตรฐานสำหรับ InsightFace 512 มิติ)
const MATCH_THRESHOLD = 0.48;
// ค่าความต่างขั้นต่ำกรณีทวงคืนใบหน้าจากคนที่หน้าคล้าย (Best-Match Override)
const OVERRIDE_MARGIN = 0.03;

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

    // 2. ค้นหาด้วย Candidate Pruning + Best-Match Override:
    // - ดึงใบหน้าที่เป็นของเราอยู่แล้ว
    // - หรือใบหน้าที่ยังว่างอยู่ (matchedUserId IS NULL)
    // - หรือใบหน้าที่คนอื่นจับคู่ไว้ แต่เวกเตอร์ของเรามีระยะห่างน้อยกว่า (ตรงกว่า) คนเดิมอย่างชัดเจน!
    const matchedRows: Array<{
      faceId: string;
      photoId: string;
      matchedUserId: string | null;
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
        df."matchedUserId",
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
      GROUP BY df.id, p.id
      HAVING 
        df."matchedUserId" = ${userId}
        OR (
          df."matchedUserId" IS NULL 
          AND MIN(df.embedding <=> ufe.vector) < ${MATCH_THRESHOLD}
        )
        OR (
          df."matchedUserId" IS NOT NULL 
          AND df."matchedUserId" != ${userId}
          AND MIN(df.embedding <=> ufe.vector) < ${MATCH_THRESHOLD}
          AND MIN(df.embedding <=> ufe.vector) + ${OVERRIDE_MARGIN} < COALESCE((
            SELECT MIN(df.embedding <=> other_ufe.vector)
            FROM "UserFaceEmbedding" other_ufe
            WHERE other_ufe."userId" = df."matchedUserId"
          ), 1.0)
        )
      ORDER BY "minDistance" ASC
    `;

    // 3. อัปเดตใบหน้าที่เพิ่งค้นเจอใหม่ หรือใบหน้าที่เจ้าของตัวจริงทวงคืนมาได้ (Override)
    const facesToAssign = matchedRows.filter(
      (item) => item.matchedUserId !== userId,
    );

    if (facesToAssign.length > 0) {
      const faceIdsToAssign = facesToAssign.map((item) => item.faceId);

      // หากเป็นการทวงคืนจากคนอื่นที่เคยกดปลดเบลอไว้ ให้ลบสิทธิ์ UnlockedPhoto ของคนเดิมออกทันที
      for (const item of facesToAssign) {
        if (item.matchedUserId && item.matchedUserId !== userId) {
          await prisma.unlockedPhoto.deleteMany({
            where: {
              userId: item.matchedUserId,
              photoId: item.photoId,
            },
          });
        }
      }

      // โอนสิทธิ์มาให้เจ้าของตัวจริงและตั้งสถานะเป็น PENDING_USER (เบลอไว้ก่อน รอกดยืนยันเอง)
      await prisma.detectedFace.updateMany({
        where: { id: { in: faceIdsToAssign } },
        data: {
          matchedUserId: userId,
          isUnlocked: false,
          matchStatus: "PENDING_USER",
        },
      });
    }

    return NextResponse.json({
      success: true,
      matches: matchedRows.map((row) =>
        row.matchedUserId !== userId
          ? {
              ...row,
              matchedUserId: userId,
              isUnlocked: false,
              matchStatus: "PENDING_USER",
            }
          : row,
      ),
    });
  } catch (error) {
    console.error("Face Search 5-Angles Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการค้นหาใบหน้าด้วย AI" },
      { status: 500 },
    );
  }
}