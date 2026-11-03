import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { randomUUID } from "crypto"; // เพิ่มสำหรับสร้าง ID ใหม่ให้ Vector

export async function POST(request: Request) {
  try {
    // 1. ตรวจสอบว่าล็อกอินอยู่หรือไม่
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "ไม่ได้เข้าสู่ระบบ" }, { status: 401 });
    }

    const userId = session.user.id;
    const { faceImage } = await request.json();

    if (!faceImage) {
      return NextResponse.json({ error: "ไม่พบข้อมูลรูปภาพ" }, { status: 400 });
    }

    // 2. ดักลบ Vector เดิมออกก่อนเสมอ (ป้องกันข้อมูลซ้ำซ้อนเวลาผู้ใช้สแกนหน้าใหม่)
    await prisma.$executeRaw`DELETE FROM "UserFaceEmbedding" WHERE "userId" = ${userId}`;

    // 3. อัปเดตข้อมูลผู้ใช้ (เปลี่ยนจาก image เป็น temporaryFaceImage ให้ตรง Schema)
    await prisma.user.update({
      where: { id: userId },
      data: {
        temporaryFaceImage: faceImage,
        approvalStatus: "PENDING",
      },
    });

    // 4. ส่งรูปไปหา FastAPI เพื่อสกัด Vector หน้า และบันทึกลงตารางทันที
    try {
      // ใช้ Endpoint /extract-vectors และส่งข้อมูลเป็น Object "images" ให้ตรงกับ Python
      const aiResponse = await fetch("http://127.0.0.1:8000/extract-vectors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: {
            straight: faceImage, // ระบุมุมหน้าเป็น 'straight'
          },
        }),
      });
      if (aiResponse.ok) {
        const aiData = await aiResponse.json();

        // FastAPI ส่งกลับมาในรูปแบบ { vectors: { straight: [0.12, 0.45, ...] } }
        if (aiData.vectors && aiData.vectors.straight) {
          const embeddingString = `[${aiData.vectors.straight.join(",")}]`;
          const angle = "straight";
          const newId = randomUUID();

          // 5. บันทึก Vector ลงฐานข้อมูล pgvector
          await prisma.$executeRaw`
            INSERT INTO "UserFaceEmbedding" (id, "userId", angle, vector) 
            VALUES (${newId}, ${userId}, ${angle}, ${embeddingString}::vector)
          `;
        } else {
          console.error("สกัดใบหน้าไม่ได้:", aiData.error);
        }
      } else {
        console.error("FastAPI ขัดข้อง, สถานะ:", aiResponse.status);
      }
    } catch (aiError) {
      console.error("ไม่สามารถเชื่อมต่อ FastAPI ได้:", aiError);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Submit Face Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}