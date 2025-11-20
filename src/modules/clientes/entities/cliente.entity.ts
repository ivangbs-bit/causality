import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Proyecto } from 'src/modules/proyectos/entities/proyecto.entity';
import { Lead } from 'src/modules/leads/entities/lead.entity';
import { Token } from 'src/modules/tokens/entities/token.entity';
import { Presupuesto } from 'src/modules/presupuestos/entities/presupuesto.entity';

@Entity({ name: 'Cliente' })
export class Cliente {
  @PrimaryGeneratedColumn({ name: 'idCliente', type: 'int' })
  idCliente: number;

  @Column({ name: 'Nombre', type: 'varchar', length: 45, nullable: true })
  Nombre: string | null;

  @OneToMany(() => Proyecto, (p) => p.cliente)
  proyectos: Proyecto[];

  @OneToMany(() => Lead, (l) => l.cliente)
  leads: Lead[];

  @OneToMany(() => Token, (t) => t.cliente)
  tokens: Token[];

  @OneToMany(() => Presupuesto, (p) => p.cliente)
  presupuestos: Presupuesto[];
}
