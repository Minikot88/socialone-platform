export interface AuthenticatedIdentity {
  userId: string;
  email: string;
  username: string | null;
}

export interface AuthenticationProvider {
  readonly providerId: string;
  authenticate(identifier: string, password: string): Promise<AuthenticatedIdentity | null>;
}

export interface ExternalIdentityContract {
  provider: 'google' | 'facebook';
  providerUserId: string;
  email?: string;
  emailVerified: boolean;
}

export interface AccountLinkingContract {
  findLinkedAccount(identity: ExternalIdentityContract): Promise<string | null>;
  linkAfterReauthentication(userId: string, identity: ExternalIdentityContract): Promise<void>;
  unlinkAfterReauthentication(userId: string, provider: ExternalIdentityContract['provider']): Promise<void>;
}
