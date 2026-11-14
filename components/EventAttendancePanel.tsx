// ไฟล์: components/EventAttendancePanel.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import {
  UserCheck,
  UserX,
  UserPlus,
  MapPin,
  Layers,
  Loader2,
  ClipboardCheck,
  X,
} from "lucide-react";

export default function EventAttendancePanel({ eventId }: { eventId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeGroup, setActiveGroup] = useState<1 | 2 | 3>(1);

  const fetchAttendance = useCallback(() => {
    setLoading(true);
    fetch(`/api/admin/events/${eventId}/attendance`, { cache: "no-store" })
      .then((res) => res.json())
      .then((resData) => setData(resData))
      .catch((err) => console.error("Fetch attendance error:", err))
      .finally(() => setLoading(false));
  }, [eventId]);

  useEffect(() => {
    if (isOpen) {
      fetchAttendance();
    }
  }, [isOpen, fetchAttendance]);

  useEffect(() => {
    window.addEventListener("attendance-updated", fetchAttendance);
    return () =>
      window.removeEventListener("attendance-updated", fetchAttendance);
  }, [fetchAttendance]);

  return (
    <>
      {/* ปุ่มกดเปิด Popup ตรวจสอบการเข้าร่วมกิจกรรม */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold rounded-xl shadow-xs transition cursor-pointer"
      >
        <ClipboardCheck className="w-4 h-4" />
        <span>ตรวจสอบการเข้าร่วม</span>
      </button>

      {/* หน้าต่าง Popup (Modal) แสดงข้อมูลการเข้าร่วม 3 กลุ่ม */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden"
          >
            {/* ส่วนหัวของ Popup */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-teal-100 text-teal-700 rounded-xl">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-gray-900">
                    ระบบตรวจสอบการเข้าร่วมกิจกรรม (Face Attendance & Locations)
                  </h3>
                  <p className="text-xs text-gray-500">
                    เปรียบเทียบรายชื่อผู้มีสิทธิ์เข้าร่วม (EventMember)
                    กับพิกัดใบหน้าที่ AI ตรวจพบในรูปภาพ
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-xl transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* เนื้อหาภายใน Popup */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {loading || !data ? (
                <div className="py-16 flex flex-col items-center justify-center text-gray-500 gap-2">
                  <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
                  <p className="text-sm font-medium">
                    กำลังวิเคราะห์รายชื่อและตำแหน่งใบหน้า (Label & Locations)...
                  </p>
                </div>
              ) : data.error ? (
                <div className="py-12 text-center text-red-500 font-semibold">
                  {data.error}
                </div>
              ) : (
                <>
                  {/* ปุ่มสลับดูทั้ง 3 สถานะ */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveGroup(1)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                        activeGroup === 1
                          ? "bg-green-50 border-green-500 ring-2 ring-green-200"
                          : "bg-white border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-green-700 uppercase">
                          1. มีรายชื่อ และ มาเข้าร่วม
                        </span>
                        <UserCheck className="w-5 h-5 text-green-600" />
                      </div>
                      <p className="text-2xl font-extrabold text-gray-900 mt-2">
                        {data.summary.registeredAttendedCount} คน
                      </p>
                      <p className="text-[11px] text-gray-500 mt-1">
                        มีชื่อในทะเบียน และ AI ตรวจพบใบหน้าในงาน
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveGroup(2)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                        activeGroup === 2
                          ? "bg-red-50 border-red-500 ring-2 ring-red-200"
                          : "bg-white border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-red-700 uppercase">
                          2. มีรายชื่อ แต่ ไม่มาเข้าร่วม
                        </span>
                        <UserX className="w-5 h-5 text-red-600" />
                      </div>
                      <p className="text-2xl font-extrabold text-gray-900 mt-2">
                        {data.summary.registeredAbsentCount} คน
                      </p>
                      <p className="text-[11px] text-gray-500 mt-1">
                        มีชื่อในทะเบียน แต่ไม่ปรากฏใบหน้าในรูปใดเลย
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveGroup(3)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                        activeGroup === 3
                          ? "bg-amber-50 border-amber-500 ring-2 ring-amber-200"
                          : "bg-white border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-700 uppercase">
                          3. ไม่มีรายชื่อ แต่ มาเข้าร่วม
                        </span>
                        <UserPlus className="w-5 h-5 text-amber-600" />
                      </div>
                      <p className="text-2xl font-extrabold text-gray-900 mt-2">
                        {data.summary.unregisteredKnownUserCount} คน{" "}
                        <span className="text-sm font-medium text-gray-500">
                          (+ คนนอก {data.summary.unknownFaceLocationsCount} จุด)
                        </span>
                      </p>
                      <p className="text-[11px] text-gray-500 mt-1">
                        ไม่มีชื่อในทะเบียนงานนี้ แต่ตรวจพบใบหน้าในภาพ
                      </p>
                    </button>
                  </div>

                  {/* ตารางแสดงรายละเอียดตามกลุ่มที่เลือก */}
                  <div className="border border-gray-200 rounded-xl overflow-hidden">
                    {activeGroup === 1 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-50 border-b text-gray-600 text-xs uppercase">
                            <tr>
                              <th className="p-3.5">
                                Label (ชื่อ - รหัสประจำตัว)
                              </th>
                              <th className="p-3.5">อีเมล</th>
                              <th className="p-3.5 text-center">
                                จำนวน Location ที่พบ (จุด)
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {data.group1_RegisteredAttended.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={3}
                                  className="p-8 text-center text-gray-400"
                                >
                                  ยังไม่มีผู้มีรายชื่อที่ถูกตรวจพบใบหน้าในกิจกรรมนี้
                                </td>
                              </tr>
                            ) : (
                              data.group1_RegisteredAttended.map(
                                (item: any) => (
                                  <tr
                                    key={item.labelId}
                                    className="hover:bg-gray-50"
                                  >
                                    <td className="p-3.5 font-bold text-gray-900">
                                      {item.name}{" "}
                                      <span className="text-xs font-normal text-gray-500">
                                        ({item.studentId || "-"})
                                      </span>
                                    </td>
                                    <td className="p-3.5 text-gray-600">
                                      {item.email}
                                    </td>
                                    <td className="p-3.5 text-center">
                                      <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold">
                                        <MapPin className="w-3.5 h-3.5" /> พบ{" "}
                                        {item.locationCount} Locations
                                      </span>
                                    </td>
                                  </tr>
                                ),
                              )
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {activeGroup === 2 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-50 border-b text-gray-600 text-xs uppercase">
                            <tr>
                              <th className="p-3.5">ชื่อ - รหัสประจำตัว</th>
                              <th className="p-3.5">อีเมล</th>
                              <th className="p-3.5 text-center">
                                สถานะข้อมูลใบหน้า
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {data.group2_RegisteredAbsent.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={3}
                                  className="p-8 text-center text-gray-400"
                                >
                                  ผู้มีรายชื่อทุกคนเข้าร่วมกิจกรรมครบทั้งหมดแล้ว
                                </td>
                              </tr>
                            ) : (
                              data.group2_RegisteredAbsent.map((item: any) => (
                                <tr
                                  key={item.labelId}
                                  className="hover:bg-gray-50"
                                >
                                  <td className="p-3.5 font-bold text-gray-900">
                                    {item.name}{" "}
                                    <span className="text-xs font-normal text-gray-500">
                                      ({item.studentId || "-"})
                                    </span>
                                  </td>
                                  <td className="p-3.5 text-gray-600">
                                    {item.email}
                                  </td>
                                  <td className="p-3.5 text-center">
                                    {item.hasScannedFace ? (
                                      <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-full text-xs font-bold">
                                        ไม่พบใบหน้าในงาน (0 Location)
                                      </span>
                                    ) : (
                                      <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full text-xs font-semibold">
                                        ยังไม่เคยสแกนใบหน้าเข้าระบบ
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {activeGroup === 3 && (
                      <div className="p-4 space-y-4">
                        <div>
                          <h4 className="text-xs font-bold uppercase text-amber-700 mb-2">
                            3.1 มีบัญชีในระบบ แต่ไม่มีชื่อในทะเบียนงานนี้
                            (Walk-in Members)
                          </h4>
                          {data.group3_UnregisteredAttended.length === 0 ? (
                            <p className="text-xs text-gray-400">
                              ไม่พบสมาชิกนอกรายชื่อ
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {data.group3_UnregisteredAttended.map(
                                (item: any) => (
                                  <div
                                    key={item.labelId}
                                    className="flex items-center justify-between p-3 bg-amber-50/60 border border-amber-200 rounded-xl text-sm"
                                  >
                                    <div>
                                      <span className="font-bold text-gray-900">
                                        {item.name}
                                      </span>{" "}
                                      <span className="text-xs text-gray-500">
                                        ({item.email})
                                      </span>
                                    </div>
                                    <span className="bg-amber-200 text-amber-900 px-2.5 py-0.5 rounded-full text-xs font-bold">
                                      พบ {item.locationCount} Locations
                                    </span>
                                  </div>
                                ),
                              )}
                            </div>
                          )}
                        </div>

                        <div className="border-t pt-3">
                          <h4 className="text-xs font-bold uppercase text-gray-700 mb-1">
                            3.2 บุคคลภายนอกที่ไม่มีข้อมูลในระบบ (Label: Unknown)
                          </h4>
                          <p className="text-xs text-gray-600">
                            ตรวจพบใบหน้าบุคคลที่ไม่ตรงกับฐานข้อมูลทั้งหมด{" "}
                            <strong>
                              {data.summary.unknownFaceLocationsCount} Locations
                            </strong>{" "}
                            (ระบบทำการเบลอใบหน้าให้อัตโนมัติตามหลัก PDPA)
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}