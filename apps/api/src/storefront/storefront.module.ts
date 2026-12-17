import { Module } from '@nestjs/common';
import { TenantDbService } from '../tenancy/tenant-db.service';
import { StorefrontController } from './storefront.controller';
import { StorefrontService } from './storefront.service';

@Module({
  controllers: [StorefrontController],
  providers: [StorefrontService, TenantDbService],
  exports: [StorefrontService],
})
export class StorefrontModule {}
