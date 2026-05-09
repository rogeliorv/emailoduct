import { DataSource, type DataSourceOptions } from 'typeorm';

import { Delivery } from './entities/delivery.entity';
import { Email } from './entities/email.entity';
import { Endpoint } from './entities/endpoint.entity';
import { Extraction } from './entities/extraction.entity';
import { Skill } from './entities/skill.entity';
import { User } from './entities/user.entity';
import { Webhook } from './entities/webhook.entity';
import env from './env';
import { Init1715000000000 } from './migrations/1715000000000-Init';

const isPostgres =
  env.DATABASE_URL.startsWith('postgres://') ||
  env.DATABASE_URL.startsWith('postgresql://');

const commonConfig = {
  entities: [User, Skill, Webhook, Endpoint, Email, Extraction, Delivery],
  synchronize: false,
  migrationsRun: true,
  migrations: [Init1715000000000],
};

export const dbConfig: DataSourceOptions = isPostgres
  ? { type: 'postgres', url: env.DATABASE_URL, ...commonConfig }
  : {
      type: 'sqljs',
      location: env.DATABASE_URL,
      autoSave: true,
      ...commonConfig,
    };

export const AppDataSource = new DataSource(dbConfig);
