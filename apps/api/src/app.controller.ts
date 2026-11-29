import { Controller, Get } from '@nestjs/common';

import { AppService } from './app.service.js';
import { AllowDirectAccess } from './common/decorators/index.js';

@Controller()
export class AppController {
    constructor(private readonly appService: AppService) { }

    @Get('/health')
    @AllowDirectAccess()
    getHealth() {
        return this.appService.getHealth();
    }
}
