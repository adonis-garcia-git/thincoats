"use client";

import { useState, useRef, useCallback } from "react";

interface ImageUploadProps {
  onImageSelected: (file: File, previewUrl: string) => void;
  previewUrl?: string | null;
  disabled?: boolean;
}

export default function ImageUpload({
  onImageSelected,
  previewUrl,
  disabled = false,
}: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) return;
      const url = URL.createObjectURL(file);
      onImageSelected(file, url);
    },
    [onImageSelected]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (disabled) return;
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile, disabled]
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (!disabled) setIsDragging(true);
    },
    [disabled]
  );

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => !disabled && fileInputRef.current?.click()}
      className={`relative border-2 border-dashed rounded-xl transition-all cursor-pointer ${
        isDragging
          ? "border-accent bg-accent/10"
          : previewUrl
            ? "border-border"
            : "border-border-light hover:border-accent/50 hover:bg-surface-light"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
        className="hidden"
        disabled={disabled}
      />

      {previewUrl ? (
        <div className="p-4">
          <img
            src={previewUrl}
            alt="Reference image"
            className="w-full max-h-80 object-contain rounded-lg"
            crossOrigin="anonymous"
          />
          <p className="text-center text-sm text-foreground-muted mt-2">
            Click or drag to replace image
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 px-8">
          <div className="w-16 h-16 rounded-full bg-surface-light flex items-center justify-center mb-4">
            <svg
              className="w-8 h-8 text-foreground-muted"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
          <p className="text-foreground font-medium mb-1">
            Drop your reference image here
          </p>
          <p className="text-foreground-muted text-sm">
            or click to browse — photo of a painted mini, box art, concept art
          </p>
          <p className="text-foreground-muted text-xs mt-4">
            JPEG, PNG, WebP up to 10MB
          </p>
        </div>
      )}
    </div>
  );
}
