// Lets `node --test` follow the extensionless imports Next already uses.
import { register } from 'node:module';

register('./ts-ext-loader.mjs', import.meta.url);
