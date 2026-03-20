import axios from 'axios';

const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';

export async function getStatus() {
  const { data } = await axios.get(`${BACKEND_URL}/study/status`);
  return data as { enabled: boolean };
}

export async function setStudyMode(enabled: boolean) {
  await axios.post(`${BACKEND_URL}/study/mode`, { enabled });
}

export async function unlock(code: string) {
  const { data } = await axios.post(`${BACKEND_URL}/study/unlock`, { code });
  return data as { unlocked: boolean };
}

export async function checkVideo(url: string) {
  const { data } = await axios.post(`${BACKEND_URL}/videos/check`, { url });
  return data as { decision: 'allow' | 'block'; reason?: string };
}

export interface StudyVideo {
  videoId: string;
  title: string;
  author: string;
  authorId: string;
  viewCount: number;
  lengthSeconds: number;
  publishedText: string;
  videoThumbnails: { quality: string; url: string; width: number; height: number }[];
  url: string;
}

export async function searchStudyVideos(q: string, maxResults = 30, pageToken?: string) {
  const { data } = await axios.get(`${BACKEND_URL}/videos/search`, {
    params: { q, max_results: maxResults, pageToken },
  });
  return data as { videos: StudyVideo[]; blocked: boolean; nextPageToken?: string };
}

export async function getStudyHome(maxResults = 24, pageToken?: string) {
  const { data } = await axios.get(`${BACKEND_URL}/videos/home`, {
    params: { max_results: maxResults, pageToken },
  });
  return data as { videos: StudyVideo[]; blocked: boolean; nextPageToken?: string };
}

