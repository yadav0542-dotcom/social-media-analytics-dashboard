
import jwt from 'jsonwebtoken';
import { PlatformType } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/database';
import { encryptToken } from '../utils/tokenEncryption';

const AUTH_URL = 'https://www.instagram.com/oauth/authorize';
const TOKEN_URL = 'https://api.instagram.com/oauth/access_token';
const GRAPH_URL = 'https://graph.instagram.com/v25.0';

function getInstagramConfig() {
  if (
    !env.INSTAGRAM_CLIENT_ID ||
    !env.INSTAGRAM_CLIENT_SECRET ||
    !env.INSTAGRAM_REDIRECT_URI
  ) {
    throw new Error('Instagram OAuth credentials are not configured');
  }

  return {
    clientId: env.INSTAGRAM_CLIENT_ID,
    clientSecret: env.INSTAGRAM_CLIENT_SECRET,
    redirectUri: env.INSTAGRAM_REDIRECT_URI,
  };
}

export function createInstagramAuthorizationUrl(userId: string): string {
  const config = getInstagramConfig();

  const state = jwt.sign(
    { userId, purpose: 'instagram-oauth' },
    env.JWT_SECRET,
    { expiresIn: '10m' },
  );

  const url = new URL(AUTH_URL);
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set(
    'scope',
    'instagram_business_basic,instagram_business_manage_insights',
  );
  url.searchParams.set('state', state);

  return url.toString();
}

async function exchangeShortLivedToken(code: string) {
  const config = getInstagramConfig();
  const form = new FormData();

  form.set('client_id', config.clientId);
  form.set('client_secret', config.clientSecret);
  form.set('grant_type', 'authorization_code');
  form.set('redirect_uri', config.redirectUri);
  form.set('code', code);

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    body: form,
  });

  const data = await response.json() as {
    access_token?: string;
    user_id?: number | string;
    error_message?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.access_token || !data.user_id) {
    throw new Error(
      data.error_message ??
        data.error?.message ??
        'Instagram authorization-code exchange failed',
    );
  }

  return {
    accessToken: data.access_token,
    userId: String(data.user_id),
  };
}

async function exchangeLongLivedToken(shortLivedToken: string) {
  const config = getInstagramConfig();
  const url = new URL(`${GRAPH_URL}/access_token`);

  url.searchParams.set('grant_type', 'ig_exchange_token');
  url.searchParams.set('client_secret', config.clientSecret);
  url.searchParams.set('access_token', shortLivedToken);

  const response = await fetch(url);
  const data = await response.json() as {
    access_token?: string;
    expires_in?: number;
    error?: { message?: string };
  };

  if (!response.ok || !data.access_token) {
    throw new Error(
      data.error?.message ?? 'Instagram long-lived token exchange failed',
    );
  }

  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in ?? 60 * 24 * 60 * 60,
  };
}

export async function completeInstagramConnection(
  code: string,
  state: string,
) {
  const payload = jwt.verify(state, env.JWT_SECRET) as {
    userId: string;
    purpose: string;
  };

  if (payload.purpose !== 'instagram-oauth' || !payload.userId) {
    throw new Error('Invalid Instagram OAuth state');
  }

  const shortToken = await exchangeShortLivedToken(code);
  const longToken = await exchangeLongLivedToken(shortToken.accessToken);

  const profileUrl = new URL(`${GRAPH_URL}/me`);
  profileUrl.searchParams.set('fields', 'user_id,username,account_type');
  profileUrl.searchParams.set('access_token', longToken.accessToken);

  const profileResponse = await fetch(profileUrl);
  const profile = await profileResponse.json() as {
    user_id?: string | number;
    id?: string | number;
    username?: string;
    account_type?: string;
    error?: { message?: string };
  };

  if (!profileResponse.ok || !(profile.user_id ?? profile.id)) {
    throw new Error(
      profile.error?.message ?? 'Unable to retrieve Instagram profile',
    );
  }

  const instagramUserId = String(profile.user_id ?? profile.id);
  const username = profile.username ?? instagramUserId;
  const expiresAt = new Date(Date.now() + longToken.expiresIn * 1000);

  const account = await prisma.socialAccount.upsert({
    where: {
      userId_platform_platformUserId: {
        userId: payload.userId,
        platform: PlatformType.INSTAGRAM,
        platformUserId: instagramUserId,
      },
    },
    update: {
      username,
      displayName: username,
      accessToken: encryptToken(longToken.accessToken),
      refreshToken: null,
      tokenExpiresAt: expiresAt,
    },
    create: {
      userId: payload.userId,
      platform: PlatformType.INSTAGRAM,
      platformUserId: instagramUserId,
      username,
      displayName: username,
      accessToken: encryptToken(longToken.accessToken),
      refreshToken: null,
      tokenExpiresAt: expiresAt,
    },
  });

  return {
    accountId: account.id,
    username,
    expiresAt: expiresAt.toISOString(),
  };
}
