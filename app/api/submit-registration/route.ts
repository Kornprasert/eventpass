import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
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
    const { images } = await request.json();

    if (!images || Object.keys(images).length < 5) {
      return NextResponse.json(
        { error: "กรุณาถ่ายภาพใบหน้าให้ครบทั้ง 5 มุม" },
        { status: 400 },
      );
    }

    const fastApiResponse = await fetch(
      "http://127.0.0.1:8000/extract-vectors",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images }),
      },
    );

    const aiData = await fastApiResponse.json();

    if (!fastApiResponse.ok || aiData.error) {
      return NextResponse.json(
        {
          error:
            aiData.error || "AI ไม่สามารถสกัดใบหน้าได้ กรุณาถ่ายใหม่ให้ชัดเจน",
        },
        { status: 400 },
      );
    }

    const vectors = aiData.vectors;

    await prisma.userFaceEmbedding.deleteMany({
      where: { userId: userId },
    });

    for (const [angle, embedding] of Object.entries(vectors)) {
      const vectorString = `[${(embedding as number[]).join(",")}]`;
      await prisma.$executeRaw`
        INSERT INTO "UserFaceEmbedding" ("id", "userId", "angle", "vector")
        VALUES (gen_random_uuid()::text, ${userId}, ${angle}, ${vectorString}::vector)
      `;
    }

    // [แก้ไขตรงนี้] อัปเดตสถานะผู้ใช้เป็น APPROVED ทันที เพราะผ่านรหัสเชิญมาแล้ว
    await prisma.user.update({
      where: { id: userId },
      data: {
        approvalStatus: "APPROVED",
        onboardingComplete: true,
        temporaryFaceImage: JSON.stringify(images),
      },
    });

    return NextResponse.json({
      success: true,
      message: "บันทึกข้อมูลใบหน้าสำเร็จ บัญชีพร้อมใช้งาน",
    });
  } catch (error) {
    console.error("Submit Registration Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500 },
    );
  }
}
