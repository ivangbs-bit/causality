import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Equal, Not, IsNull } from 'typeorm';
import { Token } from '../tokens/entities/token.entity';
import { TikTokService } from './tiktok.service';

@Injectable()
export class TikTokCronService {
  private readonly logger = new Logger(TikTokCronService.name);

  constructor(
    @InjectRepository(Token) private readonly tokenRepo: Repository<Token>,
    private readonly svc: TikTokService,
  ) {}

  // Todos los días a las 12:00 pm (hora del servidor)
  @Cron('0 5 12 * * *')
async runDailyYdayAdInsights() {
  this.logger.log('Cron TikTok: guardando AYER (nivel ad)…');
  const tokens = await this.tokenRepo.find({
    where: { plataforma: { idPlataforma: 2 } },
    select: ['idToken', 'IdCuenta', 'Filtro'],
    relations: ['proyecto', 'plataforma'],
  });

  let ok = 0, errors = 0;
  for (const t of tokens) {
    try {
      const res = await this.svc.guardarEstadisticaAyerByToken(t.idToken);
      this.logger.log(`Token ${t.idToken} → ${res.insertedOrUpdated} filas`);
      ok++;
    } catch (err: any) {
      this.logger.error(`Token ${t.idToken} error: ${err?.message || err}`);
      errors++;
      // pequeña pausa para aliviar ráfaga si falló por QPS
      await new Promise(r => setTimeout(r, 300));
    }
  }
  this.logger.log(`Cron TikTok terminado. OK: ${ok}, Errors: ${errors}`);
}
}
