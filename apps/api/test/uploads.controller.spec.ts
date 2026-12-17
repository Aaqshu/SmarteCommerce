import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { promises as fs } from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { UploadsController, detectImageType, MAX_IMAGE_UPLOAD_BYTES } from '../src/catalog/uploads.controller';

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const GIF_BYTES = Buffer.from('GIF89a\u0001\u0000\u0001\u0000', 'binary');
const WEBP_BYTES = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBPVP8 '),
]);
const AVIF_BYTES = Buffer.concat([
  Buffer.from([0x00, 0x00, 0x00, 0x1c]),
  Buffer.from('ftypavif'),
  Buffer.from([0x00, 0x00, 0x00, 0x00]),
]);

describe('detectImageType', () => {
  it('accepts supported raster formats whose magic bytes match', () => {
    expect(detectImageType(PNG_BYTES, 'image/png')).toEqual({ mime: 'image/png', ext: 'png' });
    expect(detectImageType(JPEG_BYTES, 'image/jpeg')).toEqual({ mime: 'image/jpeg', ext: 'jpg' });
    expect(detectImageType(GIF_BYTES, 'image/gif')).toEqual({ mime: 'image/gif', ext: 'gif' });
    expect(detectImageType(WEBP_BYTES, 'image/webp')).toEqual({ mime: 'image/webp', ext: 'webp' });
    expect(detectImageType(AVIF_BYTES, 'image/avif')).toEqual({ mime: 'image/avif', ext: 'avif' });
  });

  it('rejects spoofed types, SVG, empty buffers and unsupported formats', () => {
    expect(detectImageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'image/svg+xml')).toBeNull();
    expect(detectImageType(Buffer.from('<html>not an image</html>'), 'image/png')).toBeNull();
    expect(detectImageType(JPEG_BYTES, 'image/png')).toBeNull();
    expect(detectImageType(Buffer.alloc(0), 'image/png')).toBeNull();
    expect(detectImageType(PNG_BYTES, 'application/pdf')).toBeNull();
  });
});

describe('UploadsController (HTTP)', () => {
  let app: INestApplication;
  let tmpDir: string;
  const prevUploadDir = process.env.UPLOAD_DIR;

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sc-uploads-'));
    process.env.UPLOAD_DIR = tmpDir;
    const moduleRef = await Test.createTestingModule({
      controllers: [UploadsController],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (prevUploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = prevUploadDir;
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('stores an uploaded image and serves it back by URL', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/tenants/tenant_demo/catalog/uploads')
      .attach('file', PNG_BYTES, { filename: 'ring.png', contentType: 'image/png' })
      .expect(201);

    expect(res.body.url).toMatch(
      /^http:\/\/127\.0\.0\.1:\d+\/api\/v1\/tenants\/tenant_demo\/catalog\/uploads\/[0-9a-f-]{36}\.png$/,
    );
    expect(res.body.FileName).toMatch(/^[0-9a-f-]{36}\.png$/);
    expect(res.body.MimeType).toBe('image/png');

    const filename = res.body.FileName as string;
    const served = await request(app.getHttpServer())
      .get(`/api/v1/tenants/tenant_demo/catalog/uploads/${filename}`)
      .expect(200);
    expect(served.headers['content-type']).toMatch(/image\/png/);
    expect(Buffer.compare(served.body, PNG_BYTES)).toBe(0);
  });

  it('rejects non-image files and missing files', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/tenants/tenant_demo/catalog/uploads')
      .attach('file', Buffer.from('hello'), { filename: 'evil.png', contentType: 'image/png' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/tenants/tenant_demo/catalog/uploads')
      .attach('file', Buffer.from('<svg/>'), { filename: 'x.svg', contentType: 'image/svg+xml' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/tenants/tenant_demo/catalog/uploads')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/tenants/tenant_demo/catalog/uploads/../../package.json')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/v1/tenants/tenant_demo/catalog/uploads/not-a-file.png')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/v1/tenants/tenant_demo/catalog/uploads/11111111-1111-1111-1111-111111111111.png')
      .expect(404);
  });

  it('rejects files larger than the size limit', async () => {
    const oversized = Buffer.concat([PNG_BYTES, Buffer.alloc(MAX_IMAGE_UPLOAD_BYTES + 1)]);
    await request(app.getHttpServer())
      .post('/api/v1/tenants/tenant_demo/catalog/uploads')
      .attach('file', oversized, { filename: 'big.png', contentType: 'image/png' })
      .expect(413);
  });
});
