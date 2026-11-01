import os
import cv2
import numpy as np
from fastapi import FastAPI, UploadFile, File, Response, HTTPException, BackgroundTasks
from pydantic import BaseModel
import base64
import urllib.request
import requests
from typing import List
from insightface.app import FaceAnalysis

# ==========================================
# [ส่วนที่เพิ่มใหม่] 0. ตั้งค่า Firebase Admin SDK
# ==========================================
import firebase_admin
from firebase_admin import credentials, storage

# อ่านมาสเตอร์คีย์จากไฟล์ที่ดาวน์โหลดมา
cred = credentials.Certificate("serviceAccountKey.json")
firebase_admin.initialize_app(cred, {
    'storageBucket': 'eventpass-storage-c8e6d.firebasestorage.app'
})

app = FastAPI()

# โหลดโมเดล (ใช้ ctx_id=-1 สำหรับรันด้วย CPU)
face_app = FaceAnalysis(name="buffalo_l")
face_app.prepare(ctx_id=-1, det_size=(640, 640))

# ==========================================
# 1. โครงสร้างข้อมูล (Pydantic Models)
# ==========================================
class ImagesPayload(BaseModel):
    images: dict

class CropRequest(BaseModel):
    image_url: str
    bboxX: float
    bboxY: float
    bboxWidth: float
    bboxHeight: float

class ProcessPayload(BaseModel):
    photo_id: str
    image_url: str
    webhook_url: str

# ==========================================
# 2. API สำหรับ User ลงทะเบียนใบหน้า (สกัด 5 มุม)
# ==========================================
@app.post("/extract-vectors")
async def extract_vector(payload: ImagesPayload):
    vectors_dict = {}
    
    for angle, base64_img in payload.images.items():
        encoded_data = base64_img.split(',')[1]
        nparr = np.frombuffer(base64.b64decode(encoded_data), np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        faces = face_app.get(img)
        if len(faces) > 0:
            vectors_dict[angle] = faces[0].embedding.tolist()
            
    if not vectors_dict:
         return {"error": "ไม่พบใบหน้าในรูปภาพ"}

    return {"vectors": vectors_dict}

# ==========================================
# 3. API สำหรับตัดใบหน้าเฉพาะส่วน (โชว์ให้ Admin ยืนยัน)
# ==========================================
@app.post("/api/crop-face")
async def crop_face(request: CropRequest):
    try:
        req = urllib.request.urlopen(request.image_url)
        arr = np.asarray(bytearray(req.read()), dtype=np.uint8)
        img = cv2.imdecode(arr, -1)

        if img is None:
            raise HTTPException(status_code=400, detail="ไม่สามารถอ่านรูปภาพได้")

        start_x = int(request.bboxX)
        start_y = int(request.bboxY)
        end_x = int(request.bboxX + request.bboxWidth)
        end_y = int(request.bboxY + request.bboxHeight)

        cropped_face = img[start_y:end_y, start_x:end_x]
        _, encoded_img = cv2.imencode('.jpg', cropped_face)
        return Response(content=encoded_img.tobytes(), media_type="image/jpeg")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==========================================
# 4. [แก้ไข] Background Worker สกัดหน้า, สร้างรูปเบลอ และอัปโหลด
# ==========================================
def extract_and_notify(photo_id: str, image_url: str, webhook_url: str):
    print(f"เริ่มงานพื้นหลังสำหรับรูป: {photo_id}")
    try:
        # 1. โหลดรูปต้นฉบับ
        req = urllib.request.urlopen(image_url)
        arr = np.asarray(bytearray(req.read()), dtype=np.uint8)
        img = cv2.imdecode(arr, -1)
        
        # 2. ค้นหาใบหน้าและเตรียมเบลอ
        faces = face_app.get(img)
        faces_data = []
        blurred_img = cv2.GaussianBlur(img, (99, 99), 30)
        mask = np.zeros(img.shape[:2], dtype=np.uint8)
        
        for face in faces:
            # เก็บข้อมูลลง Database
            box = face.bbox.astype(int)
            faces_data.append({
                "bboxX": float(max(0, box[0])),
                "bboxY": float(max(0, box[1])),
                "bboxWidth": float(box[2] - box[0]),
                "bboxHeight": float(box[3] - box[1]),
                "embedding": face.embedding.tolist() 
            })
            
            x1, y1, x2, y2 = box[0], box[1], box[2], box[3]
            center_x = (x1 + x2) // 2
            center_y = (y1 + y2) // 2
            axis_x = (x2 - x1) // 2
            axis_y = (y2 - y1) // 2
            cv2.ellipse(mask, (center_x, center_y), (axis_x, axis_y), 0, 0, 360, 255, -1)
            
        # 3. สร้างรูปเบลอสมบูรณ์ (ถ้ามีคนในรูป)
        blurred_url = None
        if len(faces) > 0:
            print(f"🌫️ พบใบหน้า {len(faces)} คน, กำลังเบลอและอัปโหลดขึ้น Firebase...")
            mask = cv2.GaussianBlur(mask, (51, 51), 0)
            mask_normalized = mask.astype(float) / 255.0
            mask_normalized = np.dstack([mask_normalized] * 3) 

            img_float = img.astype(float)
            blurred_float = blurred_img.astype(float)
            result_float = (blurred_float * mask_normalized) + (img_float * (1.0 - mask_normalized))
            result_img = result_float.astype(np.uint8)

            # แปลงรูปที่เบลอแล้วให้เป็น bytes
            _, encoded_blurred = cv2.imencode('.jpg', result_img)
            blurred_bytes = encoded_blurred.tobytes()
            
            # อัปโหลดรูปที่เบลอแล้วขึ้น Firebase
            bucket = storage.bucket()
            blob_path = f"blurred_events/photo_{photo_id}.jpg"
            blob = bucket.blob(blob_path)
            blob.upload_from_string(blurred_bytes, content_type='image/jpeg')
            
            # ดึงลิงก์สาธารณะ
            blob.make_public()
            blurred_url = blob.public_url

        # 4. ส่งผลลัพธ์กลับไปที่ Next.js Webhook
        print(f"📤 กำลังส่งข้อมูลกลับ Next.js: {webhook_url}")
        payload = {
            "photo_id": photo_id,
            "status": "COMPLETED",
            "blurred_url": blurred_url, # ส่งลิงก์รูปเบลอกลับไปด้วย
            "faces": faces_data
        }
        requests.post(webhook_url, json=payload)
        print(f" เสร็จสมบูรณ์")
        
    except Exception as e:
        print(f" Error in Background Task for {photo_id}: {e}")

@app.post("/process-image")
async def process_image(payload: ProcessPayload, bg_tasks: BackgroundTasks):
    bg_tasks.add_task(
        extract_and_notify, 
        payload.photo_id, 
        payload.image_url, 
        payload.webhook_url
    )
    return {"message": "Job accepted, processing in background", "photo_id": payload.photo_id}