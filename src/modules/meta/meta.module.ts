import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MetaController } from './meta.controller';
import { MetaService } from './meta.service';
import { Token } from '../tokens/entities/token.entity';
import { Plataforma } from '../plataformas/entities/plataforma.entity';
import { Estadistica } from '../estadisticas/entities/estadistica.entity';
import { MetaCronService } from './meta.cron.service';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([Token, Plataforma, Estadistica]),
  ],
  controllers: [MetaController],
  providers: [MetaService, MetaCronService],
})
export class MetaModule {}
