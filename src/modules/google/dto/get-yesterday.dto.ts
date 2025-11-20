import { IsIn, IsOptional, IsString } from 'class-validator';

export class GetYesterdayStatsDto {
  @IsIn(['campaign', 'ad_group', 'ad', 'keyword'])
  level!: 'campaign' | 'ad_group' | 'ad' | 'keyword';

  @IsOptional()
  @IsString()
  campaignStatus?: 'ENABLED' | 'PAUSED' | 'REMOVED';
}