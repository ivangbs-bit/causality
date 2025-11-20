import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World! This is a test response from the AppController. You can modify this message as needed for your tests.';
  }
}
