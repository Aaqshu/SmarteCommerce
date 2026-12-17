import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantDbService } from '../tenancy/tenant-db.service';
import { ensureStorefrontSchema } from './schema';
import { evaluateCoupon, type CouponRow } from './coupons.util';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ReviewDto {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReviewSummaryDto {
  productId: string;
  ratingAverage: number;
  ratingCount: number;
}

export interface PincodeResult {
  pincode: string;
  serviceable: boolean;
  codAvailable: boolean;
  estimatedDays: number;
  estimatedDeliveryDate: string;
  courier: string;
  message: string;
}

const METRO_PREFIXES = ['110', '400', '560', '600', '500', '700'];

@Injectable()
export class StorefrontService {
  constructor(private tenantDb: TenantDbService) {}

  private pool(tenantDbName: string) {
    return this.tenantDb.getDb(tenantDbName);
  }

  // ---------- Reviews ----------

  async listReviews(tenantDbName: string, productId: string): Promise<ReviewDto[]> {
    if (!UUID_RE.test(productId)) return [];
    const pool = this.pool(tenantDbName);
    await ensureStorefrontSchema(pool);
    const { rows } = await pool.query(
      `SELECT "ReviewId" AS "id", "CustomerName" AS "customerName", "Rating"::int AS "rating",
              "Comment" AS "comment", "CreatedOn" AS "createdAt"
       FROM "ProductReviews"
       WHERE "ProductId" = $1::uuid
       ORDER BY "CreatedOn" DESC
       LIMIT 100`,
      [productId],
    );
    return rows.map((r) => ({
      id: r.id,
      customerName: r.customerName,
      rating: Number(r.rating),
      comment: r.comment ?? '',
      createdAt: new Date(r.createdAt).toISOString(),
    }));
  }

  async createReview(
    tenantDbName: string,
    productId: string,
    input: { customerName?: string; rating?: number; comment?: string },
  ): Promise<ReviewDto> {
    if (!UUID_RE.test(productId)) {
      throw new BadRequestException('Invalid product id');
    }
    const customerName = (input.customerName ?? '').trim();
    const comment = (input.comment ?? '').trim();
    const rating = Number(input.rating);

    if (customerName.length < 2 || customerName.length > 120) {
      throw new BadRequestException('Please enter your name (2-120 characters).');
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new BadRequestException('Rating must be an integer between 1 and 5.');
    }
    if (comment.length < 3 || comment.length > 2000) {
      throw new BadRequestException('Please write a review (3-2000 characters).');
    }

    const pool = this.pool(tenantDbName);
    await ensureStorefrontSchema(pool);

    const { rows: productRows } = await pool.query(
      `SELECT "ProductId" FROM "Products" WHERE "ProductId" = $1::uuid`,
      [productId],
    );
    if (productRows.length === 0) throw new NotFoundException('Product not found');

    const { rows } = await pool.query(
      `INSERT INTO "ProductReviews" ("ProductId", "CustomerName", "Rating", "Comment")
       VALUES ($1::uuid, $2, $3, $4)
       RETURNING "ReviewId" AS "id", "CustomerName" AS "customerName", "Rating"::int AS "rating",
                 "Comment" AS "comment", "CreatedOn" AS "createdAt"`,
      [productId, customerName, rating, comment],
    );
    const r = rows[0];
    return {
      id: r.id,
      customerName: r.customerName,
      rating: Number(r.rating),
      comment: r.comment ?? '',
      createdAt: new Date(r.createdAt).toISOString(),
    };
  }

  async reviewSummary(tenantDbName: string): Promise<ReviewSummaryDto[]> {
    const pool = this.pool(tenantDbName);
    await ensureStorefrontSchema(pool);
    const { rows } = await pool.query(
      `SELECT "ProductId" AS "productId",
              ROUND(AVG("Rating")::numeric, 2) AS "ratingAverage",
              COUNT(*)::int AS "ratingCount"
       FROM "ProductReviews"
       GROUP BY "ProductId"`,
    );
    return rows.map((r) => ({
      productId: r.productId,
      ratingAverage: Number(r.ratingAverage),
      ratingCount: Number(r.ratingCount),
    }));
  }

  // ---------- Coupons ----------

  async listCoupons(tenantDbName: string) {
    const pool = this.pool(tenantDbName);
    await ensureStorefrontSchema(pool);
    const { rows } = await pool.query(
      `SELECT "Code" AS "code", "Description" AS "description", "Type" AS "type",
              "Value"::float8 AS "value", "MinOrder"::float8 AS "minOrder",
              "MaxDiscount"::float8 AS "maxDiscount"
       FROM "Coupons"
       WHERE "Active" = TRUE AND ("ExpiresOn" IS NULL OR "ExpiresOn" > NOW())
       ORDER BY "CreatedOn" ASC`,
    );
    return rows;
  }

  async validateCoupon(tenantDbName: string, rawCode: string, subtotal: number) {
    const pool = this.pool(tenantDbName);
    await ensureStorefrontSchema(pool);
    const code = (rawCode || '').trim();
    if (!code) {
      return { valid: false, code: '', discount: 0, message: 'Please enter a coupon code.' };
    }
    const { rows } = await pool.query<CouponRow>(
      `SELECT "CouponId", "Code", "Description", "Type", "Value", "MinOrder", "MaxDiscount",
              "Active", "UsageLimit", "UsedCount", "ExpiresOn"
       FROM "Coupons"
       WHERE UPPER("Code") = UPPER($1)`,
      [code],
    );
    const safeSubtotal = Number.isFinite(subtotal) ? Math.max(0, subtotal) : 0;
    return evaluateCoupon(rows[0] ?? null, code, safeSubtotal);
  }

  async createCoupon(
    tenantDbName: string,
    input: {
      code?: string;
      description?: string;
      type?: 'percent' | 'flat';
      value?: number;
      minOrder?: number;
      maxDiscount?: number | null;
      usageLimit?: number | null;
      expiresOn?: string | null;
    },
  ) {
    const code = (input.code ?? '').trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,40}$/.test(code)) {
      throw new BadRequestException('Coupon code must be 3-40 characters (A-Z, 0-9, _ or -).');
    }
    if (input.type !== 'percent' && input.type !== 'flat') {
      throw new BadRequestException('Coupon type must be "percent" or "flat".');
    }
    const value = Number(input.value);
    if (!Number.isFinite(value) || value <= 0) {
      throw new BadRequestException('Coupon value must be greater than 0.');
    }
    if (input.type === 'percent' && value > 100) {
      throw new BadRequestException('Percentage discount cannot exceed 100.');
    }
    const pool = this.pool(tenantDbName);
    await ensureStorefrontSchema(pool);
    const minOrder = Number.isFinite(Number(input.minOrder)) ? Math.max(0, Number(input.minOrder)) : 0;
    const maxDiscount =
      input.maxDiscount === null || input.maxDiscount === undefined || !Number.isFinite(Number(input.maxDiscount))
        ? null
        : Math.max(0, Number(input.maxDiscount));
    try {
      const { rows } = await pool.query(
        `INSERT INTO "Coupons" ("Code", "Description", "Type", "Value", "MinOrder", "MaxDiscount", "UsageLimit", "ExpiresOn")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING "CouponId" AS "couponId", "Code" AS "code", "Description" AS "description",
                   "Type" AS "type", "Value"::float8 AS "value", "MinOrder"::float8 AS "minOrder",
                   "MaxDiscount"::float8 AS "maxDiscount", "Active" AS "active"`,
        [
          code,
          (input.description ?? '').trim().slice(0, 200),
          input.type,
          value,
          minOrder,
          maxDiscount,
          input.usageLimit ?? null,
          input.expiresOn ?? null,
        ],
      );
      return rows[0];
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && (err as { code?: string }).code === '23505') {
        throw new BadRequestException('A coupon with this code already exists.');
      }
      throw err;
    }
  }

  // ---------- Serviceability ----------

  checkPincode(rawPincode: string): PincodeResult {
    const pincode = (rawPincode ?? '').trim();
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      throw new BadRequestException('Please enter a valid 6-digit PIN code.');
    }
    const isMetro = METRO_PREFIXES.includes(pincode.slice(0, 3));
    const estimatedDays = isMetro ? 2 : 4;
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + estimatedDays);
    const estimatedDeliveryDate = deliveryDate.toISOString().slice(0, 10);
    return {
      pincode,
      serviceable: true,
      codAvailable: true,
      estimatedDays,
      estimatedDeliveryDate,
      courier: isMetro ? 'Blue Dart Express' : 'Delhivery Surface',
      message: isMetro
        ? `Delivery by ${deliveryDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} — express metro delivery.`
        : `Delivery by ${deliveryDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} — free insured shipping.`,
    };
  }
}
