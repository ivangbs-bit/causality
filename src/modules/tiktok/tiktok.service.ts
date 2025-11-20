import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { Token } from '../tokens/entities/token.entity';
import { Plataforma } from '../plataformas/entities/plataforma.entity';
import { Estadistica } from '../estadisticas/entities/estadistica.entity';

@Injectable()
export class TikTokService {
  private readonly base = 'https://business-api.tiktok.com/open_api';

  constructor(
    private readonly http: HttpService,
    @InjectRepository(Token) private readonly tokenRepo: Repository<Token>,
    @InjectRepository(Plataforma) private readonly plataformaRepo: Repository<Plataforma>, // por si la usas después
    @InjectRepository(Estadistica) private readonly estadisticaRepo: Repository<Estadistica>,
  ) {}

  // ===== Helpers =====
  private toInt(v: any) { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0; }
  private toMoney(v: any) { const n = Number(v); return Number.isFinite(n) ? (Math.round(n*100)/100).toFixed(2) : '0.00'; }
  private toDateUTC(yyyyMmDd?: string): Date | null {
    if (!yyyyMmDd) return null;
    const [y,m,d] = yyyyMmDd.split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(Date.UTC(y, m-1, d, 0, 0, 0));
  }
  private getAyerISO(): string {
    const now = new Date();
    now.setDate(now.getDate() - 1);
    return now.toISOString().slice(0,10);
  }
  private norm(s?: string) {
    return (s ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''); // quita acentos
  }
  private parsePatterns(csv?: string) {
    return (csv ?? '')
      .split(',')
      .map(s => this.norm(s.trim()))
      .filter(Boolean);
  }
  private matchAnyField(row: any, patterns: string[]): boolean {
    if (!patterns.length) return true; // sin filtros → pasa todo
    const m = row?.metrics ?? row ?? {};
    const fields = [
      this.norm(m.campaign_name),
      this.norm(m.adgroup_name),
      this.norm(m.ad_name),
    ];
    return patterns.some(p => fields.some(f => f.includes(p)));
  }

  // ===== Credenciales por tokenId (forzando traer accessToken aunque tenga select:false) =====
  private async getTikTokCreds(tokenId: number) {
    const token = await this.tokenRepo
      .createQueryBuilder('tok')
      .leftJoinAndSelect('tok.plataforma', 'plataforma')
      .leftJoinAndSelect('tok.proyecto',  'proyecto')
      .leftJoinAndSelect('tok.cliente',   'cliente')
      .addSelect('tok.accessToken') // <- importantísimo si en entity está select:false
      .where('tok.idToken = :tid', { tid: tokenId })
      .andWhere('tok.idPlataforma = :plat', { plat: 2 }) // 2 = TikTok
      .getOne();

    if (!token) throw new NotFoundException(`No se encontró Token TikTok id=${tokenId}`);
    if (!token.IdCuenta) throw new BadRequestException('IdCuenta vacío para TikTok');
    if (!token.accessToken || token.accessToken.trim() === '') {
      throw new BadRequestException(`accessToken vacío para TikTok (idToken=${token.idToken})`);
    }
    console.log(token.accessToken);

    return {
      advertiserId: token.IdCuenta,
      accessToken: token.accessToken,
      tokenPublic: {
        idToken: token.idToken,
        IdCuenta: token.IdCuenta,
        Filtro: (token as any).Filtro ?? null, // tu campo para separar campañas
        idPlataforma: token.plataforma?.idPlataforma ?? null,
        Plataforma: token.plataforma?.Nombre ?? null,
        idCliente: token.cliente?.idCliente ?? null,
        Cliente: token.cliente?.Nombre ?? null,
        idProyecto: token.proyecto?.idProyecto ?? null,
        Proyecto: token.proyecto?.Nombre ?? null,
      },
    };
  }

