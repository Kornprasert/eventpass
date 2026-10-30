import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { photo_id, status, faces } = data;

    if (status === "COMPLETED") {
      // 1. อัปเดตสถานะรูปภาพเป็น COMPLETED
      await prisma.photo.update({
        where: { id: photo_id },
        data: { status: "COMPLETED" }
      });

      // 2. บันทึกข้อมูลใบหน้าที่ AI สกัดมาได้
      if (faces && faces.length > 0) {
        for (const face of faces) {
          // เนื่องจาก pgvector ต้องใช้ Raw SQL ในการ Insert ข้อมูล Array ตรงๆ
          const vectorString = `[${face.embedding.join(",")}]`;
          
          await prisma.$executeRaw`
            INSERT INTO "DetectedFace" (
              "id", "photoId", "bboxX", "bboxY", "bboxWidth", "bboxHeight", "embedding", "matchStatus", "createdAt"
            ) VALUES (
              gen_random_uuid()::text, 
              ${photo_id}, 
              ${face.bboxX}, 
              ${face.bboxY}, 
              ${face.bboxWidth}, 
              ${face.bboxHeight}, 
              ${vectorString}::vector,
              'UNMATCHED',
              NOW()
            )
          `;
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Webhook Error:", error);
    return NextResponse.json({ error: "Failed to process webhook" }, { status: 500 });
  }
}