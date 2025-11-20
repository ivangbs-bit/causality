import { IsIn, IsOptional, IsString } from 'class-validator';

export class GetGoogleAdsStatsDto {
  @IsString() from!: string; // YYYY-MM-DD
  @IsString() to!: string;   // YYYY-MM-DD

  @IsIn(['campaign', 'ad_group', 'ad', 'keyword'])
  level!: 'campaign' | 'ad_group' | 'ad' | 'keyword';

  // IDs de Google Ads
  @IsOptional() customerId!: string;        // 10 dígitos sin guiones
  @IsOptional() @IsString() loginCustomerId?: string; // opcional (MCC)

  // Filtros opcionales
  @IsOptional() @IsString() campaignStatus?: 'ENABLED' | 'PAUSED' | 'REMOVED';
}
