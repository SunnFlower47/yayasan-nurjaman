import fs from "node:fs/promises";
import path from "node:path";
import { validateEnv } from "@/lib/env";
import type { MediaVisibilityType, PutObjectOptions, StorageProvider } from "../types";

export interface LocalStorageOptions {
  publicDir?: string;
  privateDir?: string;
}

function defaultDir(folder: "public" | "private"): string {
  const isDockerProd = process.env.NODE_ENV === "production" && !process.env["CI"];
  if (isDockerProd) {
    return folder === "public" ? "/var/data/uploads_public" : "/var/data/uploads_private";
  }
  return path.join(process.cwd(), "uploads", folder);
}

function resolveUploadDirectories(options?: LocalStorageOptions): {
  publicDir: string;
  privateDir: string;
} {
  if (options && options.publicDir && options.privateDir) {
    return { publicDir: options.publicDir, privateDir: options.privateDir };
  }
  const validatedEnv = validateEnv();
  return {
    publicDir:
      options?.publicDir || validatedEnv.UPLOAD_PUBLIC_DIR || defaultDir("public"),
    privateDir:
      options?.privateDir || validatedEnv.UPLOAD_PRIVATE_DIR || defaultDir("private"),
  };
}

export class LocalStorageProvider implements StorageProvider {
  private readonly publicDir: string;
  private readonly privateDir: string;

  constructor(options?: LocalStorageOptions) {
    const dirs = resolveUploadDirectories(options);
    this.publicDir = dirs.publicDir;
    this.privateDir = dirs.privateDir;
  }

  private getBaseDir(visibility: MediaVisibilityType): string {
    return path.resolve(visibility === "PUBLIC" ? this.publicDir : this.privateDir);
  }

  private resolvePath(key: string, visibility: MediaVisibilityType): string {
    if (
      !key ||
      key.includes("..") ||
      key.includes("/") ||
      key.includes("\\") ||
      key.includes("\0") ||
      key === "."
    ) {
      throw new Error("Pencegahan Path Traversal: Kunci berkas tidak valid.");
    }

    const baseDir = this.getBaseDir(visibility);
    const resolved = path.resolve(baseDir, key);

    if (!resolved.startsWith(baseDir + path.sep)) {
      throw new Error(
        "Pencegahan Path Traversal: Akses path di luar direktori dasar dilarang."
      );
    }
    return resolved;
  }

  private async assertSafeTarget(targetPath: string, baseDir: string): Promise<void> {
    await fs.mkdir(baseDir, { recursive: true });
    const realBase = await fs.realpath(baseDir);

    const baseStat = await fs.lstat(baseDir);
    if (baseStat.isSymbolicLink()) {
      throw new Error(
        "Pencegahan Symlink Attack: Direktori dasar tidak boleh berupa symlink."
      );
    }

    try {
      const stat = await fs.lstat(targetPath);
      if (stat.isSymbolicLink()) {
        throw new Error(
          "Pencegahan Symlink Attack: Akses symlink ditolak demi keamanan."
        );
      }
      const realTarget = await fs.realpath(targetPath);
      if (!realTarget.startsWith(realBase + path.sep)) {
        throw new Error(
          "Pencegahan Symlink Attack: Target mengarah keluar direktori penyimpanan."
        );
      }
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
        throw err;
      }
    }
  }

  async putObject(options: PutObjectOptions): Promise<void> {
    const baseDir = this.getBaseDir(options.visibility);
    const targetPath = this.resolvePath(options.key, options.visibility);
    await this.assertSafeTarget(targetPath, baseDir);
    await fs.writeFile(targetPath, options.buffer);
  }

  async getObject(key: string, visibility: MediaVisibilityType): Promise<Buffer> {
    const baseDir = this.getBaseDir(visibility);
    const targetPath = this.resolvePath(key, visibility);
    await this.assertSafeTarget(targetPath, baseDir);
    return fs.readFile(targetPath);
  }

  async deleteObject(key: string, visibility: MediaVisibilityType): Promise<void> {
    const baseDir = this.getBaseDir(visibility);
    const targetPath = this.resolvePath(key, visibility);
    await this.assertSafeTarget(targetPath, baseDir);
    try {
      await fs.unlink(targetPath);
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
        throw err;
      }
    }
  }

  async exists(key: string, visibility: MediaVisibilityType): Promise<boolean> {
    const baseDir = this.getBaseDir(visibility);
    const targetPath = this.resolvePath(key, visibility);
    await this.assertSafeTarget(targetPath, baseDir);
    try {
      await fs.access(targetPath);
      return true;
    } catch {
      return false;
    }
  }

  getPublicUrl(key: string): string {
    const safeKey = encodeURIComponent(path.basename(key));
    return `/uploads/${safeKey}`;
  }
}
