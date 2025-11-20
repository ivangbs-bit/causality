import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { GoogleAdsApi } from 'google-ads-api';
import { GetGoogleAdsStatsDto } from './dto/get-stats.dto';
import { TokensService } from '../tokens/tokens.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Estadistica } from '../estadisticas/entities/estadistica.entity';
import { Repository } from 'typeorm';
import { Token } from '../tokens/entities/token.entity';

type Row = Record<string, any>;

@Injectable()
export class GoogleService {
  constructor(
    private readonly tokensService: TokensService,
    @InjectRepository(Estadistica) private readonly estRepo: Repository<Estadistica>,
    @InjectRepository(Token) private readonly tokenRepo: Repository<Token>
  ) {}

  /** Carga credenciales desde tu DB mediante TokensService. Ajusta los nombres si en tu esquema difieren. */
  private async loadCreds(idToken: number) {
    // Suponiendo que guardas un registro por proveedor y cuenta
    // Cambia 'google' por el nombre que uses en tu tabla.
    const token = await this.tokensService.getGoogleAdsToken(idToken);
    if (!token) throw new UnauthorizedException('No hay credenciales de Google Ads para esta cuenta.');

    // client_id / client_secret salen de Plataforma (appId/secreto)
    const plataforma: any = token.plataforma || {};
    const clientId = plataforma.appId ?? plataforma.App_ID;
    const clientSecret = plataforma.secreto ?? plataforma.Secreto;

    // Estructura esperada. Ajusta a tu payload real.
     if (!clientId || !clientSecret || !token.refreshToken) {
      throw new UnauthorizedException('Credenciales incompletas en Tokens/Plataforma para Google Ads');
    }

    // Developer token: usa env si no lo guardas en BD
    const developerToken = token.developerToken;
    if (!developerToken) {
      throw new UnauthorizedException('Falta developerToken en el registro Token');
    }

    // Lee IDCuenta y quítale guiones y basura
  const customerId = (token.IdCuenta ?? '').replace(/\D/g, '');
  if (!customerId) {
    throw new UnauthorizedException('Falta IDCuenta (customerId) en Token');
  }
  if (customerId.length !== 10) {
    throw new BadRequestException(`customerId inválido: "${token.IdCuenta}"`);
  }
  console.log("Id Custormer:", customerId);

  const filtro = (token as any).Filtro
    ? String((token as any).Filtro).trim()
    : undefined;

    return {
      developerToken: token.developerToken!, // ← ya lo tienes en la entidad
      clientId,
      clientSecret,
      refreshToken: token.refreshToken,
      customerId: customerId,
      loginCustomerId: token.MCC,
      filtro
    };
  }

  private getClient(devToken: string, clientId: string, clientSecret: string) {
    return new GoogleAdsApi({
      developer_token: devToken,
      client_id: clientId,
      client_secret: clientSecret,
    });
  }

