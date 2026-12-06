import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const serviceName = process.argv[2];
const allowedServices = new Set([
  'auth-service',
  'cart-service',
  'inventory-service',
  'order-service',
  'payment-service',
  'product-service',
]);

if (!allowedServices.has(serviceName)) {
  console.error('Usage: node generate-prisma-client.mjs <service-name>');
  process.exit(1);
}

const servicePath = resolve(import.meta.dirname, '..', serviceName);
const serviceRequire = createRequire(resolve(servicePath, 'package.json'));
const prismaPackage = serviceRequire.resolve('prisma/package.json');
const prismaCli = resolve(prismaPackage, '..', 'build', 'index.js');

if (!existsSync(prismaCli)) {
  console.error(`Prisma CLI not found for ${serviceName}. Install its dependencies first.`);
  process.exit(1);
}

const result = spawnSync(
  process.execPath,
  [prismaCli, 'generate', '--schema=../prisma/schema.prisma'],
  {
    cwd: servicePath,
    env: {
      ...process.env,
      PRISMA_CLIENT_OUTPUT: `../${serviceName}/generated/prisma-client`,
    },
    stdio: 'inherit',
  },
);

process.exit(result.status ?? 1);
