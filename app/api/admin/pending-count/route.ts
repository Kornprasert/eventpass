import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET() {
  try {
    // 1. เช็คสิทธิ์ว่าเป็น Admin หรือไม่
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ count: 0 }); // ถ้าไม่ใช่แอดมินไม่ต้องโชว์ตัวเลข
    }

    // 2. นับจำนวนผู้ใช้ที่รอการอนุมัติ
    const count = await prisma.user.count({
      where: { approvalStatus: "PENDING" },
    });``

    return NextResponse.json({ count });
  } catch (error) {
    return NextResponse.json({ count: 0 });
  }
}