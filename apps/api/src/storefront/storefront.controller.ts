import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { StorefrontService } from './storefront.service';

/**
 * Public storefront endpoints (reviews, coupons, pincode serviceability).
 * Mounted under the same tenant namespace as catalog/orders.
 */
@Controller('tenants/:tenantDbName')
export class StorefrontController {
  constructor(private readonly storefront: StorefrontService) {}

  @Get('reviews/summary')
  reviewSummary(@Param('tenantDbName') tenantDbName: string) {
    return this.storefront.reviewSummary(tenantDbName);
  }

  @Get('reviews/product/:productId')
  listReviews(@Param('tenantDbName') tenantDbName: string, @Param('productId') productId: string) {
    return this.storefront.listReviews(tenantDbName, productId);
  }

  @Post('reviews/product/:productId')
  createReview(
    @Param('tenantDbName') tenantDbName: string,
    @Param('productId') productId: string,
    @Body() body: { customerName?: string; rating?: number; comment?: string },
  ) {
    return this.storefront.createReview(tenantDbName, productId, body ?? {});
  }

  @Get('coupons')
  listCoupons(@Param('tenantDbName') tenantDbName: string) {
    return this.storefront.listCoupons(tenantDbName);
  }

  @Post('coupons')
  createCoupon(@Param('tenantDbName') tenantDbName: string, @Body() body: Record<string, unknown>) {
    return this.storefront.createCoupon(tenantDbName, body as never);
  }

  @Get('coupons/:code')
  validateCoupon(
    @Param('tenantDbName') tenantDbName: string,
    @Param('code') code: string,
    @Query('subtotal') subtotal?: string,
  ) {
    return this.storefront.validateCoupon(tenantDbName, code, Number(subtotal ?? 0));
  }

  @Get('serviceability/pincode/:pincode')
  checkPincode(@Param('pincode') pincode: string) {
    return this.storefront.checkPincode(pincode);
  }
}
