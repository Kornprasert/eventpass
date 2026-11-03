import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ eventId: string; photoId: string }> }
) {
  try {
    // 1. ตรวจสอบว่าล็อกอินอยู่หรือไม่
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // 2. รับค่า ID และข้อมูลที่ต้องการเปลี่ยน
    const { photoId } = await params;
    const body = await request.json();
    const { isPublished } = body;

    // 3. อัปเดตสถานะในฐานข้อมูล
    const updatedPhoto = await prisma.photo.update({
      where: { id: photoId },
      data: { isPublished: isPublished },
    });

    return NextResponse.json({ success: true, photo: updatedPhoto });
  } catch (error) {
    console.error("Update photo error:", error);
    return NextResponse.json({ error: "Failed to update photo" }, { status: 500 });
  }
}
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ eventId: string; photoId: string }> }
) {
  try {
    // 1. ตรวจสอบสิทธิ์การล็อกอิน
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { photoId } = await params;

    // 2. สั่งลบข้อมูลรูปภาพออกจากฐานข้อมูล
    await prisma.photo.delete({
      where: { id: photoId },
    });

    // หมายเหตุ: โค้ดนี้เป็นการลบแค่ข้อมูลในตาราง Database 
    // หากต้องการประหยัดพื้นที่คลาวด์ คุณอาจต้องเขียนคำสั่งลบไฟล์จริงออกจาก Firebase Storage เพิ่มเติมที่จุดนี้ในอนาคต

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete photo error:", error);
    return NextResponse.json({ error: "Failed to delete photo" }, { status: 500 });
  }
}