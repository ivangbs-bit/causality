import { Controller, Get, Post, Param, Query, BadRequestException } from '@nestjs/common';
import { TikTokService } from './tiktok.service';

@Controller('tiktok')
export class TikTokController {
  constructor(private readonly svc: TikTokService) {}

  // Consulta AYER (nivel ad) para un tokenId específico
  @Get('token/:tokenId/estadistica/ayer')
  getAyerPorToken(@Param('tokenId') tokenId: string) {
    return this.svc.getEstadisticaAyerByToken(+tokenId);
  }

  // Guarda en BD AYER (nivel ad) para un tokenId específico (upsert)
  @Post('token/:tokenId/estadistica/ayer/guardar')
  guardarAyerPorToken(@Param('tokenId') tokenId: string) {
    return this.svc.guardarEstadisticaAyerByToken(+tokenId);
  }

  @Get('token/:tokenId/estadistica/rango')
  getRangoPorToken(
    @Param('tokenId') tokenId: string,
    @Query('since') since: string,
    @Query('until') until: string,
  ) {
    if (!since || !until) throw new BadRequestException('since y until son requeridos');
    return this.svc.getEstadisticaRangoByToken(+tokenId, since, until);
  }

  // Guarda rango por tokenId (upsert)
  @Post('token/:tokenId/estadistica/rango/guardar')
  guardarRangoPorToken(
    @Param('tokenId') tokenId: string,
    @Query('since') since: string,
    @Query('until') until: string,
  ) {
    if (!since || !until) throw new BadRequestException('since y until son requeridos');
    return this.svc.guardarEstadisticaRangoByToken(+tokenId, since, until);
  }
}
