import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Token } from '../tokens/entities/token.entity';
import { Plataforma } from '../plataformas/entities/plataforma.entity';
import * as crypto from 'crypto';
import { firstValueFrom } from 'rxjs';
import { EstadisticaQueryDto } from './dto/meta-insights.dto';
import { Estadistica } from '../estadisticas/entities/estadistica.entity';
import axios from 'axios';

type Query = Record<string, string | number | boolean | undefined>;
type EstadisticaRow = {
  Fecha: string;
  Campaña: string | null;
  Adset: string | null;
  Ad: string | null;
  Impressions: string;
  Clics: string;
  Costo: string;
  Leads: string;
  idToken: number;
  token: {
    idToken: number;
    IdCuenta: string | null;
    idPlataforma: number | null;
    Plataforma: string | null;
    idCliente: number | null;
    Cliente: string | null;
    idProyecto: number | null;
    Proyecto: string | null;
  };
};

@Injectable()
export class MetaService {
  private readonly baseUrl = 'https://graph.facebook.com/v20.0';

  constructor(
    private readonly http: HttpService,
    @InjectRepository(Token) private readonly tokenRepo: Repository<Token>,
    @InjectRepository(Plataforma) private readonly plataformaRepo: Repository<Plataforma>,
    @InjectRepository(Estadistica) private readonly estadisticaRepo: Repository<Estadistica>,
  ) {}

  /**
   * Busca el token de Meta (idPlataforma = 1) por Proyecto o por idToken.
   */
  private async getMetaCreds(opts: { proyectoId?: number; tokenId?: number }) {
    const where: any = {};
    if (opts.tokenId) where.idToken = opts.tokenId;

      const tokenEntity = await this.tokenRepo.findOne({
        where: opts.tokenId
        ? where
        : { proyecto: { idProyecto: opts.proyectoId }, plataforma: { idPlataforma: 1 } },
        relations: ['plataforma', 'proyecto', 'cliente'],
    });

    if (!tokenEntity) {
        throw new NotFoundException('No se encontró Token para Meta con esos criterios');
    }

    const adAccountId = tokenEntity.IdCuenta?.startsWith('act_')
        ? tokenEntity.IdCuenta
        : `act_${tokenEntity.IdCuenta}`;

    const accessToken = tokenEntity.accessToken;
    if (!accessToken) throw new BadRequestException('El accessToken está vacío en la tabla Token');

    // Para appsecret_proof (opcional)
    const plataforma = tokenEntity.plataforma?.idPlataforma
        ? await this.plataformaRepo.findOne({ where: { idPlataforma: tokenEntity.plataforma.idPlataforma } })
        : null;

    return {
        adAccountId,
        accessToken, // usar solo para Graph API
        appSecret: plataforma?.Secreto,
        tokenPublic: {
        idToken: tokenEntity.idToken,
        IdCuenta: tokenEntity.IdCuenta,
        Filtro: tokenEntity.Filtro,
        idPlataforma: tokenEntity.plataforma?.idPlataforma ?? null,
        Plataforma: tokenEntity.plataforma?.Nombre ?? null,
        idCliente: tokenEntity.cliente?.idCliente ?? null,
        Cliente: tokenEntity.cliente?.Nombre ?? null,
        idProyecto: tokenEntity.proyecto?.idProyecto ?? null,
        Proyecto: tokenEntity.proyecto?.Nombre ?? null,
        // NUNCA regreses accessToken aquí
        },
    };
    }

  private buildAppSecretProof(accessToken: string, appSecret?: string | null) {
    if (!appSecret) return undefined;
    return crypto.createHmac('sha256', appSecret).update(accessToken).digest('hex');
  }

  private async graphGet<T = any>(path: string, params: Query) {
    const url = `${this.baseUrl}/${path}`;
    const { data } = await firstValueFrom(this.http.get<T>(url, { params }));
    return data as T;
  }

  /** Lista recursos del ad account: campaigns/adsets/ads */
  async listResourcesByProject(proyectoId: number, q: { resource?: 'campaigns' | 'adsets' | 'ads'; fields?: string; limit?: string; after?: string; }) {
    const { adAccountId, accessToken, appSecret } = await this.getMetaCreds({ proyectoId });
    const appsecret_proof = this.buildAppSecretProof(accessToken, appSecret);

    const resource = q.resource || 'campaigns';
    const params: Query = {
      access_token: accessToken,
      appsecret_proof,
      fields: q.fields || 'id,name,status,updated_time',
      limit: q.limit || '100',
      after: q.after,
    };

    return this.graphGet(`${adAccountId}/${resource}`, params);
  }

