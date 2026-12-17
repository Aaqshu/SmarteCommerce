import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { CategoriesService } from './categories.service';
import { UploadsController } from './uploads.controller';
import { TenantDbService } from '../tenancy/tenant-db.service';

@Module({
  controllers: [CatalogController, UploadsController],
  providers: [CatalogService, CategoriesService, TenantDbService],
  exports: [CatalogService, CategoriesService],
})
export class CatalogModule {}
