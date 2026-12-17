import type { Pool } from 'pg';

/**
 * Lazily creates the storefront tables/columns that the base tenant schema
 * does not ship with (reviews, coupons, order discount columns).
 *
 * The work is idempotent and cached per pool so it runs at most once per
 * process for each tenant database.
 */
const ensured = new WeakMap<Pool, Promise<void>>();

export function ensureStorefrontSchema(pool: Pool): Promise<void> {
  const existing = ensured.get(pool);
  if (existing) return existing;

  const task = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "ProductReviews" (
        "ReviewId" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "ProductId" UUID NOT NULL,
        "CustomerName" VARCHAR(120) NOT NULL,
        "Rating" SMALLINT NOT NULL CHECK ("Rating" BETWEEN 1 AND 5),
        "Comment" TEXT NOT NULL DEFAULT '',
        "CreatedOn" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await pool.query(
      `CREATE INDEX IF NOT EXISTS "idx_product_reviews_product" ON "ProductReviews" ("ProductId")`,
    );
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "Coupons" (
        "CouponId" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "Code" VARCHAR(40) NOT NULL UNIQUE,
        "Description" VARCHAR(200) NOT NULL DEFAULT '',
        "Type" VARCHAR(20) NOT NULL CHECK ("Type" IN ('percent', 'flat')),
        "Value" NUMERIC(12,2) NOT NULL,
        "MinOrder" NUMERIC(12,2) NOT NULL DEFAULT 0,
        "MaxDiscount" NUMERIC(12,2),
        "Active" BOOLEAN NOT NULL DEFAULT TRUE,
        "UsageLimit" INTEGER,
        "UsedCount" INTEGER NOT NULL DEFAULT 0,
        "ExpiresOn" TIMESTAMPTZ,
        "CreatedOn" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    // Seed a few demo coupons so the feature works out of the box.
    await pool.query(`
      INSERT INTO "Coupons" ("Code", "Description", "Type", "Value", "MinOrder", "MaxDiscount")
      VALUES
        ('WELCOME10', '10% off on orders above ₹2,000 (up to ₹2,000)', 'percent', 10, 2000, 2000),
        ('GOLD500', 'Flat ₹500 off on orders above ₹5,000', 'flat', 500, 5000, NULL),
        ('FESTIVE15', '15% off on orders above ₹10,000 (up to ₹5,000)', 'percent', 15, 10000, 5000)
      ON CONFLICT ("Code") DO NOTHING
    `);
    await pool.query(`ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "CouponCode" VARCHAR(40)`);
    await pool.query(
      `ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "Discount" NUMERIC(12,2) NOT NULL DEFAULT 0`,
    );
  })().catch((err) => {
    ensured.delete(pool);
    throw err;
  });

  ensured.set(pool, task);
  return task;
}
