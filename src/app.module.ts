import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientesModule } from './modules/clientes/clientes.module';
import { PlataformasModule } from './modules/plataformas/plataformas.module';
import { ProyectosModule } from './modules/proyectos/proyectos.module';
import { TokensModule } from './modules/tokens/tokens.module';
import { LeadsModule } from './modules/leads/leads.module';
import { EstadisticasModule } from './modules/estadisticas/estadisticas.module';
import { PresupuestosModule } from './modules/presupuestos/presupuestos.module';
import { typeOrmConfig } from './config/typeorm.config';
import { MetaModule } from './modules/meta/meta.module';
import { ScheduleModule } from '@nestjs/schedule';
import { TikTokModule } from './modules/tiktok/tiktok.module';
import { GoogleModule } from './modules/google/google.module';
import { GoogleTokenModule } from './modules/google-token/refresh-token.module';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';

@Module({
  imports: [
    TypeOrmModule.forRoot(typeOrmConfig),
    ScheduleModule.forRoot(),
    ClientesModule, 
    PlataformasModule, 
    ProyectosModule, 
    TokensModule, 
    LeadsModule, 
    EstadisticasModule, 
    PresupuestosModule,
    MetaModule,
    TikTokModule,
    GoogleModule,
    GoogleTokenModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:[
        `.env.${process.env.NODE_ENV}.local`,
        `.env.${process.env.NODE_ENV}`,
        '.env'
      ],
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development','staging','production','test').required(),
        PORT: Joi.number().default(3000),
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().default(3306),
        DB_USER: Joi.string().required(),
        DB_PASS: Joi.string().required(),
        DB_NAME: Joi.string().required(),
      }),
    })
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
