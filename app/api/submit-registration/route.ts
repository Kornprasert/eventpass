import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

// 1. นำเข้า Prisma และ Adapter
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

// 2. ตั้งค่า Connection Pool และ Adapter ให้ Prisma
// (ต้องตรวจสอบให้แน่ใจว่าไฟล์ .env มี DATABASE_URL ตั้งค่าไว้แล้ว)
const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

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
        INSERT INTO "UserFaceEmbedding" ("id", "userId", "angle", "vector")
        VALUES (gen_random_uuid()::text, ${userId}, ${angle}, ${vectorString}::vector)
      `;
    }

    // 6. เปลี่ยนสถานะผู้ใช้ว่าลงทะเบียนหน้าเรียบร้อยแล้ว พร้อมแนบรูปให้แอดมิน
    await prisma.user.update({
      where: { id: userId },
      data: {
        approvalStatus: "PENDING",
        temporaryFaceImage: images.straight, // ต้องใช้ชื่อนี้ให้ตรงกับ Schema
      },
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