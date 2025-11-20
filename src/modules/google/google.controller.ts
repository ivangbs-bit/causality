import { Body, Controller, Param, Post, Get, Query } from '@nestjs/common';
import { GoogleService } from './google.service';
import { GetGoogleAdsStatsDto } from './dto/get-stats.dto';
import { GetYesterdayStatsDto } from './dto/get-yesterday.dto';


@Controller('google')
export class GoogleController {
  constructor(private readonly service: GoogleService) {}

  // Paridad con Meta: POST /google-ads/:accountId/stats
  @Get(':accountId/stats')
    getStats(@Param('accountId') accountId: string, @Query() dto: GetGoogleAdsStatsDto) {
    return this.service.getStatsByAccount(accountId, dto);
  }

  @Get(':accountId/stats/yesterday')
  getYesterday(
    @Param('accountId') accountId: string,
    @Query() dto: GetYesterdayStatsDto,
  ) {
    return this.service.getYesterdayStatsByAccount(accountId, dto);
  }

  @Post('stats/yesterday/all')
  runAllYesterday(
    @Query('level') level: 'campaign' | 'ad_group' | 'ad' | 'keyword' = 'campaign',
    @Query('campaignStatus') campaignStatus: 'ENABLED' | 'PAUSED' | 'REMOVED' = 'ENABLED',
  ) {
    return this.service.syncYesterdayForPlataformaGoogle(level, campaignStatus, 3);
  }
}
