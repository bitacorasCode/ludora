import {
    BadRequestException,
    HttpStatus,
    Inject,
    Injectable,
    Logger,
    ServiceUnavailableException,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import * as oidc from 'openid-client';
import { z } from 'zod';

import { getErrorTrace } from '../../common/observability/error-details.js';
import { measureDependency } from '../../common/observability/request-observability.js';
import { AuthProvider } from '../../generated/prisma/client.js';
import {
    GOOGLE_OAUTH,
    googleAuthConfig,
} from '../config/google-auth.config.js';
import { AUTH_ERRORS } from '../constants/index.js';
import { emailSchema } from '../schemas/email.schema.js';
import type { ExternalIdentity } from '../schemas/external-identity.schema.js';
import { OAuthFlowTokenService } from './oauth-flow-token.service.js';

const googleIdentitySchema = z.object({
    sub: z.string().min(1),
    email: emailSchema.optional(),
    email_verified: z.boolean().optional(),
});

@Injectable()
export class GoogleAuthService {
    private readonly logger = new Logger(GoogleAuthService.name);
    private clientConfiguration?: Promise<oidc.Configuration>;

    constructor(
        @Inject(googleAuthConfig.KEY)
        private readonly settings: ConfigType<typeof googleAuthConfig>,
        private readonly flowTokenService: OAuthFlowTokenService,
    ) { }

    async createAuthorizationRequest() {
        const configuration = await this.getClientConfiguration();
        const { scope, codeChallengeMethod } = GOOGLE_OAUTH;
        const { redirectUri } = this.settings;

        const state = oidc.randomState();
        const nonce = oidc.randomNonce();
        const codeVerifier = oidc.randomPKCECodeVerifier();
        const codeChallenge =
            await oidc.calculatePKCECodeChallenge(codeVerifier);

        const authorizationUrl = oidc.buildAuthorizationUrl(
            configuration,
            {
                redirect_uri: redirectUri,
                scope,
                state,
                nonce,
                code_challenge: codeChallenge,
                code_challenge_method: codeChallengeMethod,
            },
        );

        const flow = await this.flowTokenService.create({
            provider: AuthProvider.GOOGLE,
            state,
            nonce,
            codeVerifier,
        });

        return {
            authorizationUrl: authorizationUrl.href,
            ...flow,
        };
    }

    private getClientConfiguration(): Promise<oidc.Configuration> {
        if (!this.clientConfiguration) {
            const { clientId, clientSecret } = this.settings;
            const { issuer, requestTimeoutSeconds } = GOOGLE_OAUTH;

            this.clientConfiguration = measureDependency('google', 'discovery', () =>
                oidc.discovery(new URL(issuer), clientId, clientSecret, undefined, {
                    timeout: requestTimeoutSeconds,
                    execute: [oidc.enableNonRepudiationChecks],
                }),
            ).catch((error: unknown) => {
                this.clientConfiguration = undefined;
                this.logger.error('Google OpenID discovery failed.', getErrorTrace(error));

                const { message, errorCode } = AUTH_ERRORS.oauthUnavailable;

                throw new ServiceUnavailableException(message, { errorCode });
            });
        }

        return this.clientConfiguration;
    }

    async verifyAuthorization(
        flowToken: string,
        responseParameters: string,
    ): Promise<ExternalIdentity> {
        const flow = await this.flowTokenService.verify(
            flowToken,
            AuthProvider.GOOGLE,
        );

        const callbackUrl = new URL(this.settings.redirectUri);
        callbackUrl.search = responseParameters;
        const { searchParams } = callbackUrl;
        const [providerError, duplicateProviderError] = searchParams.getAll('error');
        const [state, duplicateState] = searchParams.getAll('state');

        // Google may omit the issuer when the user declines authorization.
        if (
            providerError === GOOGLE_OAUTH.accessDeniedError
            && duplicateProviderError === undefined
            && state === flow.state
            && duplicateState === undefined
            && !searchParams.has('iss')
            && !searchParams.has('code')
        ) {
            const { message, errorCode } = AUTH_ERRORS.oauthCancelled;

            throw new BadRequestException(message, { errorCode });
        }

        const configuration = await this.getClientConfiguration();

        let claims: unknown;

        try {
            const tokens = await measureDependency('google', 'authorization-code-grant', () =>
                oidc.authorizationCodeGrant(configuration, callbackUrl, {
                    expectedState: flow.state,
                    expectedNonce: flow.nonce,
                    pkceCodeVerifier: flow.codeVerifier,
                }),
            );

            claims = tokens.claims();
        } catch (error) {
            if (
                error instanceof oidc.AuthorizationResponseError
                && error.error === GOOGLE_OAUTH.accessDeniedError
            ) {
                const { message, errorCode } = AUTH_ERRORS.oauthCancelled;

                throw new BadRequestException(message, { errorCode });
            }

            const isRejectedAuthorization =
                error instanceof oidc.AuthorizationResponseError
                || error instanceof oidc.ClientError
                || (
                    error instanceof oidc.ResponseBodyError
                    && error.status < HttpStatus.INTERNAL_SERVER_ERROR
                );

            if (isRejectedAuthorization) {
                const { message, errorCode } =
                    AUTH_ERRORS.oauthAuthenticationFailed;

                throw new BadRequestException(message, { errorCode });
            }

            const { message, errorCode } = AUTH_ERRORS.oauthUnavailable;

            throw new ServiceUnavailableException(message, { errorCode });
        }

        const validation = googleIdentitySchema.safeParse(claims);

        if (!validation.success) {
            const { message, errorCode } =
                AUTH_ERRORS.oauthAuthenticationFailed;

            throw new BadRequestException(message, { errorCode });
        }

        const {
            sub,
            email,
            email_verified: emailVerified,
        } = validation.data;

        return {
            provider: AuthProvider.GOOGLE,
            providerUserId: sub,
            email: email ?? null,
            emailVerified: Boolean(email && emailVerified),
        };
    }
}
