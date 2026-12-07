import { Module } from '@nestjs/common';
import { CheckoutModule } from '../checkout/checkout.module';
import { DealerModule } from '../dealer/dealer.module';
import { PoolsModule } from '../pools/pools.module';
import { AdminController } from './controllers/admin.controller';
import { AdminRepository } from './repositories/admin.repository';
import { AdminService } from './services/admin.service';

@Module({
  imports: [PoolsModule, DealerModule, CheckoutModule],
  controllers: [AdminController],
  providers: [AdminRepository, AdminService],
})
export class AdminModule {}
