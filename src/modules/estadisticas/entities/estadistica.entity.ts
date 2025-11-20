import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, JoinColumn, Index } from 'typeorm';
import { Token } from 'src/modules/tokens/entities/token.entity';

@Entity({ name: 'Estadistica' })
@Index('ux_estadistica_unique', ['Fecha','Campaña','Adset','Ad','idToken'], { unique: true })
export class Estadistica {
  @PrimaryGeneratedColumn({ name: 'idEstadistica', type: 'int' })
  idEstadistica: number;

  @Column({ name: 'Fecha', type: 'datetime', nullable: true })
  Fecha: Date | null;

  @Column({ name: 'Campaña', type: 'varchar', length: 200, nullable: true })
  Campaña: string | null;

  @Column({ name: 'Adset', type: 'varchar', length: 200, nullable: true })
  Adset: string | null;

  @Column({ name: 'Ad', type: 'varchar', length: 200, nullable: true })
  Ad: string | null;

  @Column({ name: 'Impressions', type: 'decimal', precision: 5, scale: 2, nullable: true })
  Impressions: string | null;

  @Column({ name: 'Clics', type: 'decimal', precision: 5, scale: 2, nullable: true })
  Clics: string | null;

  @Column({ name: 'Costo', type: 'decimal', precision: 5, scale: 2, nullable: true })
  Costo: string | null;

  @Column({ name: 'Leads', type: 'decimal', precision: 5, scale: 2, nullable: true })
  Leads: string | null;

  // 👇 Columna FK explícita para poder usarla en upsert
  @Column({ name: 'idToken', type: 'int' })
  idToken: number;

  @ManyToOne(() => Token, (t) => t.estadisticas, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'idToken' })
  token: Token;
}
