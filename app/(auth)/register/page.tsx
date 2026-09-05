import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">สร้างบัญชี EventPass</CardTitle>
          <CardDescription>
            สมัครสมาชิกเพื่อเริ่มจัดการงานอีเวนต์และระบบเบลอหน้า AI
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">ชื่อ-นามสกุล</Label>
            <Input id="name" type="text" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">อีเมล</Label>
            <Input id="email" type="email" placeholder="name@example.com" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">รหัสผ่าน</Label>
            <Input id="password" type="password" />
          </div>
          <Button className="w-full">สมัครสมาชิก</Button>
        </CardContent>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-gray-600">
            มีบัญชีอยู่แล้วใช่ไหม?{" "}
            <Link href="/login" className="text-blue-600 hover:underline">
              เข้าสู่ระบบที่นี่
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}