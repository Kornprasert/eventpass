import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { photo_id, status, blurred_url, faces } = body;

    // 1. อัปเดตสถานะรูปภาพ และบันทึก URL ของรูปลงไป
    await prisma.photo.update({
      where: { id: photo_id },
      data: {
        status: status,
        blurredUrl: blurred_url,
      },
    });

    // 2. บันทึกข้อมูลใบหน้าที่ AI สกัดมาได้
    if (faces && faces.length > 0) {
      for (const face of faces) {
        // สร้างข้อมูลพิกัดใบหน้าก่อน
        const newFace = await prisma.detectedFace.create({
          data: {
            photoId: photo_id,
            bboxX: face.bboxX,
            bboxY: face.bboxY,
            bboxWidth: face.bboxWidth,
            bboxHeight: face.bboxHeight,
            matchStatus: "UNMATCHED", 
          }
        });

        // ใช้คำสั่ง SQL (Raw Query) บันทึก Vector ลงฐานข้อมูล pgvector
        const embeddingString = `[${face.embedding.join(",")}]`;
        await prisma.$executeRaw`
          UPDATE "DetectedFace" 
          SET embedding = ${embeddingString}::vector 
          WHERE id = ${newFace.id}
        `;
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Webhook Error:", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}