import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
// import { uploadImageToFirebase } from "@/lib/firebase"; 

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const eventId = formData.get("eventId") as string;
    const photos = formData.getAll("photos") as File[];

    if (!eventId || photos.length === 0) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const savedPhotos = [];

    // วนลูปอัปโหลดและบันทึกลง Database
    for (const photo of photos) {
      // 1. อัปโหลดไฟล์ขึ้น Storage (เช่น Firebase) เพื่อให้ได้ URL กลับมา
      // const buffer = Buffer.from(await photo.arrayBuffer());
      // const imageUrl = await uploadImageToFirebase(buffer, photo.name);
      
      const mockImageUrl = `https://storage.example.com/${photo.name}`; // บรรทัดจำลองแทน Firebase

      // 2. สร้าง Record ลง Prisma โดยตั้ง Status เป็น PENDING อัตโนมัติ
      const newPhoto = await prisma.photo.create({
        data: {
          eventId: eventId,
          url: mockImageUrl,
          status: "PENDING",
          isPublished: false,
        },
      });
      savedPhotos.push(newPhoto);
    }

    return NextResponse.json({ 
      message: "Uploaded successfully", 
      count: savedPhotos.length 
    });

  } catch (error) {
    console.error("Upload API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
const newPhoto = await prisma.photo.create({
        data: {
          eventId: eventId,
          url: mockImageUrl,
          status: "PENDING",
          isPublished: false,
        },
      });
      savedPhotos.push(newPhoto);

      // [เพิ่มส่วนนี้] ยิงคำสั่งไปกระตุ้น FastAPI ทันทีที่เซฟรูปลง Database เสร็จ
      fetch("http://127.0.0.1:8000/process-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photo_id: newPhoto.id,
          image_url: newPhoto.url, // URL ของรูปที่อัปโหลดขึ้น Firebase ไปแล้ว
          webhook_url: "http://localhost:3000/api/webhooks/ai-result" // URL ให้ FastAPI ส่งผลลัพธ์กลับ
        })
      }).catch(err => console.error("Failed to trigger FastAPI:", err));
