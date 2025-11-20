import { Injectable } from '@nestjs/common';
import { CreatePlataformaDto } from './dto/create-plataforma.dto';
import { UpdatePlataformaDto } from './dto/update-plataforma.dto';
import { Plataforma } from './entities/plataforma.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class PlataformasService {
  constructor(
    @InjectRepository(Plataforma)
    private readonly plataformaRepository: Repository<Plataforma>,
  ) {}

  create(createPlataformaDto: CreatePlataformaDto) {
    return 'This action adds a new plataforma';
  }

  findAll() {
    return this.plataformaRepository.find({
      relations: ['tokens', 'leads', 'presupuestos'],
      order: { idPlataforma: 'ASC' },
    });
  }

  findOne(id: number) {
    return `This action returns a #${id} plataforma`;
  }

  update(id: number, updatePlataformaDto: UpdatePlataformaDto) {
    return `This action updates a #${id} plataforma`;
  }

  remove(id: number) {
    return `This action removes a #${id} plataforma`;
  }
}
