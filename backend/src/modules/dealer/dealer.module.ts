import { Module } from '@nestjs/common';
import { PoolsModule } from '../pools/pools.module';
import { ZonesModule } from '../zones/zones.module';
import { DealerController } from './controllers/dealer.controller';
import { DealerRepository } from './repositories/dealer.repository';
import { DealerService } from './services/dealer.service';

@Module({
  imports: [PoolsModule, ZonesModule],
  controllers: [DealerController],
  providers: [DealerRepository, DealerService],
  exports: [DealerRepository, DealerService],
})
export class DealerModule {}
