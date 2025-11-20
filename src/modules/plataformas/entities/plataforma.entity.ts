import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Lead } from 'src/modules/leads/entities/lead.entity';
import { Presupuesto } from 'src/modules/presupuestos/entities/presupuesto.entity';
import { Token } from 'src/modules/tokens/entities/token.entity';

@Entity({ name: 'Plataforma' })
export class Plataforma {
  @PrimaryGeneratedColumn({ name: 'idPlataforma', type: 'int' })
  idPlataforma: number;

  @Column({ name: 'Nombre', type: 'varchar', length: 100, nullable: true })
  Nombre: string | null;

  @Column({ name: 'App_ID', type: 'varchar', length: 200, nullable: true })
  App_ID: string | null;

  @Column({ name: 'Secreto', type: 'varchar', length: 500, nullable: true })
  Secreto: string | null;

  @Column({ name: 'URL_Token', type: 'varchar', length: 1000, nullable: true })
  URL_Token: string | null;

  @OneToMany(() => Lead, (l) => l.plataforma)
  leads: Lead[];

  @OneToMany(() => Presupuesto, (p) => p.plataforma)
  presupuestos: Presupuesto[];

  @OneToMany(() => Token, (t) => t.plataforma)
  tokens: Token[];
}
