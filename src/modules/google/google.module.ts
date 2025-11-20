import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { GoogleController } from './google.controller';
import { GoogleService } from './google.service';
//import { GoogleAdsCronService } from './google-ads.cron.service';
import { TokensModule } from '../tokens/tokens.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Estadistica } from '../estadisticas/entities/estadistica.entity';
import { Token } from '../tokens/entities/token.entity';
import { GoogleCronService } from './google.cron.service';

@Module({
  imports: [
    TokensModule,
    // Si ya inicializas ScheduleModule.forRoot() a nivel AppModule, quítalo de aquí.
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([Estadistica, Token])
  ],
  controllers: [GoogleController],
  providers: [GoogleService, GoogleCronService],
  exports: [GoogleService],
})
export class GoogleModule {}
