
import { google } from 'googleapis';
import jwt from 'jsonwebtoken';
import { PlatformType, MediaType } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/database';
import { encryptToken, decryptToken } from '../utils/tokenEncryption';
import { YouTubeAdapter } from '../adapters/YouTubeAdapter';

function getOAuthClient() {
  if (
    !env.GOOGLE_CLIENT_ID ||
    !env.GOOGLE_CLIENT_SECRET ||
    !env.GOOGLE_REDIRECT_URI
  ) {
    throw new Error('Google OAuth credentials are not configured');
  }

  return new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI,
  );
}

export function createYouTubeAuthorizationUrl(userId: string) {
  const oauth = getOAuthClient();

  const state = jwt.sign(
    { userId, purpose: 'youtube-oauth' },
    env.JWT_SECRET,
    { expiresIn: '10m' },
  );

  return oauth.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'https://www.googleapis.com/auth/youtube.readonly',
      'https://www.googleapis.com/auth/yt-analytics.readonly',
    ],
    state,
  });
}

export async function completeYouTubeConnection(
  code: string,
  state: string,
) {
  const payload = jwt.verify(state, env.JWT_SECRET) as {
    userId: string;
    purpose: string;
  };

  if (payload.purpose !== 'youtube-oauth' || !payload.userId) {
    throw new Error('Invalid OAuth state');
  }

  const oauth = getOAuthClient();
  const { tokens } = await oauth.getToken(code);

  if (!tokens.access_token) {
    throw new Error('Google did not return an access token');
  }

  oauth.setCredentials(tokens);

  const youtube = google.youtube({
    version: 'v3',
    auth: oauth,
  });

  const channelResponse = await youtube.channels.list({
    part: ['snippet', 'statistics', 'contentDetails'],
    mine: true,
  });

  const channel = channelResponse.data.items?.[0];

  if (!channel?.id) {
    throw new Error(
      'No YouTube channel was found for this Google account',
    );
  }

  const subscriberCount = channel.statistics?.subscriberCount;
  const channelViews = channel.statistics?.viewCount;
  const channelVideoCount = channel.statistics?.videoCount;

  console.log('YouTube channel statistics:', {
    channelId: channel.id,
    subscriberCount,
    channelViews,
    channelVideoCount,
  });

  const account = await prisma.socialAccount.upsert({
    where: {
      userId_platform_platformUserId: {
        userId: payload.userId,
        platform: PlatformType.YOUTUBE,
        platformUserId: channel.id,
      },
    },
    update: {
      username: channel.snippet?.customUrl ?? channel.id,
      displayName: channel.snippet?.title ?? 'YouTube channel',
      avatarUrl: channel.snippet?.thumbnails?.default?.url ?? null,
      accessToken: encryptToken(tokens.access_token),
      ...(tokens.refresh_token
        ? { refreshToken: encryptToken(tokens.refresh_token) }
        : {}),
      tokenExpiresAt: tokens.expiry_date
        ? new Date(tokens.expiry_date)
        : null,
    },
    create: {
      userId: payload.userId,
      platform: PlatformType.YOUTUBE,
      platformUserId: channel.id,
      username: channel.snippet?.customUrl ?? channel.id,
      displayName: channel.snippet?.title ?? 'YouTube channel',
      avatarUrl: channel.snippet?.thumbnails?.default?.url ?? null,
      accessToken: encryptToken(tokens.access_token),
      refreshToken: tokens.refresh_token
        ? encryptToken(tokens.refresh_token)
        : null,
      tokenExpiresAt: tokens.expiry_date
        ? new Date(tokens.expiry_date)
        : null,
    },
  });

  const audienceSnapshot = await prisma.audienceMetric.create({
    data: {
      socialAccountId: account.id,
      followers: Number(subscriberCount ?? 0),
      following: 0,
      totalViews: BigInt(channelViews ?? 0),
    },
  });

  console.log('Saved YouTube audience snapshot:', {
    followers: audienceSnapshot.followers,
    totalViews: audienceSnapshot.totalViews.toString(),
  });

  const uploadsPlaylistId =
    channel.contentDetails?.relatedPlaylists?.uploads;

  let importedVideos = 0;

  if (uploadsPlaylistId) {
    const adapter = new YouTubeAdapter();
    let pageToken: string | undefined;

    do {
      const playlist = await youtube.playlistItems.list({
        part: ['contentDetails'],
        playlistId: uploadsPlaylistId,
        maxResults: 50,
        pageToken,
      });

      const videoIds = (playlist.data.items ?? [])
        .map((item) => item.contentDetails?.videoId)
        .filter((id): id is string => Boolean(id));

      if (videoIds.length > 0) {
        const videos = await youtube.videos.list({
          part: ['snippet', 'statistics', 'contentDetails'],
          id: videoIds,
        });

        for (const video of videos.data.items ?? []) {
          if (!video.id) continue;

          const normalized = adapter.normalizePost({
            id: video.id,
            snippet: {
              title: video.snippet?.title ?? undefined,
              description: video.snippet?.description ?? undefined,
              publishedAt: video.snippet?.publishedAt ?? undefined,
              thumbnails: {
                high: {
                  url: video.snippet?.thumbnails?.high?.url ?? undefined,
                },
                medium: {
                  url: video.snippet?.thumbnails?.medium?.url ?? undefined,
                },
              },
            },
            statistics: {
              viewCount: video.statistics?.viewCount ?? undefined,
              likeCount: video.statistics?.likeCount ?? undefined,
              commentCount: video.statistics?.commentCount ?? undefined,
            },
          });

          const post = await prisma.post.upsert({
            where: {
              socialAccountId_platformPostId: {
                socialAccountId: account.id,
                platformPostId: normalized.platformPostId,
              },
            },
            update: {
              caption: normalized.caption,
              publishedAt: normalized.publishedAt,
              permalink: normalized.permalink,
              thumbnailUrl: normalized.thumbnailUrl,
              mediaType: MediaType.VIDEO,
            },
            create: {
              socialAccountId: account.id,
              platformPostId: normalized.platformPostId,
              caption: normalized.caption,
              publishedAt: normalized.publishedAt,
              permalink: normalized.permalink,
              thumbnailUrl: normalized.thumbnailUrl,
              mediaType: MediaType.VIDEO,
            },
          });

          await prisma.postMetric.create({
            data: {
              postId: post.id,
              ...normalized.metrics,
            },
          });

          importedVideos++;
        }
      }

      pageToken = playlist.data.nextPageToken ?? undefined;
    } while (pageToken);
  }

  console.log('YouTube import completed:', {
    channelName: account.displayName,
    importedVideos,
  });

  return {
    accountId: account.id,
    channelName: account.displayName,
    importedVideos,
    subscriberCount: subscriberCount ?? null,
  };
}

