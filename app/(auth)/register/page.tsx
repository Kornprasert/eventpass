"use client";

import { useState } from "react";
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
import { authClient } from "@/lib/authClient";

export default function RegisterPage() {
  // 1. สร้าง State สำหรับเก็บค่าที่ผู้ใช้พิมพ์
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    console.log("กำลังส่งข้อมูล:", { name, email, password });

    const { data, error } = await authClient.signUp.email({
      email: email,
      password: password,
      name: name,
    });

    if (error) {
      alert("เกิดข้อผิดพลาด: " + error.message);
    } else {
      alert("สมัครสมาชิกสำเร็จ!");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">
            สร้างบัญชี EventPass
          </CardTitle>
          <CardDescription>
            สมัครสมาชิกเพื่อเริ่มจัดการงานอีเวนต์และระบบเบลอหน้า AI
          </CardDescription>
        </CardHeader>

        <CardContent>
          {/* 4. เอา <form> มาครอบและใส่ onSubmit */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">ชื่อ-นามสกุล</Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">อีเมล</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">รหัสผ่าน</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {/* ปุ่มที่อยู่ใน form จะทำหน้าที่ Submit ให้อัตโนมัติเมื่อถูกกด */}
            <Button type="submit" className="w-full">
              สมัครสมาชิก
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex justify-center mt-4">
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
