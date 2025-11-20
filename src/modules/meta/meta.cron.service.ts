import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Equal, IsNull, Repository } from 'typeorm';
import { Token } from '../tokens/entities/token.entity';
import { MetaService } from './meta.service';

@Injectable()
export class MetaCronService {
  private readonly logger = new Logger(MetaCronService.name);

  constructor(
    @InjectRepository(Token) private readonly tokenRepo: Repository<Token>,
    private readonly metaService: MetaService,
  ) {}

  // Corre todos los días (ajusta tu CRON, dejo el tuyo)
  @Cron('0 26 12 * * *')
  async runDailyYdayAdInsights() {
    this.logger.log('Iniciando cron: guardar métricas de AYER (nivel ad) para Meta…');

    // 1) Tokens de META con proyecto: idPlataforma = 1
    const tokens = await this.tokenRepo.find({
      where: { plataforma: { idPlataforma: 1 } },
      relations: ['proyecto', 'plataforma'],
      select: ['idToken', 'IdCuenta', 'Filtro'], // mantenemos tu select
    });

    // 2) Dedupe por proyecto
    const uniqueByProyecto = new Map<number, Token>();
    for (const t of tokens) {
      const pid = t.proyecto?.idProyecto;
      if (!pid) continue;
      if (!uniqueByProyecto.has(pid)) uniqueByProyecto.set(pid, t);
    }

    // 3) Trabajos por proyecto
    const trabajos = Array.from(uniqueByProyecto.values()).map(async (t) => {
      const pid = t.proyecto!.idProyecto;

      if (!t.IdCuenta) {
        this.logger.warn(`Saltando token ${t.idToken}: IdCuenta vacío/null`);
        return { proyectoId: pid, status: 'skipped-no-account' as const };
      }

      // Si la cuenta está compartida y este token no tiene Filtro, saltar
      const countSameAccount = await this.tokenRepo.count({
        where: { IdCuenta: Equal(t.IdCuenta), plataforma: { idPlataforma: 1 } },
      });
      if (countSameAccount > 1 && !t.Filtro) {
        this.logger.warn(
          `Saltando proyecto ${pid} (Token ${t.idToken}) — cuenta ${t.IdCuenta} compartida y sin Filtro.`,
        );
        return { proyectoId: pid, status: 'skipped-no-filter' as const };
      }

      try {
        // 3.a) REFRESH y guardar en BD
        //await this.metaService.refreshAccessTokenByTokenId(t.idToken);

        // 3.b) Ahora sí, métricas
        const res = await this.metaService.guardarEstadisticaAyerByProject(pid, 'ad');

        this.logger.log(
          `Proyecto ${pid} (Token ${t.idToken}) → guardadas/actualizadas: ${res.insertedOrUpdated}`,
        );
        return { proyectoId: pid, status: 'ok' as const, count: res.insertedOrUpdated };
      } catch (err: any) {
        this.logger.error(
          `Error en proyecto ${pid} (Token ${t.idToken}): ${err?.message || err}`,
        );
        return { proyectoId: pid, status: 'error' as const, error: err?.message || String(err) };
      }
    });

    const results = await Promise.allSettled(trabajos);

    const ok = results.filter(r => r.status === 'fulfilled' && (r.value as any)?.status === 'ok').length;
    const skipped = results.filter(r => r.status === 'fulfilled' && (r.value as any)?.status?.startsWith('skipped')).length;
    const errors = results.filter(r => r.status === 'fulfilled' && (r.value as any)?.status === 'error').length
                + results.filter(r => r.status === 'rejected').length;

    this.logger.log(`Cron terminado. OK: ${ok}, Skipped: ${skipped}, Errors: ${errors}`);
  }
}