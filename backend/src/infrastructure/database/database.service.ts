import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

export interface DbUserContext {
  sub: string;
  email?: string;
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool;

  constructor(private readonly configService: ConfigService) {
    const rawUrl = this.configService.getOrThrow<string>('POSTGRES_URL');
    const parsed = new URL(rawUrl);
    // Strip libpq sslmode param so node-postgres respects explicit ssl config without verify-full self-signed chain failure
    parsed.searchParams.delete('sslmode');

    const isServerless = process.env.VERCEL === '1';
    if (isServerless && parsed.hostname.endsWith('.pooler.supabase.com') && (!parsed.port || parsed.port === '5432')) {
      // Supabase Session Pooler (5432) caps total clients at 15; Transaction Pooler (6543) supports serverless concurrency.
      parsed.port = '6543';
    }

    const rejectUnauthorized =
      this.configService.get<string>('POSTGRES_SSL_REJECT_UNAUTHORIZED') === 'true';

    this.pool = new Pool({
      connectionString: parsed.toString(),
      ssl: { rejectUnauthorized },
      max: isServerless ? 3 : 20,
      idleTimeoutMillis: isServerless ? 5_000 : 30_000,
      connectionTimeoutMillis: 10_000,
      allowExitOnIdle: isServerless,
    });

    this.pool.on('error', (err) => {
      this.logger.error('Unexpected Postgres pool error', err.stack);
    });
  }

  async onModuleInit(): Promise<void> {
    await this.ping();
    this.logger.log('Connected to Supabase PostgreSQL pool');
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  async ping(): Promise<boolean> {
    const res = await this.pool.query<{ ok: number }>('SELECT 1 AS ok');
    return res.rows[0]?.ok === 1;
  }

  async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  async queryOne<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params: unknown[] = [],
  ): Promise<T | null> {
    const result = await this.pool.query<T>(text, params);
    return result.rows[0] ?? null;
  }

  async transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Executes existing Supabase PostgreSQL RPCs / queries inside a transaction
   * with transaction-local JWT claims set so `auth.uid()`, `public.is_admin()`,
   * and `public.current_dealer_id()` resolve identically to Supabase PostgREST.
   */
  async withUserContext<T>(
    user: DbUserContext,
    fn: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    return this.transaction(async (client) => {
      const claims = JSON.stringify({
        sub: user.sub,
        role: 'authenticated',
        email: user.email ?? '',
      });
      await client.query(
        `SELECT
           set_config('request.jwt.claim.sub', $1, true),
           set_config('request.jwt.claim.role', 'authenticated', true),
           set_config('request.jwt.claims', $2, true)`,
        [user.sub, claims],
      );
      return fn(client);
    });
  }
}
