import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';

const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter({ logger: true }));
app.enableShutdownHooks();
await app.listen(Number(process.env.BACKEND_PORT ?? 3001), process.env.BACKEND_HOST ?? '127.0.0.1');
