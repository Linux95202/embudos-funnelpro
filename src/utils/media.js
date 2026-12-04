/**
 * Parses a video URL (MP4/WebM, Google Drive, YouTube/Shorts, Vimeo, TikTok)
 * into a playable configuration for <video> or <iframe>.
 */
export function parseVideoUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return null;

  // Direct video files
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) || url.startsWith('data:video/')) {
    return { type: 'video', src: url, label: 'Video MP4' };
  }

  // Google Drive: https://drive.google.com/file/d/<ID>/view... or ?id=<ID>
  const driveMatch =
    url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
    url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  if (driveMatch) {
    return {
      type: 'iframe',
      src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      label: 'Google Drive',
    };
  }

  // YouTube / Shorts: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID
  const ytMatch =
    url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/i);
  if (ytMatch) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
      label: 'YouTube',
    };
  }

  // Vimeo: vimeo.com/123456
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch) {
    return {
      type: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      label: 'Vimeo',
    };
  }

  // TikTok: tiktok.com/@user/video/123456
  const tiktokMatch = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/i);
  if (tiktokMatch) {
    return {
      type: 'iframe',
      src: `https://www.tiktok.com/embed/v2/${tiktokMatch[1]}`,
      label: 'TikTok',
    };
  }

  // Fallback: treat any other URL as direct HTML5 video stream
  return { type: 'video', src: url, label: 'Video' };
}
