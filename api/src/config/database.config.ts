import { registerAs } from '@nestjs/config';

const buildDatabaseUrl = () => {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  const user = process.env.POSTGRES_USER || 'iauser';
  const password = process.env.POSTGRES_PASSWORD || 'interviewaxis_secret';
  const host = process.env.POSTGRES_HOST || 'localhost';
  const port = process.env.POSTGRES_PORT || '5432';
  const database = process.env.POSTGRES_DB || 'interviewaxis';

  return `postgresql://${user}:${password}@${host}:${port}/${database}`;
};

export default registerAs('database', () => ({
  url: buildDatabaseUrl(),
}));
