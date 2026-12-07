import { Module } from '@nestjs/common';
import { ZonesController } from './controllers/zones.controller';
import { ZonesRepository } from './repositories/zones.repository';
import { ZonesService } from './services/zones.service';

@Module({
  controllers: [ZonesController],
  providers: [ZonesRepository, ZonesService],
  exports: [ZonesService, ZonesRepository],
})
export class ZonesModule {}