  async guardarEstadisticaByProject(proyectoId: number, query: EstadisticaQueryDto) {
    const rows = await this.getEstadisticaByProject(proyectoId, query);

    // Convertir a entidades compatibles
    const entities: Partial<Estadistica>[] = rows.map((r) => ({
      Fecha: r.Fecha ? new Date(r.Fecha) : null,
      Campaña: r.Campaña ?? null,
      Adset: r.Adset ?? null,
      Ad: r.Ad ?? null,
      Impressions: r.Impressions ?? '0',
      Clics: r.Clics ?? '0',
      Costo: r.Costo ?? '0',
      Leads: r.Leads ?? '0',
      idToken: r.idToken, // clave del upsert
    }));
    console.log("Fecha: ", rows);

    // Upsert por la clave natural (requiere índice único)
    await this.estadisticaRepo.upsert(
      entities,
      ['Fecha', 'Campaña', 'Adset', 'Ad', 'idToken'],
    );

    return {
      ok: true,
      insertedOrUpdated: entities.length,
    };
  }

  /** Trae insights del ad account (o por level) */
  async insightsByProject(proyectoId: number, q: { since?: string; until?: string; fields?: string; time_increment?: string; filtering?: string; breakdowns?: string; level?: string; limit?: string; after?: string; }) {
    const { adAccountId, accessToken, appSecret } = await this.getMetaCreds({ proyectoId });
    const appsecret_proof = this.buildAppSecretProof(accessToken, appSecret);

    const params: Query = {
      access_token: accessToken,
      appsecret_proof,
      fields: q.fields || 'impressions,clicks,spend,reach',
      time_increment: q.time_increment || '1',
      since: q.since,
      until: q.until,
      breakdowns: q.breakdowns,
      level: q.level || 'account',
      filtering: q.filtering, // si mandas JSON string, la API lo acepta como string
      limit: q.limit || '100',
      after: q.after,
    };

    return this.graphGet(`${adAccountId}/insights`, params);
  }

  /** Variante por idToken directo (por si te sirve) */
  async insightsByToken(tokenId: number, q: any) {
    const { adAccountId, accessToken, appSecret } = await this.getMetaCreds({ tokenId });
    const appsecret_proof = this.buildAppSecretProof(accessToken, appSecret);
    const params: Query = { access_token: accessToken, appsecret_proof, ...q };
    return this.graphGet(`${adAccountId}/insights`, params);
  }
  async getEstadisticaByProject(
    proyectoId: number,
    query: EstadisticaQueryDto,
    ): Promise<EstadisticaRow[]> {
    const { adAccountId, accessToken, appSecret, tokenPublic } = await this.getMetaCreds({ proyectoId });
    const appsecret_proof = this.buildAppSecretProof(accessToken, appSecret);

    const fields = [
        'date_start',
        'campaign_name',
        'adset_name',
        'ad_name',
        'impressions',
        'clicks',
        'spend',
        'actions',
    ].join(',');

    const level = query.level || 'ad';

    const params: Record<string, any> = {
        access_token: accessToken,
        appsecret_proof,
        fields,
        level,
        time_increment: '1',
        time_range: JSON.stringify({
            since: query.since,   // '2025-01-01'
            until: query.until,   // '2025-01-31'
        }),
        limit: '5000',
    };

      const allRows: any[] = [];
    let page = await this.graphGet(`${adAccountId}/insights`, params);
    allRows.push(...(page.data || []));
    while (page.paging?.next) {
        const after = page.paging?.cursors?.after;
        if (!after) break;
        page = await this.graphGet(`${adAccountId}/insights`, { ...params, after });
        allRows.push(...(page.data || []));
    }

    const filtroToken = (tokenPublic as any).Filtro?.trim() || '';
    const includesStr=(query.campaignIncludes?.trim() || filtroToken || '');
    const includes = includesStr.split(',').map(s => s.trim()).filter(Boolean);

    const nameMatch = (name?: string | null) => {
        const n = (name ?? '').toLowerCase();
        if(includes.length && !includes.some(i => n.includes(i.toLowerCase()))) {
            return false; // No incluye ninguno de los términos
        }
        return true; // Coincide o no hay filtro
    }

    const getInt = (v: any) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0;
    };
    const getMoney = (v: any) => {
      const n = Number(v);
      return Number.isFinite(n) ? (Math.round(n * 100) / 100).toFixed(2) : '0.00';
    };

