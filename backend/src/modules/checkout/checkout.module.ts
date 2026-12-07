import { Module } from '@nestjs/common';
import { PoolsModule } from '../pools/pools.module';
import { CheckoutController } from './controllers/checkout.controller';
import { CheckoutRepository } from './repositories/checkout.repository';
import { CheckoutService } from './services/checkout.service';

@Module({
  imports: [PoolsModule],
  controllers: [CheckoutController],
  providers: [CheckoutRepository, CheckoutService],
  exports: [CheckoutRepository, CheckoutService],
})
export class CheckoutModule {}
