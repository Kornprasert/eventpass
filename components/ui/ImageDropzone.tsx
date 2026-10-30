"use client";

import { useState, useRef } from "react";

interface ImageDropzoneProps {
  multiple?: boolean;
  onFilesSelected: (files: File[]) => void;
  title?: string;
  description?: string;
}

export function ImageDropzone({ 
  multiple = true, 
  onFilesSelected, 
  title = "ลากไฟล์รูปภาพมาวางที่นี่",
  description = "รองรับ .jpg, .png, .jpeg"
}: ImageDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith("image/"));
      onFilesSelected(multiple ? droppedFiles : [droppedFiles[0]]);
    }
  };

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      onFilesSelected(multiple ? selectedFiles : [selectedFiles[0]]);
    }
  };

  return (
    <div 
      className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer ${
        isDragging ? "border-blue-500 bg-blue-50" : "border-gray-300 bg-gray-50 hover:bg-gray-100"
      }`}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <p className="text-gray-600 mb-2 font-semibold">{title}</p>
      <p className="text-sm text-gray-400">{description}</p>
      <input 
        type="file" 
        multiple={multiple} 
        accept="image/*" 
        className="hidden" 
        ref={fileInputRef} 
        onChange={handleSelect} 
      />
    </div>
  );
}