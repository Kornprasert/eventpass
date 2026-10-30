import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; 
import { auth } from "@/lib/auth"; 
import { headers } from "next/headers"; 

export async function GET(req: Request) {
  try {
    // 1. ตรวจสอบ Session ด้วยรูปแบบของ Better Auth
    const session = await auth.api.getSession({
      headers: await headers() // ส่ง headers ไปให้อ่านคุกกี้
    }); 
    
    const currentUser = session?.user;

    // ถ้าไม่ได้ล็อกอิน ให้เตะกลับไปพร้อมแจ้ง Error 401
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. ดึงข้อมูลจากฐานข้อมูลด้วย Prisma
    const notifications = await prisma.notification.findMany({
      where: {
        userId: currentUser.id,
        isRead: false 
      },
      include: {
        photo: true, 
        event: true  
      },
      orderBy: { createdAt: 'desc' }
    });

    // 3. ส่งข้อมูลกลับไปให้ฝั่งหน้าเว็บ
    return NextResponse.json(notifications);

  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}