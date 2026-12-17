-- SmarteCommerce — category hierarchy
-- Three broad categories (Men, Women, Kids) with jewellery subcategories.
-- Idempotent: safe to run on existing and freshly provisioned tenants.

BEGIN;

-- ─── Broad (parent) categories ─────────────────────────────────────────────
INSERT INTO "Categories" ("Name", "Slug", "ParentId", "SortOrder")
VALUES
  ('Men',   'men',   NULL, 1),
  ('Women', 'women', NULL, 2),
  ('Kids',  'kids',  NULL, 3)
ON CONFLICT ("Slug") DO UPDATE
SET "Name" = EXCLUDED."Name",
    "ParentId" = NULL,
    "SortOrder" = EXCLUDED."SortOrder";

-- ─── Subcategories ─────────────────────────────────────────────────────────
INSERT INTO "Categories" ("Name", "Slug", "ParentId", "SortOrder")
SELECT v."Name", v."Slug", parent."CategoryId", v."SortOrder"
FROM (VALUES
  -- Men
  ('Chains',    'men-chains',    'men',   1),
  ('Bracelets', 'men-bracelets', 'men',   2),
  ('Rings',     'men-rings',     'men',   3),
  -- Women
  ('Necklaces',     'women-necklaces',     'women', 1),
  ('Rings',         'women-rings',         'women', 2),
  ('Chains',        'women-chains',        'women', 3),
  ('Earrings',      'women-earrings',      'women', 4),
  ('Longhar',       'women-longhar',       'women', 5),
  ('Moti Necklace', 'women-moti-necklace', 'women', 6),
  ('Choker',        'women-choker',        'women', 7),
  ('Tika',          'women-tika',          'women', 8),
  ('Chapka',        'women-chapka',        'women', 9),
  -- Kids
  ('Bangles',   'kids-bangles',   'kids', 1),
  ('Kada',      'kids-kada',      'kids', 2),
  ('Bracelets', 'kids-bracelets', 'kids', 3),
  ('Rings',     'kids-rings',     'kids', 4),
  ('Lockets',   'kids-lockets',   'kids', 5)
) AS v("Name", "Slug", "ParentSlug", "SortOrder")
JOIN "Categories" parent ON parent."Slug" = v."ParentSlug"
WHERE TRUE
ON CONFLICT ("Slug") DO UPDATE
SET "Name" = EXCLUDED."Name",
    "ParentId" = EXCLUDED."ParentId",
    "SortOrder" = EXCLUDED."SortOrder";

-- ─── Move products from legacy flat categories into the hierarchy ──────────
UPDATE "Products"
SET "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'women-rings'),
    "UpdatedOn" = NOW()
WHERE "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'rings');

UPDATE "Products"
SET "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'women-necklaces'),
    "UpdatedOn" = NOW()
WHERE "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'necklaces');

UPDATE "Products"
SET "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'women-earrings'),
    "UpdatedOn" = NOW()
WHERE "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'earrings');

UPDATE "Products"
SET "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'kids-bangles'),
    "UpdatedOn" = NOW()
WHERE "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'bangles');

UPDATE "Products"
SET "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'men-bracelets'),
    "UpdatedOn" = NOW()
WHERE "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'bracelets');

-- ─── Assign known seeded products that were left uncategorised ─────────────
UPDATE "Products"
SET "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'women-rings'),
    "UpdatedOn" = NOW()
WHERE "Slug" = 'zainab-22k-gold-ring' AND "CategoryId" IS NULL;

UPDATE "Products"
SET "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'women-earrings'),
    "UpdatedOn" = NOW()
WHERE "Slug" = 'pearl-drop-earrings' AND "CategoryId" IS NULL;

UPDATE "Products"
SET "CategoryId" = (SELECT "CategoryId" FROM "Categories" WHERE "Slug" = 'women-necklaces'),
    "UpdatedOn" = NOW()
WHERE "Slug" = 'diamond-solitaire-pendant' AND "CategoryId" IS NULL;

-- ─── Remove legacy flat categories once they are empty ─────────────────────
DELETE FROM "Categories" legacy
WHERE legacy."Slug" IN ('bangles', 'bracelets', 'earrings', 'necklaces', 'rings')
  AND NOT EXISTS (SELECT 1 FROM "Products" p WHERE p."CategoryId" = legacy."CategoryId");

-- ─── Remove E2E test fixtures left behind by automated runs ─────────────────
DELETE FROM "StockMovements"
WHERE "ProductId" IN (
  SELECT "ProductId" FROM "Products"
  WHERE "Name" LIKE 'E2E %' AND "Slug" LIKE 'e2e-%'
);

DELETE FROM "Products"
WHERE "Name" LIKE 'E2E %' AND "Slug" LIKE 'e2e-%'
  AND "ProductId" NOT IN (SELECT "ProductId" FROM "OrderItems" WHERE "ProductId" IS NOT NULL);

DELETE FROM "Categories"
WHERE "Name" LIKE 'E2E Cat %' AND "Slug" LIKE 'e2e-%'
  AND "ParentId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "Products" p WHERE p."CategoryId" = "Categories"."CategoryId")
  AND NOT EXISTS (SELECT 1 FROM "Categories" c WHERE c."ParentId" = "Categories"."CategoryId");

COMMIT;
