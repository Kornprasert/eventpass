import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/lib/auth"; // เรียกใช้ Better Auth
import { headers } from "next/headers";

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    // 1. ตรวจสอบการล็อกอิน และดึง ID ผู้ใช้จริง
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

    // 2. รับ Base64 ทั้ง 5 รูปจาก React Component
    const { images } = await request.json();

    if (!images || Object.keys(images).length < 5) {
      return NextResponse.json(
        { error: "รูปภาพไม่ครบ 5 มุม" },
        { status: 400 },
      );
    }

    // 3. โยนไปให้ FastAPI ที่คุณเขียนไว้ทำงาน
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

    const vectors = aiData.vectors; // { straight: [...], up: [...], down: [...], ... }

    // 4. ลบข้อมูล Face Vector เดิมออก (เผื่อผู้ใช้ถ่ายรูปใหม่ซ้ำ)
    await prisma.userFaceEmbedding.deleteMany({
      where: { userId: userId },
    });

    // 5. บันทึก Vector ทั้ง 5 มุมลง Database (pgvector) ด้วย Raw SQL
    for (const [angle, embedding] of Object.entries(vectors)) {
      const vectorString = `[${(embedding as number[]).join(",")}]`;
      await prisma.$executeRaw`
        INSERT INTO "UserFaceEmbedding" ("id", "userId", "angle", "vector", "createdAt")
        VALUES (gen_random_uuid()::text, ${userId}, ${angle}, ${vectorString}::vector, NOW())
      `;
    }

    // 6. เปลี่ยนสถานะผู้ใช้ว่าลงทะเบียนหน้าเรียบร้อยแล้ว
    await prisma.user.update({
      where: { id: userId },
      data: { approvalStatus: "APPROVED" }, // ปรับสถานะตาม Schema ของคุณ
    });

    return NextResponse.json({
      success: true,
      message: "ลงทะเบียนใบหน้าสำเร็จ!",
    });
  } catch (error) {
    console.error("Submit Registration Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}