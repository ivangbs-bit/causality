import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { TokensService } from '../tokens/tokens.service';

@Injectable()
export class RefreshToken {
  private tokenUrl = 'https://oauth2.googleapis.com/token';

  constructor(
    private readonly httpService: HttpService,
    private readonly tokenRepo: TokensService
  ) {}

  async getFreshAccessToken(idToken: number) {
    const tokenData = await this.tokenRepo.getGoogleAdsToken(idToken);
    if (!tokenData) throw new Error(`No se encontró token para Google Ads con id ${idToken}`);

    // Ojo: aquí el client_id y client_secret están en tokenData.plataforma
    const payload = new URLSearchParams({
        client_id: tokenData.plataforma.App_ID ?? '',
        client_secret: tokenData.plataforma.Secreto ?? '',
        refresh_token: tokenData.refreshToken ?? '',
        grant_type: 'refresh_token',
    });

    const { data } = await firstValueFrom(
      this.httpService.post<any>(
        'https://oauth2.googleapis.com/token',
        payload.toString(),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      )
    );

    await this.tokenRepo.updateGoogleAccessToken(idToken, data.access_token);

    return data.access_token;
  }
}

