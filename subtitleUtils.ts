import type { SubtitleItem } from './types';

export type RawSubtitleTuple = [timestamp: string, es: string, hy: string];

export function parseTimestampToSeconds(timestamp: string): number {
  const parts = timestamp.split(':').map((part) => Number(part));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

export function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function buildSubtitles(raw: RawSubtitleTuple[]): SubtitleItem[] {
  return raw.map(([timestamp, es, hy], index) => ({
    id: index + 1,
    time: parseTimestampToSeconds(timestamp),
    timestamp,
    es,
    hy,
  }));
}
