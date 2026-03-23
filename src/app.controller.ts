import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  async getHealth() {
    const aiServiceUrl =
      this.configService.get<string>('AI_SERVICE_URL') ||
      'http://localhost:8000';

    try {
      const aiResponse = await firstValueFrom(
        this.httpService.get(`${aiServiceUrl}/`),
      );

      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          backend: 'running',
          ai_service: {
            status: 'connected',
            url: aiServiceUrl,
            response: aiResponse.data,
          },
        },
      };
    } catch (error) {
      return {
        status: 'degraded',
        timestamp: new Date().toISOString(),
        services: {
          backend: 'running',
          ai_service: {
            status: 'unavailable',
            url: aiServiceUrl,
            error: error.message,
            message:
              'AI service is not running. Please start it with: python ai_service/main.py',
          },
        },
      };
    }
  }
}
