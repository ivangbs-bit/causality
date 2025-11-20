import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, JoinColumn } from 'typeorm';
import { Cliente } from 'src/modules/clientes/entities/cliente.entity';
import { Plataforma } from 'src/modules/plataformas/entities/plataforma.entity';
import { Proyecto } from 'src/modules/proyectos/entities/proyecto.entity';
import { Estadistica } from 'src/modules/estadisticas/entities/estadistica.entity';

@Entity({ name: 'Token' })
export class Token {
  @PrimaryGeneratedColumn({ name: 'idToken', type: 'int' })
  idToken: number;

  @Column({ name: 'IdCuenta', type: 'varchar', length: 45, nullable: true })
  IdCuenta: string | null;

  @ManyToOne(() => Cliente, (c) => c.tokens, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'idCliente' })
  cliente: Cliente;

  @ManyToOne(() => Plataforma, (p) => p.tokens, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'idPlataforma' })
  plataforma: Plataforma;

  @ManyToOne(() => Proyecto, (p) => p.tokens, { onUpdate: 'NO ACTION', onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'Proyecto_idProyecto' })
  proyecto: Proyecto;

  @Column({ name: 'developerToken', type: 'varchar', length: 300, nullable: true })
  developerToken: string | null;

  @Column({ name: 'refreshToken', type: 'varchar', length: 300, nullable: true })
  refreshToken: string | null;

  @Column({ name: 'accessToken', type: 'varchar', length: 300 })
  accessToken: string;

  @OneToMany(() => Estadistica, (e) => e.token)
  estadisticas: Estadistica[];

  @Column({ name: 'Filtro', type: 'varchar', length: 200, nullable: true })
    Filtro: string | null;

  @Column({ name: 'MCC', type: 'varchar', length: 20, nullable: true})
    MCC: string | null;
}
