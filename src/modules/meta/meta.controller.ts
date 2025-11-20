import { Controller, Get, Param, Query, Post } from '@nestjs/common';
import { MetaService } from './meta.service';
import { MetaInsightsDto, MetaListDto } from './dto/meta-insights.dto';
import { EstadisticaQueryDto } from './dto/meta-insights.dto';

@Controller('meta')
export class MetaController {
  constructor(private readonly metaService: MetaService) {}

  // GET /meta/:proyectoId/campaigns|adsets|ads
  @Get(':proyectoId/list')
  list(
    @Param('proyectoId') proyectoId: string,
    @Query() q: MetaListDto,
  ) {
    return this.metaService.listResourcesByProject(+proyectoId, q);
  }

  // GET /meta/:proyectoId/insights
  @Get(':proyectoId/insights')
  insights(
    @Param('proyectoId') proyectoId: string,
    @Query() q: MetaInsightsDto,
  ) {
    return this.metaService.insightsByProject(+proyectoId, q);
  }
  @Get(':proyectoId/estadistica')
  async estadistica(
    @Param('proyectoId') proyectoId: string,
    @Query() q: EstadisticaQueryDto,
  ) {
    return this.metaService.getEstadisticaByProject(+proyectoId, q);
  }

  @Post(':proyectoId/estadistica/guardar')
  async guardar(
    @Param('proyectoId') proyectoId: string,
    @Query() q: EstadisticaQueryDto,
  ) {
    return this.metaService.guardarEstadisticaByProject(+proyectoId, q);
  }
  @Get(':proyectoId/estadistica/ayer')
  getAyer(@Param('proyectoId') proyectoId: number) {
    return this.metaService.getEstadisticaAyerByProject(proyectoId);
  }
  @Post(':proyectoId/estadistica/ayer/guardar')
  guardarAyer(@Param('proyectoId') proyectoId: string) {
    return this.metaService.guardarEstadisticaAyerByProject(+proyectoId, 'ad');
  }
}
