export function youtubeThumbnail(link: string | undefined) {
  if (!link) return null;
  const url = URL.parse(link.trim());
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.port) return null;

  const [first, second] = url.pathname.split('/').filter(Boolean);
  let id: string | null | undefined;
  if (url.hostname === 'youtu.be') id = first;
  else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
    if (first === 'watch') id = url.searchParams.get('v');
    else if (['shorts', 'live', 'embed'].includes(first)) id = second;
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id)
    ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
    : null;
}
