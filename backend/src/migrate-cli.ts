import { migrate } from './migrate.ts';

migrate().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