  // ===== Llamada reporte integrado =====
  private async reportIntegratedGet(params: Record<string, any>, accessToken: string) {
    const url = `${this.base}/v1.3/report/integrated/get/`;
  return this.tiktokRequest(async () => {
    const { data } = await firstValueFrom(
      this.http.get(url, {
        params,
        headers: { 'Access-Token': accessToken },
      }),
    );
    if (data?.code !== 0) {
      // TikTok también puede enviar mensaje de QPS aquí
      throw new BadRequestException(`TikTok report error: ${data?.message || data?.code}`);
    }
    return data;
  });
  }

  // ===== AYER (nivel AD) por tokenId =====
  async getEstadisticaAyerByToken(tokenId: number) {
    const { advertiserId, accessToken, tokenPublic } = await this.getTikTokCreds(tokenId);
    const ayer = this.getAyerISO();

    const params = {
      advertiser_id: advertiserId,
      report_type: 'BASIC',          // suele funcionar con integrated report
      data_level: 'AUCTION_AD',      // nivel anuncio
      dimensions: JSON.stringify(["ad_id", "stat_time_day"]),
      metrics: JSON.stringify(["campaign_name","adgroup_name","ad_name","spend", "impressions", "clicks", "conversion"]), // ajusta 'form_submit' si tu métrica de leads es otra
      start_date: ayer,
      end_date: ayer,
      page_size: 1000,
    };

    // Primera página
    const first = await this.reportIntegratedGet(params, accessToken);
    if (first.code !== 0) throw new BadRequestException(`TikTok report error: ${first.message || first.code}`);
    let list: any[] = first.data?.list || [];
    let pageInfo = first.data?.page_info;

    // Paginación
    while (pageInfo?.has_next_page) {
      const next = await this.reportIntegratedGet({ ...params, page: (pageInfo.page || 1) + 1 }, accessToken);
      if (next.code !== 0) break;
      list = list.concat(next.data?.list || []);
      pageInfo = next.data?.page_info;
    }

    // Filtro por Token.Filtro (en campaign_name)
    const includePatterns = this.parsePatterns((tokenPublic as any).Filtro);
    if (includePatterns.length) {
      list = list.filter(r => this.matchAnyField(r, includePatterns));
    }
    //console.log(filtro);
    console.log(list);

    // Map a tu esquema
    return list.map((r) => ({
      Fecha: ayer,
      Campaña: r.metrics.campaign_name ?? null,
      Adset: r.metrics.adgroup_name ?? null,
      Ad: r.metrics.ad_name ?? null,
      Impressions: String(this.toInt(r.metrics.impressions)),
      Clics: String(this.toInt(r.metrics.clicks)),
      Costo: this.toMoney(r.metrics.spend),
      Leads: String(this.toInt(r.metrics.conversion)), // ajusta si tu cuenta reporta otra métrica de lead
      idToken: (tokenPublic as any).idToken,
      token: tokenPublic,
    }));
  }

