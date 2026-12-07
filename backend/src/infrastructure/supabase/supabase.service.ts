import { BadGatewayException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

type UntypedSupabaseClient = ReturnType<typeof createClient>;

@Injectable()
export class SupabaseService {
  private readonly anon: UntypedSupabaseClient;
  private readonly admin: UntypedSupabaseClient;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.getOrThrow<string>('SUPABASE_URL');
    const anonKey = this.configService.getOrThrow<string>('SUPABASE_ANON_KEY');
    const serviceRoleKey = this.configService.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY');

    this.anon = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    this.admin = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  get anonClient(): UntypedSupabaseClient {
    return this.anon;
  }

  get adminClient(): UntypedSupabaseClient {
    return this.admin;
  }

  async uploadFile(
    bucket: 'dealer-kyc-docs' | 'buyer-loan-docs' | 'pdi-reports',
    objectPath: string,
    buffer: Buffer,
    contentType: string,
  ): Promise<string> {
    const { error } = await this.admin.storage.from(bucket).upload(objectPath, buffer, {
      contentType,
      upsert: true,
    });

    if (error) {
      throw new BadGatewayException(`Storage upload failed: ${error.message}`);
    }
    return objectPath;
  }

  async createSignedUrl(
    bucket: 'dealer-kyc-docs' | 'buyer-loan-docs' | 'pdi-reports',
    objectPath: string,
    expiresInSeconds = 3600,
  ): Promise<string> {
    const { data, error } = await this.admin.storage
      .from(bucket)
      .createSignedUrl(objectPath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new BadGatewayException(
        `Unable to generate signed URL: ${error?.message ?? 'unknown error'}`,
      );
    }
    return data.signedUrl;
  }
}