export async function refreshYouTubeAccessToken(accountId: string) {
  const account = await prisma.socialAccount.findUnique({
    where: { id: accountId },
  });

  if (
    !account ||
    account.platform !== PlatformType.YOUTUBE ||
    !account.refreshToken
  ) {
    throw new Error('YouTube account or refresh token not found');
  }

  const oauth = getOAuthClient();

  oauth.setCredentials({
    refresh_token: decryptToken(account.refreshToken),
  });

  const { credentials } = await oauth.refreshAccessToken();

  if (!credentials.access_token) {
    throw new Error('Google token refresh failed');
  }

  await prisma.socialAccount.update({
    where: { id: account.id },
    data: {
      accessToken: encryptToken(credentials.access_token),
      tokenExpiresAt: credentials.expiry_date
        ? new Date(credentials.expiry_date)
        : null,
    },
  });

  return credentials.access_token;
}

export async function syncYouTubeAccount(userId: string) {
  const account = await prisma.socialAccount.findFirst({
    where: {
      userId,
      platform: PlatformType.YOUTUBE,
    },
  });

  if (!account) {
    throw new Error('No connected YouTube account found');
  }

  if (!account.accessToken) {
    throw new Error('YouTube access token is missing');
  }

  let accessToken: string;

  const tokenNeedsRefresh =
    !account.tokenExpiresAt ||
    account.tokenExpiresAt.getTime() <= Date.now() + 60_000;

  if (tokenNeedsRefresh) {
    accessToken = await refreshYouTubeAccessToken(account.id);
  } else {
    accessToken = decryptToken(account.accessToken);
  }

  const oauth = getOAuthClient();

  oauth.setCredentials({
    access_token: accessToken,
    ...(account.refreshToken
      ? { refresh_token: decryptToken(account.refreshToken) }
      : {}),
    ...(account.tokenExpiresAt
      ? { expiry_date: account.tokenExpiresAt.getTime() }
      : {}),
  });

  const youtube = google.youtube({
    version: 'v3',
    auth: oauth,
  });

  const channelResponse = await youtube.channels.list({
    part: ['snippet', 'statistics', 'contentDetails'],
    id: [account.platformUserId],
  });

  const channel = channelResponse.data.items?.[0];

  if (!channel) {
    throw new Error('Unable to retrieve the connected YouTube channel');
  }

  const subscriberCount = channel.statistics?.subscriberCount;
  const channelViews = channel.statistics?.viewCount;

  await prisma.audienceMetric.create({
    data: {
      socialAccountId: account.id,
      followers: Number(subscriberCount ?? 0),
      following: 0,
      totalViews: BigInt(channelViews ?? 0),
    },
  });

  const uploadsPlaylistId =
    channel.contentDetails?.relatedPlaylists?.uploads;

  let importedVideos = 0;

  if (uploadsPlaylistId) {
    const adapter = new YouTubeAdapter();
    let pageToken: string | undefined;

    do {
      const playlist = await youtube.playlistItems.list({
        part: ['contentDetails'],
        playlistId: uploadsPlaylistId,
        maxResults: 50,
        pageToken,
      });

      const videoIds = (playlist.data.items ?? [])
        .map((item) => item.contentDetails?.videoId)
        .filter((id): id is string => Boolean(id));

      if (videoIds.length > 0) {
        const videos = await youtube.videos.list({
          part: ['snippet', 'statistics', 'contentDetails'],
          id: videoIds,
        });

        for (const video of videos.data.items ?? []) {
          if (!video.id) continue;

          const normalized = adapter.normalizePost({
            id: video.id,
            snippet: {
              title: video.snippet?.title ?? undefined,
              description: video.snippet?.description ?? undefined,
              publishedAt: video.snippet?.publishedAt ?? undefined,
              thumbnails: {
                high: {
                  url: video.snippet?.thumbnails?.high?.url ?? undefined,
                },
                medium: {
                  url: video.snippet?.thumbnails?.medium?.url ?? undefined,
                },
              },
            },
            statistics: {
              viewCount: video.statistics?.viewCount ?? undefined,
              likeCount: video.statistics?.likeCount ?? undefined,
              commentCount: video.statistics?.commentCount ?? undefined,
            },
          });

          const post = await prisma.post.upsert({
            where: {
              socialAccountId_platformPostId: {
                socialAccountId: account.id,
                platformPostId: normalized.platformPostId,
              },
            },
            update: {
              caption: normalized.caption,
              publishedAt: normalized.publishedAt,
              permalink: normalized.permalink,
              thumbnailUrl: normalized.thumbnailUrl,
              mediaType: MediaType.VIDEO,
            },
            create: {
              socialAccountId: account.id,
              platformPostId: normalized.platformPostId,
              caption: normalized.caption,
              publishedAt: normalized.publishedAt,
              permalink: normalized.permalink,
              thumbnailUrl: normalized.thumbnailUrl,
              mediaType: MediaType.VIDEO,
            },
          });

          await prisma.postMetric.create({
            data: {
              postId: post.id,
              ...normalized.metrics,
            },
          });

          importedVideos++;
        }
      }

      pageToken = playlist.data.nextPageToken ?? undefined;
    } while (pageToken);
  }

  return {
    accountId: account.id,
    channelName: channel.snippet?.title ?? account.displayName,
    subscriberCount: subscriberCount ?? null,
    importedVideos,
    syncedAt: new Date().toISOString(),
  };
}
