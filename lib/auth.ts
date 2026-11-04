import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { Resend } from "resend";
import { emailOTP } from "better-auth/plugins";

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const resend = new Resend(process.env.RESEND_API_KEY);
const prisma = new PrismaClient({ adapter });

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "guest",
      },
      studentId: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  plugins: [
    emailOTP({
      async sendVerificationOTP({ email, otp, type }) {
        // 1. [สำหรับ Developer] ปริ้นรหัสลง Terminal เพื่อให้ทดสอบระบบได้โดยไม่ต้องรอดูอีเมลจริง
        console.log(
          `[OTP SYSTEM] ส่งไปที่: ${email} | ประเภท: ${type} | รหัสคือ: ${otp} 🟢`,
        );

        // 2. กำหนดค่าเริ่มต้น
        let subject = "รหัส OTP จาก EventPass";
        let htmlBody = `<p>รหัส OTP ของคุณคือ: <strong>${otp}</strong></p>`;

        // 3. แยกข้อความอีเมลตามประเภท (Type)
        if (type === "email-verification") {
          subject = "รหัสยืนยันสมัครสมาชิก EventPass";
          htmlBody = `
            <h2>ยืนยันอีเมลของคุณ</h2>
            <p>รหัส OTP สำหรับยืนยันการสมัครสมาชิกคือ: <strong style="font-size: 24px;">${otp}</strong></p>
            <p style="color: gray; font-size: 14px;">รหัสนี้มีอายุ 5 นาที</p>
          `;
        } else if (type === "forget-password") {
          subject = "รหัสรีเซ็ตรหัสผ่าน EventPass";
          htmlBody = `
            <h2>รีเซ็ตรหัสผ่าน</h2>
            <p>รหัส OTP สำหรับตั้งรหัสผ่านใหม่คือ: <strong style="font-size: 24px;">${otp}</strong></p>
            <p style="color: red; font-size: 12px;">หากคุณไม่ได้ทำการขอรหัสผ่านใหม่ กรุณาตรวจสอบความปลอดภัยของบัญชี</p>
          `;
        } else if (type === "sign-in") {
          subject = "รหัสยืนยันเข้าสู่ระบบ EventPass";
          htmlBody = `
            <h2>เข้าสู่ระบบ EventPass</h2>
            <p>รหัส OTP ของคุณคือ: <strong style="font-size: 24px;">${otp}</strong></p>
            <p style="color: gray; font-size: 14px;">ห้ามบอกรหัสนี้กับบุคคลอื่น</p>
          `;
        }

        // 4. ส่งอีเมลผ่าน Resend พร้อมครอบ try-catch เพื่อป้องกันเว็บค้างถ้า Resend ล่ม
        try {
          await resend.emails.send({
            from: "onboarding@resend.dev", // ต้องใช้อีเมลนี้ตอนทดสอบ (Sandbox)
            to: email,
            subject: subject,
            html: htmlBody,
          });
        } catch (error) {
          console.error("[OTP Error] ส่งอีเมลผ่าน Resend ไม่สำเร็จ:", error);
        }
      },
    }),
  ],
});
