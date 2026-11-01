import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function PATCH(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return NextResponse.json({ error: "ไม่ได้เข้าสู่ระบบ" }, { status: 401 });

    const body = await request.json();
    // เพิ่มบรรทัดนี้ เพื่อให้ระบบปรินต์ข้อความในหน้าจอ Terminal ดำๆ
    console.log(" ข้อมูลที่ได้รับจากหน้าเว็บ:", body); 

    const { name, studentId } = body;

    // บันทึกทั้งชื่อและรหัสนักศึกษาลงฐานข้อมูล
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: { 
        name: name,
        // ดักไว้ว่าถ้าค่าว่าง ให้เซ็ตเป็น null เพื่อป้องกัน Error ของ @unique
        studentId: studentId && studentId.trim() !== "" ? studentId : null 
      }
    });

    // ปรินต์เช็คว่าบันทึกลง Database แล้วได้ค่าอะไรออกมา
    console.log("✅ บันทึกลง Database สำเร็จ รหัสคือ:", updatedUser.studentId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update Profile Error:", error);
    return NextResponse.json({ error: "ไม่สามารถบันทึกข้อมูลได้" }, { status: 500 });
  }
}