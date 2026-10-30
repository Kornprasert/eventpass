from fastapi import FastAPI, UploadFile, File, Response, HTTPException, BackgroundTasks
from pydantic import BaseModel
import numpy as np
import cv2
from typing import List
from insightface.app import FaceAnalysis
import base64
import urllib.request
import requests # เพิ่มสำหรับยิง Webhook กลับไปหา Next.js

app = FastAPI()

# โหลดโมเดล (ใช้ ctx_id=-1 สำหรับรันด้วย CPU บน Mac M4)
face_app = FaceAnalysis(name="buffalo_l")
face_app.prepare(ctx_id=-1, det_size=(640, 640))

# ==========================================
# 1. โครงสร้างข้อมูล (Pydantic Models)
# ==========================================
class RequestData(BaseModel):
    image_base64: str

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

# ฟังก์ชันช่วย: แปลง Base64 เป็นรูปภาพ
def process_base64_image(base64_string: str):
    if "," in base64_string:
        base64_string = base64_string.split(",")[1]
    img_bytes = base64.b64decode(base64_string)
    img_array = np.frombuffer(img_bytes, dtype=np.uint8)
    image = cv2.imdecode(img_array, cv2.IMREAD_COLOR)
    return image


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
        
        # ✅ แก้ไขจาก model.get(img) เป็น face_app.get(img)
        faces = face_app.get(img)
        if len(faces) > 0:
            vectors_dict[angle] = faces[0].embedding.tolist()
            
    if not vectors_dict:
         return {"error": "ไม่พบใบหน้าในรูปภาพ"}

    return {"vectors": vectors_dict}


# ==========================================
# 3. API สำหรับเบลอรูปภาพ (ดาวน์โหลดอย่างปลอดภัย)
# ==========================================
@app.post("/detect-and-blur")
async def detect_and_blur(file: UploadFile = File(...)):
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8) 
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    faces = face_app.get(img)
    
    if len(faces) == 0:
        _, encoded_img = cv2.imencode('.jpg', img)
        return Response(content=encoded_img.tobytes(), media_type="image/jpeg")

    blurred_img = cv2.GaussianBlur(img, (99, 99), 30)
    mask = np.zeros(img.shape[:2], dtype=np.uint8)

    for face in faces:
        box = face.bbox.astype(int)
        x1, y1, x2, y2 = box[0], box[1], box[2], box[3]
        
        center_x = (x1 + x2) // 2
        center_y = (y1 + y2) // 2
        axis_x = (x2 - x1) // 2
        axis_y = (y2 - y1) // 2
        
        cv2.ellipse(mask, (center_x, center_y), (axis_x, axis_y), 0, 0, 360, 255, -1)

    mask = cv2.GaussianBlur(mask, (51, 51), 0)
    mask_normalized = mask.astype(float) / 255.0
    mask_normalized = np.dstack([mask_normalized] * 3) 

    img_float = img.astype(float)
    blurred_float = blurred_img.astype(float)
    result_float = (blurred_float * mask_normalized) + (img_float * (1.0 - mask_normalized))
    result_img = result_float.astype(np.uint8)

    _, encoded_img = cv2.imencode('.jpg', result_img)
    return Response(content=encoded_img.tobytes(), media_type="image/jpeg")


# ==========================================
# 4. API สำหรับตัดใบหน้าเฉพาะส่วน (โชว์ให้ Admin ยืนยัน)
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
        # ✅ เติมโค้ดส่วนที่ขาดหายไปให้สมบูรณ์
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# 5. [เพิ่มใหม่] Background Worker รับรูปจาก Admin ไปประมวลผล
# ==========================================
def extract_and_notify(photo_id: str, image_url: str, webhook_url: str):
    """ฟังก์ชันนี้ทำงานอยู่เบื้องหลัง ไม่ล็อกการทำงานของ API หลัก"""
    try:
        req = urllib.request.urlopen(image_url)
        arr = np.asarray(bytearray(req.read()), dtype=np.uint8)
        img = cv2.imdecode(arr, -1)
        
        faces = face_app.get(img)
        faces_data = []
        
        for face in faces:
            box = face.bbox.astype(int)
            faces_data.append({
                "bboxX": float(max(0, box[0])),
                "bboxY": float(max(0, box[1])),
                "bboxWidth": float(box[2] - box[0]),
                "bboxHeight": float(box[3] - box[1]),
                "embedding": face.embedding.tolist() # แปลงเป็น List เพื่อส่งผ่าน JSON
            })
            
        # ส่งผลลัพธ์กลับไปที่ Next.js Webhook
        payload = {
            "photo_id": photo_id,
            "status": "COMPLETED",
            "faces": faces_data
        }
        requests.post(webhook_url, json=payload)
        
    except Exception as e:
        print(f"Error in Background Task for {photo_id}: {e}")

@app.post("/process-image")
async def process_image(payload: ProcessPayload, bg_tasks: BackgroundTasks):
    """API รับคำสั่งและโยนงานไปให้ Background Worker"""
    bg_tasks.add_task(
        extract_and_notify, 
        payload.photo_id, 
        payload.image_url, 
        payload.webhook_url
    )
    # ตอบกลับทันทีเพื่อให้ฝั่ง Next.js ไปทำงานต่อได้เลย ไม่ต้องรอ AI
    return {"message": "Job accepted, processing in background", "photo_id": payload.photo_id}