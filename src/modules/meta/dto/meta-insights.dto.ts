import { IsOptional, IsString, IsIn, isString } from 'class-validator';

export class MetaInsightsDto {
  @IsOptional() @IsString() since?: string;        // YYYY-MM-DD
  @IsOptional() @IsString() until?: string;        // YYYY-MM-DD
  @IsOptional() @IsString() fields?: string;       // "impressions,clicks,spend"
  @IsOptional() @IsString() time_increment?: string; // "1","7","monthly"
  @IsOptional() @IsString() filtering?: string;    // JSON string
  @IsOptional() @IsString() breakdowns?: string;   // "age,gender"
  @IsOptional() @IsString() level?: string;        // "account","campaign","adset","ad"
  @IsOptional() @IsString() limit?: string;        // "100"
  @IsOptional() @IsString() after?: string;        // cursor de paginación
}

export class MetaListDto {
  @IsOptional() @IsString() fields?: string;   // "id,name,status,objective"
  @IsOptional() @IsString() limit?: string;    // "100"
  @IsOptional() @IsString() after?: string;    // cursor
  @IsOptional() @IsIn(['campaigns','adsets','ads'])
  resource?: 'campaigns' | 'adsets' | 'ads';
}

export class EstadisticaQueryDto {
  @IsOptional() @IsString() since?: string;  // YYYY-MM-DD
  @IsOptional() @IsString() until?: string;  // YYYY-MM-DD
  @IsOptional() @IsIn(['account','campaign','adset','ad'])
  level?: 'account' | 'campaign' | 'adset' | 'ad';
  @IsOptional() @IsString() campaignIncludes?: string; // "campaign_name"
}