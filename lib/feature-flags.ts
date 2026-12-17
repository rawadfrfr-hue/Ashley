/**
 * Centralized feature flag for the YouTube Video Downloader.
 *
 * Defaults to `false` (hidden / 404) for copyright & Search Console safety unless
 * explicitly enabled via environment variable:
 *   NEXT_PUBLIC_ENABLE_YOUTUBE_DOWNLOADER=true
 *
 * Note: The YouTube Transcript Extractor (`/youtube-transcript`) is independent
 * and remains enabled regardless of this flag.
 */
export function isYouTubeDownloaderEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_YOUTUBE_DOWNLOADER?.trim().toLowerCase() === 'true';
}
