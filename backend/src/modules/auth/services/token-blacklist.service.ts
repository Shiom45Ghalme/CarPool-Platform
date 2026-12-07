import { Injectable } from '@nestjs/common';

@Injectable()
export class TokenBlacklistService {
  // Stores revoked JTI -> epoch expiration timestamp (ms)
  private readonly revoked = new Map<string, number>();

  revoke(jti: string, expUnixSeconds?: number): void {
    const expiresAtMs = expUnixSeconds
      ? expUnixSeconds * 1000
      : Date.now() + 7 * 24 * 60 * 60 * 1000;
    this.revoked.set(jti, expiresAtMs);
    this.pruneExpired();
  }

  isRevoked(jti: string): boolean {
    const expiresAtMs = this.revoked.get(jti);
    if (expiresAtMs === undefined) return false;
    if (Date.now() > expiresAtMs) {
      this.revoked.delete(jti);
      return false;
    }
    return true;
  }

  private pruneExpired(): void {
    if (this.revoked.size < 100) return;
    const now = Date.now();
    for (const [key, exp] of this.revoked.entries()) {
      if (now > exp) {
        this.revoked.delete(key);
      }
    }
  }
}
