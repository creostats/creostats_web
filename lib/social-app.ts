const androidPackages: Readonly<Partial<Record<string,string>>> = {
  'youtube.com':'com.google.android.youtube',
  'youtu.be':'com.google.android.youtube',
  'facebook.com':'com.facebook.katana',
  'fb.watch':'com.facebook.katana',
  'snapchat.com':'com.snapchat.android',
  't.me':'org.telegram.messenger',
  'telegram.me':'org.telegram.messenger',
  'x.com':'com.twitter.android',
  'twitter.com':'com.twitter.android',
  'instagram.com':'com.instagram.android',
  'tiktok.com':'com.zhiliaoapp.musically',
  'vm.tiktok.com':'com.zhiliaoapp.musically',
  'wa.me':'com.whatsapp',
  'api.whatsapp.com':'com.whatsapp',
  'threads.net':'com.instagram.barcelona',
  'threads.com':'com.instagram.barcelona',
  'twitch.tv':'tv.twitch.android.app',
  'reddit.com':'com.reddit.frontpage',
  'pinterest.com':'com.pinterest',
  'discord.com':'com.discord',
  'discord.gg':'com.discord',
};

export function socialAppDestination(destination:string) {
  const url = URL.parse(destination);
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const host = url.hostname.replace(/^(www|m|mobile)\./,'');
  const app = Object.hasOwn(androidPackages,host) ? androidPackages[host] : undefined;
  return app ? {url,app} : null;
}
