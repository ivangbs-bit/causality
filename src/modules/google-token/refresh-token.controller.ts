import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { RefreshToken } from './refresh-token.service';

@Controller('google-ads')
export class GoogleTokenController {
  constructor(private readonly googleAdsAuth: RefreshToken) {}

  // GET /google-ads/refresh/:idToken
  // Renueva SIEMPRE el access_token usando el refresh_token del registro indicado
  @Get('refresh/:idToken')
  async refresh(@Param('idToken', ParseIntPipe) idToken: number) {
    const accessToken = await this.googleAdsAuth.getFreshAccessToken(idToken);
    return { idToken, accessToken };
  }
}