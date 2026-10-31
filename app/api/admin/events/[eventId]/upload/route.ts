import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

const prisma = new PrismaClient();

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> | { eventId: string } }
) {
  try {
    // 1. ตรวจสอบสิทธิ์ Admin
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "ไม่มีสิทธิ์เข้าถึง" }, { status: 403 });
    }

    const resolvedParams = await params;
    const eventId = resolvedParams.eventId;
    
    // รับ Array ของ URL รูปภาพจากหน้าเว็บ
    const { photos } = await request.json();

    if (!photos || !Array.isArray(photos) || photos.length === 0) {
      return NextResponse.json({ error: "ไม่พบข้อมูลรูปภาพ" }, { status: 400 });
    }

    // 2. ตรวจสอบว่ามีกิจกรรมนี้อยู่จริงหรือไม่
    const eventExists = await prisma.event.findUnique({ where: { id: eventId } });
    if (!eventExists) {
      return NextResponse.json({ error: "ไม่พบกิจกรรมนี้ในระบบ" }, { status: 404 });
    }

    // 3. บันทึกรูปภาพทั้งหมดลง Database (ตั้งค่า isPublished = true ทันที)
    const photoRecords = photos.map((url: string) => ({
      eventId: eventId,
      url: url,
      // thumbnailUrl: url, // ถ้ามีระบบย่อรูป สามารถใส่เพิ่มตรงนี้ได้
      isPublished: true, 
    }));

    await prisma.photo.createMany({
      data: photoRecords,
    });

    return NextResponse.json({ 
      success: true, 
      message: `อัปโหลดและเผยแพร่รูปภาพจำนวน ${photos.length} รูป สำเร็จแล้ว` 
    });

  } catch (error) {
    console.error("Upload Photos Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์เกิดข้อผิดพลาดในการบันทึกรูปภาพ" }, { status: 500 });
  }
}