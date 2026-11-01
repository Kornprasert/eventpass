import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export async function POST(request: Request) {
  try {
    // 1. ตรวจสอบสิทธิ์
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const eventId = formData.get("eventId") as string;

    if (!file || !eventId) {
      return NextResponse.json({ error: "Missing file or eventId" }, { status: 400 });
    }

    // 2. แปลงไฟล์และตั้งชื่อไฟล์ใหม่เพื่อป้องกันชื่อซ้ำ
    const buffer = await file.arrayBuffer();
    const fileExtension = file.name.split('.').pop();
    const uniqueFileName = `events/${eventId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExtension}`;

    // 3. อัปโหลดขึ้น Firebase Storage
    const storageRef = ref(storage, uniqueFileName);
    await uploadBytes(storageRef, new Uint8Array(buffer), {
      contentType: file.type, // กำหนดประเภทไฟล์ (เช่น image/jpeg)
    });

    // 4. ดึง URL ของรูปภาพที่อัปโหลดเสร็จแล้ว
    const imageUrl = await getDownloadURL(storageRef);

    // 5. บันทึกลง Prisma Database โดยตั้งสถานะเป็น PROCESSING
    const newPhoto = await prisma.photo.create({
      data: {
        eventId: eventId,
        url: imageUrl,
        status: "PROCESSING", 
        isPublished: false,
      },
    });

    // 6. ส่งข้อมูลไปให้ FastAPI (AI) ทำงานเบื้องหลัง
    fetch("http://127.0.0.1:8000/process-image", { // เปลี่ยนชื่อ endpoint ให้ตรงกับ main.py
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        photo_id: newPhoto.id,
        image_url: newPhoto.url,
        webhook_url: "http://localhost:3000/api/webhook/process-result" // ส่ง URL ให้ AI ยิงกลับมา
      }),
    }).catch(err => console.error("FastAPI Request Error:", err));
    
    return NextResponse.json({ success: true, photo: newPhoto });

  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}