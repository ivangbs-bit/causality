import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, JoinColumn } from 'typeorm';
import { Plataforma } from 'src/modules/plataformas/entities/plataforma.entity';
import { Proyecto } from 'src/modules/proyectos/entities/proyecto.entity';
import { Cliente } from 'src/modules/clientes/entities/cliente.entity';

@Entity({ name: 'Presupuesto' })
export class Presupuesto {
  @PrimaryGeneratedColumn({ name: 'idPresupuesto', type: 'int' })
  idPresupuesto: number;

  @ManyToOne(() => Plataforma, (p) => p.presupuestos, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'idPlataforma' })
  plataforma: Plataforma;

  @ManyToOne(() => Proyecto, (p) => p.presupuestos, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'idProyecto' })
  proyecto: Proyecto;

  @ManyToOne(() => Cliente, (c) => c.presupuestos, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'idCliente' })
  cliente: Cliente;

  @Column({ name: 'Fecha', type: 'datetime', nullable: true })
  Fecha: Date | null;

  @Column({ name: 'Monto', type: 'decimal', precision: 7, scale: 2, nullable: true })
  Monto: string | null;

  // Ojo: en la BD la columna tiene espacio "Presupuesto diario"
  @Column({ name: 'Presupuesto diario', type: 'decimal', precision: 7, scale: 2, nullable: true })
  PresupuestoDiario: string | null;
}
