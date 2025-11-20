import { Injectable } from '@nestjs/common';
import { CreatePresupuestoDto } from './dto/create-presupuesto.dto';
import { UpdatePresupuestoDto } from './dto/update-presupuesto.dto';
import { Presupuesto } from './entities/presupuesto.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class PresupuestosService {
  constructor(
    @InjectRepository(Presupuesto)
    private readonly repo: Repository<Presupuesto>,
  ) {}
  create(createPresupuestoDto: CreatePresupuestoDto) {
    return 'This action adds a new presupuesto';
  }

  findAll() {
    return this.repo.find({
      relations: ['plataforma', 'proyecto', 'cliente'],
      order: { idPresupuesto: 'ASC' },
    });
  }


  findOne(id: number) {
    return `This action returns a #${id} presupuesto`;
  }

  update(id: number, updatePresupuestoDto: UpdatePresupuestoDto) {
    return `This action updates a #${id} presupuesto`;
  }

  remove(id: number) {
    return `This action removes a #${id} presupuesto`;
  }
}
