import { Module } from '@nestjs/common';
import { PlataformasService } from './plataformas.service';
import { PlataformasController } from './plataformas.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Plataforma } from './entities/plataforma.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Plataforma])],
  controllers: [PlataformasController],
  providers: [PlataformasService],
})
export class PlataformasModule {}
