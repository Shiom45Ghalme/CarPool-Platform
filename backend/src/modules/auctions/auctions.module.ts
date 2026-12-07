import { Module } from '@nestjs/common';
import { ZonesModule } from '../zones/zones.module';
import { AuctionsController } from './controllers/auctions.controller';
import { AuctionsRepository } from './repositories/auctions.repository';
import { AuctionsService } from './services/auctions.service';

@Module({
  imports: [ZonesModule],
  controllers: [AuctionsController],
  providers: [AuctionsRepository, AuctionsService],
  exports: [AuctionsService],
})
export class AuctionsModule {}