    const getLeads = (actions?: Array<{ action_type: string; value: string }>) => {
      if (!Array.isArray(actions)) return 0;
      const keys = new Set(['lead', 'offsite_conversion.fb_pixel_lead']);
      return actions.filter(a => keys.has(a.action_type)).reduce((s,a)=> s + getInt(a.value), 0);
    };
    const filteredRows = allRows.filter(r => nameMatch(r.campaign_name));
    return filteredRows.map((r) => ({
      Fecha: r.date_start,                          // string "YYYY-MM-DD"
      Campaña: r.campaign_name ?? null,
      Adset: r.adset_name ?? null,
      Ad: r.ad_name ?? null,
      Impressions: String(getInt(r.impressions)),
      Clics: String(getInt(r.clicks)),
      Costo: getMoney(r.spend),
      Leads: String(getLeads(r.actions)),
      idToken: tokenPublic.idToken,
      token: tokenPublic,
    }));
  }
  async getEstadisticaAyerByProject(proyectoId: number, level: 'account' | 'campaign' | 'adset' | 'ad' = 'ad') {
    // 1) Calcular fecha de ayer en formato YYYY-MM-DD
    const today = new Date();
    today.setDate(today.getDate() - 1); // ayer
    const ayer = today.toISOString().split('T')[0];

    // 2) Traer credenciales y token
    //await this.refreshAccessTokenByTokenId(proyectoId);
    const { adAccountId, accessToken, appSecret, tokenPublic } = await this.getMetaCreds({ proyectoId });
    const appsecret_proof = this.buildAppSecretProof(accessToken, appSecret);

    // 3) Filtro del token (opcional)
    const filtroToken = tokenPublic.Filtro?.trim() || '';

    // 4) Parametros para API de Meta (solo ayer)
    const params: Record<string, any> = {
      access_token: accessToken,
      appsecret_proof,
      fields: [
        'date_start',
        'campaign_name',
        'adset_name',
        'ad_name',
        'impressions',
        'clicks',
        'spend',
        'actions'
      ].join(','),
      level,
      time_increment: '1',
      time_range: JSON.stringify({ since: ayer, until: ayer }),
    };

    // 5) Primera página
    let page = await this.graphGet(`${adAccountId}/insights`, params);
    let allRows: any[] = [...(page.data || [])];

    // 6) Paginación
    while (page.paging?.next) {
      const after = page.paging?.cursors?.after;
      if (!after) break;
      page = await this.graphGet(`${adAccountId}/insights`, { ...params, after });
      allRows.push(...(page.data || []));
    }

    // 7) Filtrar por token si aplica
    if (filtroToken) {
      allRows = allRows.filter(r => (r.campaign_name || '').toLowerCase().includes(filtroToken.toLowerCase()));
    }

    // 8) Mapear a tu estructura de estadística
    const mapped = allRows.map((r) => ({
      Fecha: r.date_start,
      Campaña: r.campaign_name ?? null,
      Adset: r.adset_name ?? null,
      Ad: r.ad_name ?? null,
      Impressions: String(r.impressions ?? '0'),
      Clics: String(r.clicks ?? '0'),
      Costo: String(r.spend ?? '0'),
      Leads: String(this.getLeads(r.actions)),
      idToken: tokenPublic.idToken,
      token: tokenPublic,
    }));

    return mapped;
  }
  private getLeads(actions?: any[]): number {
    if (!actions || !Array.isArray(actions)) return 0;
    const leadAction = actions.find(a => a.action_type === 'lead');
    return leadAction ? Number(leadAction.value) || 0 : 0;
  }

  async guardarEstadisticaAyerByProject(
    proyectoId: number,
    level: 'account' | 'campaign' | 'adset' | 'ad' = 'ad',
  ) {
    const rows = await this.getEstadisticaAyerByProject(proyectoId, level);

    // construir entidades compatibles con tu tabla
    const entities = rows.map(r => ({
      // importante: fijo la hora a 00:00:00Z para que coincida con la clave única por fecha
      Fecha: r.Fecha ? new Date(`${r.Fecha}T00:00:00Z`) : null,
      Campaña: r.Campaña ?? null,
      Adset: r.Adset ?? null,
      Ad: r.Ad ?? null,
      Impressions: String(r.Impressions ?? '0'),
      Clics: String(r.Clics ?? '0'),
      Leads: String(r.Leads ?? '0'),
      Costo: String(r.Costo ?? '0'),              // decimal como string
      idToken: r.idToken,
    }));
    console.log(entities);

    await this.estadisticaRepo.upsert(
      entities,
      ['Fecha', 'Campaña', 'Adset', 'Ad', 'idToken'],
    );

    return { ok: true, insertedOrUpdated: entities.length };
  }
  async refreshAccessTokenByTokenId(idToken: number | string): Promise<string> {
    const token = await this.tokenRepo.findOne({
      where: { idToken } as any,
      relations: ['plataforma', 'proyecto'],
    });
    if (!token) throw new BadRequestException(`Token META ${idToken} no encontrado`);
    if (token.plataforma?.idPlataforma !== 1) {
      throw new BadRequestException(`Token ${idToken} no es de META`);
    }

    // Ajusta si usas otro flujo. Aquí un exchange típico:
    const res = await axios.get('https://graph.facebook.com/v19.0/oauth/access_token', {
      params: {
        grant_type: 'fb_exchange_token',
        client_id: process.env.META_APP_ID,
        client_secret: process.env.META_APP_SECRET,
        fb_exchange_token: token.refreshToken ?? token.accessToken,
      },
    });

    token.accessToken = res.data?.access_token ?? token.accessToken;
    await this.tokenRepo.save(token);

    return token.accessToken;
  }
}
