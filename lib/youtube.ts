import { z } from 'zod';

const statistics = z.object({
  items: z.array(z.object({
    statistics: z.object({ subscriberCount: z.string().regex(/^\d+$/).optional(), hiddenSubscriberCount: z.boolean().optional() }),
  })).optional(),
});

export function channelQuery(input: string): Record<string, string> | null {
  const value = input.trim();
  if (/^@[\p{L}\p{N}_.-]{1,50}$/u.test(value)) return {forHandle: value};
  const url = URL.parse(value);
  if (!url || url.protocol !== 'https:' || !['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname) || url.username || url.password || url.port) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  const first = parts[0];
  if (first?.startsWith('@')) {
    try {
      const handle = decodeURIComponent(first);
      if (/^@[\p{L}\p{N}_.-]{1,50}$/u.test(handle)) return {forHandle: handle};
    } catch { return null; }
  }
  if (first === 'channel' && /^UC[A-Za-z0-9_-]{22}$/.test(parts[1] || '')) return {id: parts[1]};
  return null;
}

export async function youtubeSubscriberCount(input: string) {
  const channel = channelQuery(input);
  if (!channel) return {error:'Use a YouTube channel link or @handle.'} as const;
  const key = process.env.YOUTUBE_DATA_API_KEY;
  if (!key) return {error:'YouTube lookup needs a server API key. You can enter the count manually.'} as const;

  const endpoint = new URL('https://www.googleapis.com/youtube/v3/channels');
  endpoint.search = new URLSearchParams({...channel,part:'statistics',key}).toString();
  try {
    const response = await fetch(endpoint,{signal:AbortSignal.timeout(6000),next:{revalidate:3600}});
    if (!response.ok) return {error:'YouTube lookup is unavailable. Try again later.'} as const;
    const result = statistics.safeParse(await response.json());
    const info = result.data?.items?.[0]?.statistics;
    if (!info || info.hiddenSubscriberCount || info.subscriberCount === undefined) {
      return {error:'This channel did not return a public subscriber count.'} as const;
    }
    return {count:Number(info.subscriberCount)} as const;
  } catch {
    return {error:'YouTube lookup is unavailable. Try again later.'} as const;
  }
}

const unsigned = z.string().regex(/^\d+$/);
const mediaChannel = z.object({items:z.array(z.object({
  statistics:z.object({subscriberCount:unsigned.optional(),hiddenSubscriberCount:z.boolean().optional()}).optional(),
  contentDetails:z.object({relatedPlaylists:z.object({uploads:z.string()})}).optional(),
}))});
const uploadList = z.object({items:z.array(z.object({
  contentDetails:z.object({videoId:z.string()}),
}))});
const videoList = z.object({items:z.array(z.object({
  statistics:z.object({viewCount:unsigned.optional(),likeCount:unsigned.optional(),commentCount:unsigned.optional()}).optional(),
}))});

async function youtubeData<T>(resource:string, query:Record<string,string>, key:string, schema:z.ZodType<T>) {
  const endpoint = new URL('https://www.googleapis.com/youtube/v3/'+resource);
  endpoint.search = new URLSearchParams({...query,key}).toString();
  try {
    const response = await fetch(endpoint,{signal:AbortSignal.timeout(4000),next:{revalidate:3600}});
    if (!response.ok) return null;
    const result = schema.safeParse(await response.json());
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export async function youtubeMediaMetrics(link:string) {
  const channel = channelQuery(link);
  const key = process.env.YOUTUBE_DATA_API_KEY;
  if (!channel || !key) return null;

  const result = await youtubeData('channels',{...channel,part:'statistics,contentDetails'},key,mediaChannel);
  const profile = result?.items[0];
  if (!profile) return null;

  const statistics = profile.statistics;
  const subscribers = statistics?.hiddenSubscriberCount || statistics?.subscriberCount === undefined
    ? null : Number(statistics.subscriberCount);
  const uploads = profile.contentDetails?.relatedPlaylists.uploads;
  const recent = uploads
    ? await youtubeData('playlistItems',{part:'contentDetails',maxResults:'10',playlistId:uploads},key,uploadList)
    : null;
  const ids = recent?.items.map(item=>item.contentDetails.videoId) ?? [];
  const videos = ids.length
    ? await youtubeData('videos',{part:'statistics',id:ids.join(',')},key,videoList)
    : null;
  const measured = videos?.items.flatMap(({statistics:video})=>
    video?.viewCount !== undefined && video.likeCount !== undefined && video.commentCount !== undefined
      ? [{views:Number(video.viewCount),interactions:Number(video.likeCount)+Number(video.commentCount)}]
      : []
  ) ?? [];
  const views = measured.reduce((sum,video)=>sum+video.views,0);
  const interactions = measured.reduce((sum,video)=>sum+video.interactions,0);
  return {subscribers,engagementRate:views > 0 ? interactions / views * 100 : null,videoCount:measured.length};
}