  // ===== Guardar AYER (upsert) por tokenId =====
  async guardarEstadisticaAyerByToken(tokenId: number) {
    const rows = await this.getEstadisticaAyerByToken(tokenId);
    const entities = rows.map((r) => ({
      Fecha: this.toDateUTC(r.Fecha),
      Campaña: r.Campaña,
      Adset: r.Adset,
      Ad: r.Ad,
      Impressions: String(r.Impressions),
      Clics: String(r.Clics),
      Leads: String(r.Leads),
      Costo: r.Costo, // decimal string
      idToken: r.idToken,
    }));

    await this.estadisticaRepo.upsert(
      entities,
      ['Fecha', 'Campaña', 'Adset', 'Ad', 'idToken'],
    );

    return { ok: true, insertedOrUpdated: entities.length };
  }
  private rateChain = Promise.resolve(); // cadena para serializar con espaciamiento
private async withRateLimit<T>(fn: () => Promise<T>): Promise<T> {
  // encadena para asegurar separación entre requests
  this.rateChain = this.rateChain.then(() => new Promise(res => setTimeout(res, 120))); // ~8 QPS
  await this.rateChain;
  return fn();
}

private async tiktokRequest<T>(doCall: () => Promise<T>, attempt = 1): Promise<T> {
  try {
    return await this.withRateLimit(doCall);
  } catch (e: any) {
    const msg = e?.response?.data?.message || e?.message || '';
    const isQps = /QPS limit/i.test(msg) || e?.response?.status === 429;
    if (isQps && attempt < 4) {
      // backoff exponencial con jitter: 300ms, 600ms, 1200ms aprox.
      const base = 300 * Math.pow(2, attempt - 1);
      const jitter = Math.floor(Math.random() * 150);
      await new Promise(r => setTimeout(r, base + jitter));
      return this.tiktokRequest(doCall, attempt + 1);
    }
    throw e;
  }
}

// Valida 'YYYY-MM-DD'
private isISODate(d?: string) {
  return !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
}

/** Trae estadísticas por rango [since, until] (incluyente), nivel AD */
async getEstadisticaRangoByToken(
  tokenId: number,
  since: string,
  until: string,
) {
  if (!this.isISODate(since) || !this.isISODate(until)) {
    throw new BadRequestException('since/until deben ser YYYY-MM-DD');
  }

  const { advertiserId, accessToken, tokenPublic } = await this.getTikTokCreds(tokenId);

  const params = {
    advertiser_id: advertiserId,
    report_type: 'BASIC',
    data_level: 'AUCTION_AD',
    time_granularity: 'DAY',
    // GET con arrays stringify (igual que ayer)
    dimensions: JSON.stringify(['ad_id', 'stat_time_day']),
    metrics: JSON.stringify([
      'campaign_name',
      'adgroup_name',
      'ad_name',
      'spend',
      'impressions',
      'clicks',
      'conversion', // cámbialo si tu métrica de leads es otra
    ]),
    start_date: since,
    end_date: until,
    page_size: 1000,
  };

  // Primera página
  const first = await this.reportIntegratedGet(params, accessToken);
  if (first.code !== 0) {
    throw new BadRequestException(`TikTok report error: ${first.message || first.code}`);
  }

  let list: any[] = first.data?.list || [];
  let pageInfo = first.data?.page_info;

  // Paginación
  while (pageInfo?.has_next_page) {
    const next = await this.reportIntegratedGet(
      { ...params, page: (pageInfo.page || 1) + 1 },
      accessToken,
    );
    if (next.code !== 0) break;
    list = list.concat(next.data?.list || []);
    pageInfo = next.data?.page_info;
  }

  // Filtro multi‑campo usando Token.Filtro (csv)
  const includePatterns = this.parsePatterns((tokenPublic as any).Filtro);
  if (includePatterns.length) {
    list = list.filter(r => this.matchAnyField(r, includePatterns));
  }

  // Mapeo a tu esquema (lee de metrics/dimensions)
  const rows = list.map((r) => {
    const m = r?.metrics ?? {};
    const d = r?.dimensions ?? {};
    const fecha = (d.stat_time_day as string | undefined)?.slice(0, 10) || since;
    return {
      Fecha: fecha,
      Campaña: m.campaign_name ?? null,
      Adset: m.adgroup_name ?? null,
      Ad: m.ad_name ?? null,
      Impressions: String(this.toInt(m.impressions)),
      Clics: String(this.toInt(m.clicks)),
      Costo: this.toMoney(m.spend),
      Leads: String(this.toInt(m.conversion)),
      idToken: (tokenPublic as any).idToken,
      token: tokenPublic,
    };
  });

  return rows;
}

/** Guarda estadísticas por rango [since, until] con upsert */
async guardarEstadisticaRangoByToken(
  tokenId: number,
  since: string,
  until: string,
) {
  const rows = await this.getEstadisticaRangoByToken(tokenId, since, until);

  const entities = rows.map((r) => ({
    Fecha: this.toDateUTC(r.Fecha),
    Campaña: r.Campaña,
    Adset: r.Adset,
    Ad: r.Ad,
    Impressions: String(r.Impressions),
    Clics: String(r.Clics),
    Leads: String(r.Leads),
    Costo: r.Costo, // decimal string
    idToken: r.idToken,
  }));

  await this.estadisticaRepo.upsert(
    entities,
    ['Fecha', 'Campaña', 'Adset', 'Ad', 'idToken'],
  );

  return { ok: true, insertedOrUpdated: entities.length, since, until };
}


}
