import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (dbUser?.role !== "admin") {
      return NextResponse.json({ error: "ไม่มีสิทธิ์สร้างกิจกรรม" }, { status: 403 });
    }

    const body = await req.json();
    const { name, description, date } = body;

    const newEvent = await prisma.event.create({
      data: {
        name,
        description,
        date: new Date(date),
        adminId: session.user.id, 
      },
    });

    return NextResponse.json({ success: true, data: newEvent });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}