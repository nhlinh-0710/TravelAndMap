import { createApp } from './app.js';
import { env } from './config/env.js';
import { initializeSchema } from './db/schema.js';
import { seedDatabaseIfEmpty } from './db/seed.js';

function bootstrap() {
  initializeSchema();
  seedDatabaseIfEmpty();

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`[Travel & Map API] Listening on http://localhost:${env.PORT}`);
    console.log(`[Travel & Map DB] SQLite ready at ${env.DB_PATH}`);
  });
}

bootstrap();
