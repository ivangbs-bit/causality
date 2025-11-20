import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, JoinColumn } from 'typeorm';
import { Plataforma } from 'src/modules/plataformas/entities/plataforma.entity';
import { Cliente } from 'src/modules/clientes/entities/cliente.entity';
import { Proyecto } from 'src/modules/proyectos/entities/proyecto.entity';

@Entity({ name: 'Lead' })
export class Lead {
  @PrimaryGeneratedColumn({ name: 'idLead', type: 'int' })
  idLead: number;

  @Column({ name: 'Nombre', type: 'varchar', length: 45, nullable: true })
  Nombre: string | null;

  @Column({ name: 'FechaCreacion', type: 'datetime', nullable: true })
  FechaCreacion: Date | null;

  @Column({ name: 'EstatusLead', type: 'varchar', length: 45, nullable: true })
  EstatusLead: string | null;

  @Column({ name: 'Campaña', type: 'varchar', length: 45, nullable: true })
  Campaña: string | null;

  @Column({ name: 'Adset', type: 'varchar', length: 45, nullable: true })
  Adset: string | null;

  @Column({ name: 'Ad', type: 'varchar', length: 45, nullable: true })
  Ad: string | null;

  @ManyToOne(() => Plataforma, (p) => p.leads, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'idPlataforma' })
  plataforma: Plataforma;

  @ManyToOne(() => Cliente, (c) => c.leads, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'Cliente_idCliente' })
  cliente: Cliente;

  @ManyToOne(() => Proyecto, (p) => p.leads, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'Proyecto_idProyecto' })
  proyecto: Proyecto;

  @Column({ name: 'Asesor', type: 'varchar', length: 45, nullable: true })
  Asesor: string | null;
}
