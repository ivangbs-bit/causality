import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TikTokController } from './tiktok.controller';
import { TikTokService } from './tiktok.service';
import { TikTokCronService } from './tiktok.cron.service';
import { Token } from '../tokens/entities/token.entity';
import { Plataforma } from '../plataformas/entities/plataforma.entity';
import { Estadistica } from '../estadisticas/entities/estadistica.entity';

@Module({
  imports: [HttpModule, TypeOrmModule.forFeature([Token, Plataforma, Estadistica])],
  controllers: [TikTokController],
  providers: [TikTokService, TikTokCronService],
})
export class TikTokModule {}

