import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  //หยินคุกกี้จากคนที่กำลังเข้าพยายาามเข้าเว็บ
  const cookie = request.headers.get("cookie") || "";
  //ส่งคุกกี้ไปถถามวbetter-auth ว่าคนบัตรผ่านจริงไหมและroleอะไร
  const response = await fetch(`${request.nextUrl.origin}/api/auth/get-session`, {
    headers: { cookie: cookie },
  });

  //แกะข้อมูลที่ได้มา
  const sessionData = await response.json();
  const session = sessionData?.session;
  const user = sessionData?.user;

  //ไม่เจอsession ส่งกลับไปหน้าlogin
  if(!session){
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const role = user?.role;
  const path = request.nextUrl.pathname;

  //ถ้าจะเข้าโซนผู้ดูแลระบบ (/admin) ต้องเป็น ADMIN หรือ CO_ADMIN เท่านั้น
  if (path.startsWith("/admin") && role === "VIEWER") {
    // ถ้าเป็นแค่ VIEWER ให้เตะกลับไปหน้าแรกของ Dashboard
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  //ถ้าจะเข้าโซนตั้งค่าระบบ (/settings) ต้องเป็น ADMIN สูงสุดคนเดียวเท่านั้น
  if (path.startsWith("/settings") && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // ถ้าผ่านกฎทุกข้อมาได้ แปลว่ามีสิทธิ์เข้าถึง ก็เปิดประตูให้ผ่านไปโหลดหน้าเว็บได้
  return NextResponse.next();
}

export const config = {
  // สั่งให้เฝ้าเฉพาะเส้นทางที่ขึ้นต้นด้วย /dashboard, /admin, และ /settings
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/settings/:path*"
  ], 
};