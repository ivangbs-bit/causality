import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Cliente } from 'src/modules/clientes/entities/cliente.entity';
import { Plataforma } from 'src/modules/plataformas/entities/plataforma.entity';
import { Proyecto } from 'src/modules/proyectos/entities/proyecto.entity';
import { Token } from 'src/modules/tokens/entities/token.entity';
import { Lead } from 'src/modules/leads/entities/lead.entity';
import { Estadistica } from 'src/modules/estadisticas/entities/estadistica.entity';
import { Presupuesto } from 'src/modules/presupuestos/entities/presupuesto.entity';

export const typeOrmConfig: TypeOrmModuleOptions = {
  type: 'mysql', // MariaDB usa el mismo driver
  host: process.env.DB_HOST || '127.0.0.1',
  port: +(process.env.DB_PORT || 3306),
  username: process.env.DB_USER || 'GBS-Digital',
  password: process.env.DB_PASS || 'GBS1302',
  database: process.env.DB_NAME || 'Dashboard',
  entities: [Cliente, Plataforma, Proyecto, Token, Lead, Estadistica, Presupuesto],
  synchronize: false, // MUY IMPORTANTE: ya tienes el esquema creado
  timezone: 'Z', // para que respete UTC como en el dump
  charset: 'utf8',
  // logging: true,
};
