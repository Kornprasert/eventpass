import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { headers } from "next/headers";

export async function DELETE(request: Request) {
    // ดึงheader จากคำขอ เพื่อเอาcookieไปเช็คbetter auth
    const session = await auth.api.getSession({
        //แกะ headere ส่งให้better auth ตรวจสอบ
        headers: await headers(),
    });
    //ไว้ดักคนที่ไม่ได้loginเข้ามา ไม่มีสิทธิ์ลบข้อมูล
    if (!session) {
        return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
    }
    //ดึงuser role
    const userRole = session.user.role;
    //ถ้าไม่ใช้ADMIN แสดง403 เข้าถึงแล้วแต่ไม่มีสิทธิ์ลบข้อมูล
    if (userRole !== "ADMIN") {
        return NextResponse.json(
            { error: "คุณไม่มีสิทธิ์ลบข้อมูลนี้" },
            { status: 403 }
        );
    }
    //ถ้าเป็นADMIN ผ่านทุกข้อแล้ว ลบข้อมูลได้
    return NextResponse.json({ success: true, message: "ยืนยันสิทธิ์ Admin เรียบร้อย" });
}
 