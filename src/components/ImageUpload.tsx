import React, { useState, useRef } from "react";
import { Upload, X, Loader } from "lucide-react";
import { uploadImage, deleteImage } from "../lib/storage";

interface ImageUploadProps {
  currentUrl: string;
  entity: string;
  id: string;
  label: string;
  onUrlChange: (url: string) => void;
}

function extractStoragePath(url: string): string | null {
  if (!url) return null;
  const match = url.match(/\/storage\/v1\/object\/public\/images\/(.+)/);
  return match ? match[1] : null;
}

function addCacheBuster(url: string): string {
  if (!url) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}_cb=${Date.now()}`;
}

export default function ImageUpload({ currentUrl, entity, id, label, onUrlChange }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadImage(file, entity, id);
      if (url) onUrlChange(url);
    } catch (err) {
      console.error("Upload failed:", err);
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleDelete = async () => {
    try {
      const path = extractStoragePath(currentUrl);
      if (path) await deleteImage(path);
    } catch (err) {
      console.error("Storage delete failed:", err);
    }
    onUrlChange("");
  };

  return (
    <div className="flex items-start gap-4">
      {currentUrl && (
        <div className="relative w-16 h-16 shrink-0 rounded-lg overflow-hidden border border-white/10 bg-black/40">
          <img src={addCacheBuster(currentUrl)} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }} />
          <button
            type="button"
            onClick={handleDelete}
            className="absolute top-0.5 right-0.5 w-4 h-4 bg-black/70 rounded-full flex items-center justify-center cursor-pointer hover:bg-f1 transition-colors"
          >
            <X className="w-3 h-3 text-white" />
          </button>
        </div>
      )}

      <div className="flex-1 min-w-0">
        <span className="text-gray-400 block mb-1 font-mono uppercase tracking-widest text-[10px]">{label}</span>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
            id={`upload-${entity}-${id}`}
          />
          <label
            htmlFor={`upload-${entity}-${id}`}
            className="flex items-center gap-2 bg-black/40 border border-white/10 text-white rounded-lg px-4 py-2.5 text-xs font-mono cursor-pointer hover:border-f1/50 transition-colors whitespace-nowrap"
          >
            {uploading ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {uploading ? "Uploading..." : "Upload"}
          </label>
          <input
            type="text"
            value={currentUrl}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="Or paste image URL..."
            className="flex-1 min-w-0 bg-black/40 border border-white/10 text-white rounded-lg px-3 py-2.5 font-mono text-xs focus:outline-none focus:border-f1/50"
          />
        </div>
      </div>
    </div>
  );
}
