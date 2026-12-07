import { Module } from '@nestjs/common';
import { ZonesModule } from '../zones/zones.module';
import { PoolsController } from './controllers/pools.controller';
import { PoolsRepository } from './repositories/pools.repository';
import { PoolsService } from './services/pools.service';

@Module({
  imports: [ZonesModule],
  controllers: [PoolsController],
  providers: [PoolsRepository, PoolsService],
  exports: [PoolsRepository, PoolsService],
})
export class PoolsModule {}
