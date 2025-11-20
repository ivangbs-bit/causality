// src/modules/google/google.cron.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { GoogleService } from './google.service';

@Injectable()
export class GoogleCronService {
  private readonly logger = new Logger(GoogleCronService.name);
  constructor(private readonly service: GoogleService) {}

  @Cron('0 35 11 * * *') // ajusta a tu huso
  async runYesterdayAll() {
    const res = await this.service.syncYesterdayForPlataformaGoogle('ad', 'ENABLED', 3);
    this.logger.log(`Google Ads yesterday: ${JSON.stringify(res)}`);
  }
}

