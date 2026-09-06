"use client";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">
            เข้าสู่ระบบ EventPass
          </CardTitle>
          <CardDescription>
            กรอกอีเมลและรหัสผ่านเพื่อจัดการงานอีเวนต์
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">อีเมล</Label>
              <Input id="email" type="email" placeholder="your@email.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">รหัสผ่าน</Label>
              <Input id="password" type="password" placeholder="••••••••" />
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full">เข้าสู่ระบบ</Button>
        </CardFooter>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-gray-600">
            ยังไม่มีบัญชี?{" "}
            <Link href="/register" className="text-blue-600 hover:underline">
              สมัครสมาชิกที่นี่
            </Link>
          </p>
        </CardFooter>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-gray-600">
            ลืมรหัสผ่าน?{" "}
            <Link href="" className="text-blue-600 hover:underline">
              รีเซ็ตรหัสผ่าน
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
