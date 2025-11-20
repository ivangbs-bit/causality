import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, JoinColumn } from 'typeorm';
import { Cliente } from 'src/modules/clientes/entities/cliente.entity';
import { Lead } from 'src/modules/leads/entities/lead.entity';
import { Presupuesto } from 'src/modules/presupuestos/entities/presupuesto.entity';
import { Token } from 'src/modules/tokens/entities/token.entity';

@Entity({ name: 'Proyecto' })
export class Proyecto {
  @PrimaryGeneratedColumn({ name: 'idProyecto', type: 'int' })
  idProyecto: number;

  @Column({ name: 'Nombre', type: 'varchar', length: 45, nullable: true })
  Nombre: string | null;

  @ManyToOne(() => Cliente, (c) => c.proyectos, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'idCliente' })
  cliente: Cliente;

  @OneToMany(() => Lead, (l) => l.proyecto)
  leads: Lead[];

  @OneToMany(() => Presupuesto, (p) => p.proyecto)
  presupuestos: Presupuesto[];

  @OneToMany(() => Token, (t) => t.proyecto)
  tokens: Token[];
}

