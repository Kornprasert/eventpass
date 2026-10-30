import Link from "next/link";
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  Images,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-slate-50 text-slate-900">
      {/* Navigation */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Images size={22} />
            </div>

            <div>
              <p className="text-lg font-bold tracking-tight">EventPass</p>
              <p className="text-xs text-slate-500">Event Photo Gallery</p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              เข้าสู่ระบบ
            </Link>

            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              สมัครสมาชิก
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-32 top-8 h-72 w-72 rounded-full bg-blue-200/45 blur-3xl" />
          <div className="absolute -right-24 top-16 h-80 w-80 rounded-full bg-cyan-200/55 blur-3xl" />
          <div className="absolute bottom-0 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-violet-100/70 blur-3xl" />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 md:py-28 lg:grid-cols-2">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700">
              <Sparkles size={16} />
              จัดเก็บและค้นหารูปภาพกิจกรรมอย่างเป็นส่วนตัว
            </div>

            <h1 className="mt-6 max-w-2xl text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              ทุกความทรงจำในงาน
              <span className="block text-blue-600">ค้นหาได้ในที่เดียว</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              EventPass ช่วยให้คุณดู จัดการ
              และค้นหารูปภาพจากกิจกรรมที่เข้าร่วมได้อย่างสะดวก
              พร้อมการแสดงภาพแบบเบลอและการควบคุมสิทธิ์การเข้าถึงข้อมูลใบหน้า
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                เริ่มใช้งานฟรี
                <span aria-hidden>→</span>
              </Link>

              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                เข้าสู่ระบบ
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-sm text-slate-600">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={17} className="text-emerald-600" />
                ใช้งานง่าย
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={17} className="text-emerald-600" />
                ควบคุมสิทธิ์ได้
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={17} className="text-emerald-600" />
                รองรับรูปภาพกลุ่ม
              </span>
            </div>
          </div>

          {/* Mock gallery preview */}
          <div className="relative mx-auto w-full max-w-xl">
            <div className="rounded-3xl border border-white/70 bg-white/80 p-4 shadow-2xl shadow-slate-300/50 backdrop-blur">
              <div className="flex items-center justify-between border-b border-slate-100 px-2 pb-4">
                <div>
                  <p className="font-bold text-slate-900">กิจกรรมล่าสุด</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    ค้นหารูปภาพของคุณจากกิจกรรม
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                  128 รูปภาพ
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <PhotoCard
                  color="from-blue-500 to-cyan-400"
                  label="กิจกรรม 1"
                />
                <PhotoCard
                  color="from-violet-500 to-fuchsia-400"
                  label="กิจกรรม 2"
                />
                <PhotoCard
                  color="from-amber-400 to-orange-500"
                  label="กิจกรรม 3"
                />
                <PhotoCard
                  color="from-emerald-500 to-teal-400"
                  label="กิจกรรม 4"
                />
                <PhotoCard
                  color="from-pink-500 to-rose-400"
                  label="กิจกรรม 5"
                />
                <div className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs font-semibold text-slate-500">
                  + 123
                  <br />
                  รูปภาพ
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-slate-900 p-4 text-white">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500">
                    <Search size={19} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">ค้นหารูปด้วยใบหน้า</p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      ต้องได้รับความยินยอมก่อนใช้งาน
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-lg sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <ShieldCheck size={21} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    ควบคุมความเป็นส่วนตัว
                  </p>
                  <p className="text-xs text-slate-500">
                    จัดการ Consent ได้ทุกเมื่อ
                  </p>
                </div>
              </div>
            </div>

            <div className="absolute -right-5 -top-5 hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-lg sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <Camera size={21} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Face Search
                  </p>
                  <p className="text-xs text-slate-500">ค้นหารูปอย่างรวดเร็ว</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
              Features
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
              ทุกสิ่งที่ต้องใช้สำหรับรูปภาพกิจกรรม
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              ออกแบบเพื่อช่วยให้ผู้จัดงานและผู้เข้าร่วมเข้าถึงรูปภาพได้สะดวก
              ปลอดภัย และเป็นระเบียบ
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <FeatureCard
              icon={<CalendarDays size={23} />}
              title="จัดการกิจกรรม"
              description="สร้างกิจกรรม เชิญผู้เข้าร่วม และจัดระเบียบรูปภาพแยกตามงานได้อย่างชัดเจน"
              color="bg-blue-100 text-blue-700"
            />
            <FeatureCard
              icon={<Search size={23} />}
              title="ค้นหารูปภาพ"
              description="ค้นหารูปของคุณจากกิจกรรมที่เลือกด้วย Face Profile หลังได้รับความยินยอม"
              color="bg-violet-100 text-violet-700"
            />
            <FeatureCard
              icon={<UsersRound size={23} />}
              title="คุ้มครองความเป็นส่วนตัว"
              description="แสดงภาพใบหน้าแบบเบลอเป็นค่าเริ่มต้น และจัดการสิทธิ์การใช้งานได้"
              color="bg-emerald-100 text-emerald-700"
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© 2026 EventPass. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-blue-600">
              นโยบายความเป็นส่วนตัว
            </Link>
            <Link href="/login" className="hover:text-blue-600">
              เข้าสู่ระบบ
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

function PhotoCard({ color, label }: { color: string; label: string }) {
  return (
    <div
      className={`relative aspect-square overflow-hidden rounded-xl bg-gradient-to-br ${color} p-2`}
    >
      <div className="absolute inset-x-2 top-2 h-1/2 rounded-lg bg-white/25" />
      <div className="absolute bottom-2 left-2 rounded-md bg-black/20 px-1.5 py-1 text-[10px] font-medium text-white">
        {label}
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-1 hover:shadow-lg">
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}
      >
        {icon}
      </div>
      <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </article>
  );
}