  private buildQuery(dto: GetGoogleAdsStatsDto,filtro?: string): string {
    const { from, to, level, campaignStatus } = dto;

    const hasFiltro = !!filtro && filtro.trim().length > 0;
    const filtroEsc = hasFiltro ? filtro!.replace(/'/g, "''") : undefined;
    const filtroClause = hasFiltro ? `AND campaign.name LIKE '%${filtroEsc}%'` : '';


    const common = `
      metrics.impressions,
      metrics.clicks,
      metrics.ctr,
      metrics.average_cpc,
      metrics.cost_micros,
      metrics.conversions,
      segments.date
    `;

    const statusClause = campaignStatus
      ? `AND campaign.status = ${campaignStatus}`
      : 'AND campaign.status IN (ENABLED, PAUSED)';

    switch (level) {
      case 'campaign':
        return `
          SELECT
            campaign.id,
            campaign.name,
            ${common}
          FROM campaign
          WHERE segments.date BETWEEN '${from}' AND '${to}'
          ${statusClause}
          ${filtroClause}
          ORDER BY segments.date ASC
        `;
      case 'ad_group':
        return `
          SELECT
            campaign.id,
            campaign.name,
            ad_group.id,
            ad_group.name,
            ${common}
          FROM ad_group
          WHERE segments.date BETWEEN '${from}' AND '${to}'
          ${statusClause}
          ${filtroClause}
          ORDER BY segments.date ASC
        `;
      case 'ad':
        return `
          SELECT
            campaign.id,
            campaign.name,
            ad_group.id,
            ad_group.name,
            ad_group_ad.ad.id,
            ad_group_ad.ad.name,
            ${common}
          FROM ad_group_ad
          WHERE segments.date BETWEEN '${from}' AND '${to}'
          ${statusClause}
          ${filtroClause}
          ORDER BY segments.date ASC
        `;
      case 'keyword':
        return `
          SELECT
            campaign.id,
            campaign.name,
            ad_group.id,
            ad_group.name,
            ad_group_criterion.criterion_id,
            ad_group_criterion.keyword.text,
            ${common}
          FROM keyword_view
          WHERE segments.date BETWEEN '${from}' AND '${to}'
          ${statusClause}
          ${filtroClause}
          ORDER BY segments.date ASC
        `;
      default:
        throw new BadRequestException('Nivel inválido');
    }
  }

  private applyFiltroLocal(rows: any[], filtro?: string) {
    if (!filtro) return rows;
    const needle = filtro.toLowerCase();
    return rows.filter(r => String(r.campaignName ?? '').toLowerCase().includes(needle));
  }
  

  private normalize(rows: Row[]) {
    return rows.map(r => {
      const costMicros =
        r.metrics?.cost_micros ??
        r.metrics?.costMicros ??
        0;

      return {
        date: r.segments?.date,
        campaignId: r.campaign?.id,
        campaignName: r.campaign?.name,
        adGroupId: r.ad_group?.id ?? r.adGroup?.id,
        adGroupName: r.ad_group?.name ?? r.adGroup?.name,
        adId: r.ad_group_ad?.ad?.id ?? r.adGroupAd?.ad?.id,
        adName: r.ad_group_ad?.ad?.name ?? r.adGroupAd?.ad?.name,
        keywordId: r.ad_group_criterion?.criterion_id ?? r.adGroupCriterion?.criterionId,
        keyword: r.ad_group_criterion?.keyword?.text ?? r.adGroupCriterion?.keyword?.text,
        impressions: Number(r.metrics?.impressions ?? 0),
        clicks: Number(r.metrics?.clicks ?? 0),
        ctr: Number(r.metrics?.ctr ?? 0),
        averageCpc: Number(r.metrics?.average_cpc ?? r.metrics?.averageCpc ?? 0),
        conversions: Number(r.metrics?.conversions ?? 0),
        spend: Number(costMicros) / 1_000_000, // moneda de la cuenta
      };
    });
  }

  async getStatsByAccount(accountId: string, dto: GetGoogleAdsStatsDto) {
    // ✔ corrige: convertir a number, ese param es el idToken
    const idToken = Number(accountId);
    if (!Number.isFinite(idToken)) {
      throw new BadRequestException('accountId debe ser numérico (idToken)');
    }

    const { developerToken, clientId, clientSecret, refreshToken, customerId, loginCustomerId, filtro } = await this.loadCreds(idToken);
    const client = this.getClient(developerToken, clientId, clientSecret);

    const customer = client.Customer({
      customer_id: customerId,          // viene en el DTO
      login_customer_id: loginCustomerId!, // opcional
      refresh_token: refreshToken,
    });

    const query = this.buildQuery(dto, filtro);
    const rows: Row[] = await customer.query(query);
    
    const normalized = this.normalize(rows);
    // Guardar en BD
    const entities = this.mapToEstadisticaEntities(idToken, normalized, dto.level);
    // Si tu DB es MySQL/MariaDB, puedes usar upsert con “conflict paths”
    try {
      await this.estRepo.upsert(
        entities,
        {
          conflictPaths: ['Fecha', 'Campaña','Adset','Ad','idToken'],
          skipUpdateIfNoValuesChanged: true,
        }
      );
    } catch {
      // Fallback si tu versión/DB no soporta upsert
      await this.estRepo.save(entities, { chunk: 500 });
    }

    return normalized;
  }
  private mapToEstadisticaEntities(idToken: number, rows: any[], level: string) {
    // Ajusta los nombres si tu entidad usa otros (fecha vs date, costo vs spend, etc.)
    return rows.map((r) => this.estRepo.create({
      Fecha: r.date ? new Date(`${r.date}T00:00:00Z`) : null,
      Campaña: r.campaignName ?? null,
      Adset: r.adGroupName ?? null,
      Ad: r.adName ?? null,
      Impressions: String(r.impressions ?? '0'),
      Clics: String(r.clics ?? '0'),
      Leads: String(r.conversions ?? '0'),
      Costo: String(r.spend ?? '0'),
      idToken: idToken,
    }));
  }

  private getYesterdayYYYYMMDD(): string {
  // Si quieres estricta zona horaria de la cuenta, cámbialo por el tz del customer.
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

async getYesterdayStatsByAccount(accountId: string, dto: { level: any; campaignStatus?: any }) {
  const y = this.getYesterdayYYYYMMDD();
  // Reutilizamos tu flujo normal sin pedir fechas al cliente
  const fullDto = {
    from: y,
    to: y,
    level: dto.level,
    campaignStatus: dto.campaignStatus,
    // no pasamos customerId porque ya lo tomas del Token
  } as unknown as GetGoogleAdsStatsDto;

  return this.getStatsByAccount(accountId, fullDto);
}

// 🔥 Nuevo: fan-out por plataforma = 3
  async syncYesterdayForPlataformaGoogle(
    level: 'campaign' | 'ad_group' | 'ad' | 'keyword' = 'campaign',
    campaignStatus: 'ENABLED' | 'PAUSED' | 'REMOVED' = 'ENABLED',
    plataformaId = 3,
  ) {
    const ids = await this.tokensService.findActiveIdsByPlataforma(plataformaId);
    if (!ids.length) return { processed: 0, ok: 0, fail: 0 };

    let ok = 0, fail = 0;
    for (const idToken of ids) {
      try {
        await this.getYesterdayStatsByAccount(String(idToken), { level, campaignStatus });
        ok++;
      } catch (e: any) {
        fail++;
        console.warn(`Google Ads FAIL idToken=${idToken}: ${e?.message || e}`);
      }
    }
    return { processed: ids.length, ok, fail };
  }
}
