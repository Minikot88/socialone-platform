import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { environmentSchema } from './config/environment.schema.js';

const environment = environmentSchema.parse(process.env);
const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter({ logger: false }));
app.enableShutdownHooks();
await app.register(helmet, { global: true });
await app.register(cors, { origin: environment.FRONTEND_ORIGIN, credentials: false });
const openApi = new DocumentBuilder().setTitle('SocialOne API').setVersion('1.0').build();
SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, openApi));
const config = app.get(ConfigService);
await app.listen(config.get<number>('PORT', environment.PORT), config.get<string>('HOST', environment.HOST));
