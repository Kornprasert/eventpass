"use client";

import {authClient} from "@/lib/authClient";
import {useRouter} from "next/navigation";

export default function LogoutButton(){
    //เครื่องมือเปลี่ยนหน้าเว็บไว้ในตัวแปร router
    const router = useRouter();
    const handleLogout = async () => {
        try {
            await authClient.signOut();
            
            router.push("/login");
     }   catch (error) {
        console.error("ออกจากระบบไม่สำเร็จ:", error);
    }
};

    return(
        <button onClick={handleLogout} className="p-2 bg-red-500 text-white rounded">
            ออกจากระบบ
        </button>
    );
}