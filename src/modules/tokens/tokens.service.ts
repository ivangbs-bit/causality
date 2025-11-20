import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateTokenDto } from './dto/create-token.dto';
import { UpdateTokenDto } from './dto/update-token.dto';
import { Token } from './entities/token.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeepPartial } from 'typeorm';

@Injectable()
export class TokensService {
  constructor(
    @InjectRepository(Token)
    private readonly repo: Repository<Token>,
  ) {}

  // Crea registro (ajusta según tu DTO real)
  async create(createTokenDto: CreateTokenDto): Promise<Token> {
    const token = this.repo.create(createTokenDto as DeepPartial<Token>);
    return this.repo.save(token);
  }

  // Lista con relaciones útiles
  async findAll(): Promise<Token[]> {
    return this.repo.find({
      relations: ['cliente', 'plataforma', 'proyecto', 'estadisticas'],
      order: { idToken: 'ASC' },
    });
  }

  // Trae uno por idToken con plataforma incluida
  async findOne(idToken: number): Promise<Token> {
    const token = await this.repo.findOne({
      where: { idToken },
      relations: ['plataforma', 'cliente', 'proyecto'],
    });
    if (!token) {
      throw new NotFoundException(`Token con id ${idToken} no encontrado`);
    }
    return token;
  }

  // Update genérico por idToken
  async update(idToken: number, updateTokenDto: UpdateTokenDto): Promise<Token> {
    const token = await this.findOne(idToken);
    Object.assign(token, updateTokenDto);
    return this.repo.save(token);
  }

  // Borrado por idToken
  async remove(idToken: number): Promise<void> {
    const token = await this.findOne(idToken);
    await this.repo.remove(token);
  }

  /**
   * === Helpers específicos para Google Ads ===
   * Suposiciones de campos:
   * - Token.refreshToken: string | null
   * - Token.accessToken: string | null
   * - Token.accessTokenExpira: Date | null
   * - Plataforma.appId (client_id) y Plataforma.secreto (client_secret)
   * Ajusta los nombres si en tus entidades se llaman distinto (ej. App_ID, Secreto).
   */

  // Devuelve el token listo para refrescar (con plataforma cargada)
  async getGoogleAdsToken(idToken: number): Promise<Token> {
    const token = await this.repo.findOne({
      where: { idToken },
      relations: ['plataforma'],
    });
    if (!token) {
      throw new NotFoundException(`Token Google Ads con id ${idToken} no encontrado`);
    }
    // Validaciones mínimas para evitar nulls fastidiosos en el flujo de refresh
    const appId = (token.plataforma as any)?.appId ?? (token.plataforma as any)?.App_ID ?? null;
    const secreto = (token.plataforma as any)?.secreto ?? (token.plataforma as any)?.Secreto ?? null;
    if (!appId || !secreto) {
      throw new NotFoundException(`Plataforma sin client_id/client_secret para idToken ${idToken}`);
    }
    if (!token.refreshToken) {
      throw new NotFoundException(`No hay refresh_token almacenado para idToken ${idToken}`);
    }
    return token;
  }

  // Persiste el nuevo access token y expiración (en segundos desde ahora)
  async updateGoogleAccessToken(
    idToken: number,
    accessToken: string
  ): Promise<void> {
    const token = await this.findOne(idToken);
    token.accessToken = accessToken;

    await this.repo.update(
    { idToken },
    {
      accessToken
    } as any
  );
  }
  async findActiveIdsByPlataforma(idPlataforma: number): Promise<number[]> {
    const tokens = await this.repo.find({
      where: { plataforma: { idPlataforma } as any },
      relations: ['plataforma'],
      select: ['idToken'],
    });
    return tokens.map(t => t.idToken);
  }
}
