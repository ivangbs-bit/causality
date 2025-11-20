import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cliente } from './entities/cliente.entity';

@Injectable()
export class ClientesService {
  constructor(@InjectRepository(Cliente) private repo: Repository<Cliente>) {}

  findAll() {
    return this.repo.find();
  }

  findOne(idCliente: number) {
    return this.repo.findOne({ where: { idCliente } });
  }
}

