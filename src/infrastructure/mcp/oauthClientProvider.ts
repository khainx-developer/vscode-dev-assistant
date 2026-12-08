import * as crypto from 'crypto';
import * as vscode from 'vscode';
import type { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
import type {
  OAuthClientInformationMixed,
  OAuthClientMetadata,
  OAuthTokens,
} from '@modelcontextprotocol/sdk/shared/auth.js';
import { LoopbackRedirectServer } from './loopbackRedirect';
import type { McpSecretTokenStore } from './secretTokenStore';
import type { McpServerId } from '../../shared/mcpTypes';

export async function createOAuthClientProvider(
  _serverId: McpServerId,
  store: McpSecretTokenStore,
): Promise<OAuthClientProvider & { authorizationResult: Promise<{ code: string }> }> {
  const state = crypto.randomBytes(16).toString('hex');
  const redirectServer = new LoopbackRedirectServer();
  const { redirectUri, result } = await redirectServer.start(state);

  return {
    authorizationResult: result,

    get redirectUrl(): string {
      return redirectUri;
    },

    state(): string {
      return state;
    },

    get clientMetadata(): OAuthClientMetadata {
      return {
        redirect_uris: [redirectUri],
        token_endpoint_auth_method: 'none',
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        client_name: 'DevMate Kit (VS Code)',
        application_type: 'native',
      } as OAuthClientMetadata;
    },

    clientInformation(): Promise<OAuthClientInformationMixed | undefined> {
      return store.getClientInformation() as Promise<OAuthClientInformationMixed | undefined>;
    },

    saveClientInformation(clientInformation: OAuthClientInformationMixed): Promise<void> {
      return store.saveClientInformation(clientInformation);
    },

    tokens(): Promise<OAuthTokens | undefined> {
      return store.getTokens() as Promise<OAuthTokens | undefined>;
    },

    saveTokens(tokens: OAuthTokens): Promise<void> {
      return store.saveTokens(tokens);
    },

    codeVerifier(): Promise<string> {
      return store.getCodeVerifier() as Promise<string>;
    },

    saveCodeVerifier(codeVerifier: string): Promise<void> {
      return store.saveCodeVerifier(codeVerifier);
    },

    async redirectToAuthorization(authorizationUrl: URL): Promise<void> {
      await vscode.env.openExternal(vscode.Uri.parse(authorizationUrl.toString()));
    },
  };
}
