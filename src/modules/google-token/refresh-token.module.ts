import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { RefreshToken } from './refresh-token.service';
import { GoogleTokenController } from './refresh-token.controller';
import { TokensService } from '../tokens/tokens.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Token } from '../tokens/entities/token.entity';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([Token]), // para TokensService
  ],
  controllers: [GoogleTokenController],
  providers: [RefreshToken, TokensService],
  exports: [RefreshToken],
})
export class GoogleTokenModule {}
