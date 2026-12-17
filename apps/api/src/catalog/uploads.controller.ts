import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import type { Request, Response } from 'express';

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;

const IMAGE_TYPES: Record<string, { kind: string; ext: string }> = {
  'image/jpeg': { kind: 'jpeg', ext: 'jpg' },
  'image/png': { kind: 'png', ext: 'png' },
  'image/webp': { kind: 'webp', ext: 'webp' },
  'image/gif': { kind: 'gif', ext: 'gif' },
  'image/avif': { kind: 'avif', ext: 'avif' },
};

const FILENAME_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|gif|avif)$/;

/** Directory where uploaded product images are stored. */
export function uploadsRoot(): string {
  return process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.resolve(process.cwd(), 'uploads');
}

function matchesSignature(buf: Buffer, kind: string): boolean {
  switch (kind) {
    case 'jpeg':
      return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'png':
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
        buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
      );
    case 'gif': {
      if (buf.length < 6) return false;
      const head = buf.subarray(0, 6).toString('ascii');
      return head === 'GIF87a' || head === 'GIF89a';
    }
    case 'webp':
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'avif': {
      if (buf.length < 12) return false;
      if (buf.subarray(4, 8).toString('ascii') !== 'ftyp') return false;
      const brand = buf.subarray(8, 12).toString('ascii');
      return brand === 'avif' || brand === 'avis';
    }
    default:
      return false;
  }
}

/**
 * Checks the declared MIME type and the file's magic bytes agree on a
 * supported raster image format. SVGs are rejected on purpose (they can carry
 * scripts and the uploads are served from the API origin).
 */
export function detectImageType(
  buffer: Buffer | undefined,
  mimetype: string | undefined,
): { mime: string; ext: string } | null {
  if (!buffer || buffer.length === 0) return null;
  const declared = IMAGE_TYPES[(mimetype ?? '').toLowerCase()];
  if (!declared) return null;
  if (!matchesSignature(buffer, declared.kind)) return null;
  return { mime: mimetype!.toLowerCase(), ext: declared.ext };
}

interface UploadedImage {
  originalname?: string;
  mimetype?: string;
  size?: number;
  buffer?: Buffer;
}

@Controller('tenants/:tenantDbName/catalog/uploads')
export class UploadsController {
  /** Accepts a single `file` field (multipart/form-data) and returns its public URL. */
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_UPLOAD_BYTES } }))
  async upload(
    @Param('tenantDbName') _tenantDbName: string,
    @UploadedFile() file: UploadedImage | undefined,
    @Req() req: Request,
  ) {
    const detected = detectImageType(file?.buffer, file?.mimetype);
    if (!file || !detected) {
      throw new BadRequestException(
        'Please upload a JPG, PNG, WebP, GIF or AVIF image (max 5 MB).',
      );
    }

    const filename = `${randomUUID()}.${detected.ext}`;
    const root = uploadsRoot();
    await fs.mkdir(root, { recursive: true });
    await fs.writeFile(path.join(root, filename), file.buffer!);

    const base = `${req.protocol}://${req.get('host')}/api/v1`;
    const url = `${base}/tenants/${encodeURIComponent(_tenantDbName)}/catalog/uploads/${filename}`;
    return {
      Url: url,
      url,
      FileName: filename,
      Size: file.size ?? file.buffer!.length,
      MimeType: detected.mime,
    };
  }

  /** Serves a previously uploaded image. */
  @Get(':filename')
  async serve(@Param('filename') filename: string, @Res() res: Response) {
    if (!FILENAME_RE.test(filename)) {
      throw new NotFoundException('Image not found');
    }
    const abs = path.join(uploadsRoot(), filename);
    try {
      await fs.access(abs);
    } catch {
      throw new NotFoundException('Image not found');
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(abs);
  }
}
