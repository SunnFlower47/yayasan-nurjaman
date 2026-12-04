export type StorageBackendType = "LOCAL" | "S3";
export type MediaVisibilityType = "PUBLIC" | "PRIVATE";

export interface PutObjectOptions {
  key: string;
  buffer: Buffer;
  mimeType: string;
  visibility: MediaVisibilityType;
}

export interface StorageProvider {
  putObject(options: PutObjectOptions): Promise<void>;
  getObject(key: string, visibility: MediaVisibilityType): Promise<Buffer>;
  deleteObject(key: string, visibility: MediaVisibilityType): Promise<void>;
  exists(key: string, visibility: MediaVisibilityType): Promise<boolean>;
  getPublicUrl(key: string): string;
}

export interface ProcessedImage {
  buffer: Buffer;
  mime: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  sha256: string;
}

export interface UploadMediaParams {
  fileBuffer: Buffer;
  originalName: string;
  declaredMime: string;
  visibility: MediaVisibilityType;
  uploadedBy: string;
  altText?: string | null | undefined;
  requestId?: string | undefined;
  ip?: string | undefined;
  userAgent?: string | undefined;
}
