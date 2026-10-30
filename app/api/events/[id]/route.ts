import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

// ==========================================
// 1. GET: ดึงข้อมูลรายละเอียดของอีเวนต์
// ==========================================
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        admin: { select: { name: true, email: true } },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "ไม่พบงานอีเวนต์นี้" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: event });
  } catch (error: any) {
    return NextResponse.json({ error: "Server Error", details: error.message }, { status: 500 });
  }
}

// ==========================================
// 2. PATCH: แก้ไขข้อมูลอีเวนต์ (ชื่อ, รายละเอียด, วันที่)
// ==========================================
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // 1. ตรวจสอบการล็อกอิน
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // 2. ดึงข้อมูลอีเวนต์และข้อมูลผู้ใช้เพื่อเช็กสิทธิ์
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) return NextResponse.json({ error: "ไม่พบงานอีเวนต์นี้" }, { status: 404 });

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    // 3. ตรวจสอบว่ามีสิทธิ์แก้ไขไหม (ต้องเป็นเจ้าของงาน หรือเป็นแอดมินระบบ)
    if (event.adminId !== session.user.id && dbUser?.role !== "admin") {
      return NextResponse.json({ error: "คุณไม่มีสิทธิ์แก้ไขงานนี้" }, { status: 403 });
    }

    // 4. รับค่าที่ส่งมาอัปเดต
    const body = await req.json();
    const { name, description, date } = body;

    const updatedEvent = await prisma.event.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(date && { date: new Date(date) }),
      },
    });

    return NextResponse.json({ success: true, data: updatedEvent });
  } catch (error: any) {
    return NextResponse.json({ error: "Server Error", details: error.message }, { status: 500 });
  }
}

// ==========================================
// 3. DELETE: ลบงานอีเวนต์
// ==========================================
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) return NextResponse.json({ error: "ไม่พบงานอีเวนต์นี้" }, { status: 404 });

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    // เช็กสิทธิ์เหมือนตอนแก้ไข
    if (event.adminId !== session.user.id && dbUser?.role !== "admin") {
      return NextResponse.json({ error: "คุณไม่มีสิทธิ์ลบงานนี้" }, { status: 403 });
    }

    // ลบอีเวนต์ (เนื่องจากใน Schema เราตั้ง onDelete: Cascade ไว้ที่ Photo และ Consent 
    // ข้อมูลที่เกี่ยวข้องทั้งหมดจะถูกลบไปด้วยอัตโนมัติ)
    await prisma.event.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "ลบงานอีเวนต์สำเร็จ" });
  } catch (error: any) {
    return NextResponse.json({ error: "Server Error", details: error.message }, { status: 500 });
  }
}