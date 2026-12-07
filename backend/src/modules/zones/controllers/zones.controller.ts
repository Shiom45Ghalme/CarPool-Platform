import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/types/auth-user.type';
import { MatchZoneQueryDto, UpsertZoneDto } from '../dto/zone.dto';
import { ZonesService } from '../services/zones.service';

@ApiTags('Zones & RTO')
@Controller('zones')
export class ZonesController {
  constructor(private readonly zonesService: ZonesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all regional RTO clusters' })
  findAll() {
    return this.zonesService.findAll();
  }

  @Public()
  @Get('match')
  @ApiOperation({ summary: 'Match pincode, city, or RTO code to an active regional zone' })
  match(@Query() query: MatchZoneQueryDto) {
    return this.zonesService.matchByQuery(query.q);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get a regional zone by ID' })
  findOne(@Param('id') id: string) {
    return this.zonesService.findById(id);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Put()
  @ApiOperation({ summary: 'Admin: Create or update a municipal RTO zone' })
  upsert(@Body() dto: UpsertZoneDto) {
    return this.zonesService.upsert(dto);
  }
}
