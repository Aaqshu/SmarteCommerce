import { Injectable } from '@nestjs/common';
import { TenantDbService } from '../tenancy/tenant-db.service';

export interface CategoryRow {
  CategoryId: string;
  Name: string;
  Slug: string;
  ParentId?: string | null;
  ParentName?: string | null;
  ParentSlug?: string | null;
  SortOrder?: number;
  ProductCount?: string;
}

export interface BrandRow {
  BrandId: string;
  Name: string;
}

@Injectable()
export class CategoriesService {
  constructor(private tenantDb: TenantDbService) {}

  private pool(tenantDbName: string) {
    return this.tenantDb.getDb(tenantDbName);
  }

  async listCategories(tenantDbName: string): Promise<CategoryRow[]> {
    const { rows } = await this.pool(tenantDbName).query(
      `WITH RECURSIVE cat_tree AS (
         SELECT c."CategoryId" AS "RootId", c."CategoryId"
         FROM "Categories" c
         WHERE c."ParentId" IS NULL
         UNION ALL
         SELECT t."RootId", child."CategoryId"
         FROM cat_tree t
         JOIN "Categories" child ON child."ParentId" = t."CategoryId"
       )
       SELECT c."CategoryId", c."Name", c."Slug", c."ParentId", c."SortOrder",
              parent."Name" AS "ParentName", parent."Slug" AS "ParentSlug",
              CASE
                WHEN EXISTS (SELECT 1 FROM "Categories" ch WHERE ch."ParentId" = c."CategoryId")
                  THEN (SELECT COUNT(*)::text FROM "Products" p
                        WHERE p."CategoryId" IN (SELECT t."CategoryId" FROM cat_tree t WHERE t."RootId" = c."CategoryId"))
                ELSE (SELECT COUNT(*)::text FROM "Products" p WHERE p."CategoryId" = c."CategoryId")
              END AS "ProductCount"
       FROM "Categories" c
       LEFT JOIN "Categories" parent ON parent."CategoryId" = c."ParentId"
       ORDER BY COALESCE(parent."SortOrder", c."SortOrder") ASC,
                (c."ParentId" IS NOT NULL) ASC,
                c."SortOrder" ASC,
                c."Name" ASC`,
    );
    return rows;
  }

  async createCategory(
    tenantDbName: string,
    input: { name: string; slug: string; parentId?: string; sortOrder?: number },
  ): Promise<CategoryRow> {
    const { name, slug, parentId = null, sortOrder = 0 } = input;
    const { rows } = await this.pool(tenantDbName).query(
      `INSERT INTO "Categories" ("Name", "Slug", "ParentId", "SortOrder")
       VALUES ($1, $2, $3, $4)
       RETURNING "CategoryId", "Name", "Slug", "ParentId"`,
      [name, slug, parentId, sortOrder],
    );
    return rows[0];
  }

  async listBrands(tenantDbName: string): Promise<BrandRow[]> {
    const { rows } = await this.pool(tenantDbName).query(
      `SELECT "BrandId", "Name" FROM "Brands" ORDER BY "Name" ASC`,
    );
    return rows;
  }

  async createBrand(tenantDbName: string, input: { name: string }): Promise<BrandRow> {
    const { rows } = await this.pool(tenantDbName).query(
      `INSERT INTO "Brands" ("Name")
       VALUES ($1)
       RETURNING "BrandId", "Name"`,
      [input.name],
    );
    return rows[0];
  }
}
