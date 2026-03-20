import React, { useEffect, useState, useRef, useCallback } from 'react';
import { getStudyHome, searchStudyVideos, type StudyVideo } from '../lib/api';

interface Props {
  studyModeEnabled: boolean;
}

function formatViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`;
  return `${n} views`;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function getThumbnailUrl(thumbnails: StudyVideo['videoThumbnails']): string {
  if (!thumbnails?.length) return '';
  const hq = thumbnails.find((t) => t.quality === 'medium' || t.quality === 'high');
  return (hq || thumbnails[0]).url;
}

function stringToColor(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const color = Math.floor(Math.abs((Math.sin(hash) * 10000) % 1 * 16777215)).toString(16);
  return '#' + '000000'.substring(0, 6 - color.length) + color;
}

const MenuIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current"><path d="M21 6H3V5h18v1zm0 5H3v1h18v-1zm0 6H3v1h18v-1z"></path></svg>
);
const SearchIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M20.87 20.17l-5.59-5.59C16.35 13.35 17 11.75 17 10c0-3.87-3.13-7-7-7s-7 3.13-7 7 3.13 7 7 7c1.75 0 3.35-.65 4.58-1.71l5.59 5.59.7-.7zM10 16c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"></path></svg>
);
const MicIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current"><path d="M12 3c-1.66 0-3 1.34-3 3v6c0 1.66 1.34 3 3 3s3-1.34 3-3V6c0-1.66-1.34-3-3-3zm0 13.5c-2.48 0-4.5-2.02-4.5-4.5H6c0 3.01 2.25 5.5 5.14 5.92V21h1.72v-3.08c2.89-.42 5.14-2.91 5.14-5.92h-1.5c0 2.48-2.02 4.5-4.5 4.5z"></path></svg>
);

const VideoCard: React.FC<{
  video: StudyVideo;
  onClick: () => void;
}> = ({ video, onClick }) => (
  <div onClick={onClick} className="flex flex-col gap-3 cursor-pointer group w-full">
    <div className="relative aspect-video rounded-xl overflow-hidden bg-white/5">
      <img
        src={getThumbnailUrl(video.videoThumbnails)}
        alt=""
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
      />
      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 text-xs font-medium bg-black/80 text-white rounded shrink-0">
        {formatDuration(video.lengthSeconds)}
      </span>
    </div>
    <div className="flex gap-3 px-1">
      <div 
        className="w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center text-white text-base font-medium mt-0.5" 
        style={{ backgroundColor: stringToColor(video.author) }}
      >
        {video.author.charAt(0).toUpperCase()}
      </div>
      <div className="flex flex-col pr-6">
        <h3 className="text-base font-semibold text-[#f1f1f1] leading-tight line-clamp-2" title={video.title}>{video.title}</h3>
        <p className="text-sm text-[#aaaaaa] mt-1 hover:text-white transition-colors">{video.author}</p>
        <p className="text-sm text-[#aaaaaa]">{formatViews(video.viewCount)} • {video.publishedText || 'Recently'}</p>
      </div>
    </div>
  </div>
);

export const StudyYouTube: React.FC<Props> = ({ studyModeEnabled }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [videos, setVideos] = useState<StudyVideo[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<StudyVideo | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Use YouTube embed URL
  const embedUrl = selectedVideo
    ? `https://www.youtube-nocookie.com/embed/${selectedVideo.videoId}?autoplay=1&rel=0`
    : null;

  // Initial Data Fetch
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setVideos([]);
    setNextPageToken(null);

    const fetchData = async () => {
      try {
        if (searchQuery.trim()) {
          const res = await searchStudyVideos(searchQuery.trim());
          if (!cancelled) {
            setVideos(res.videos);
            setBlocked(res.blocked);
            setNextPageToken(res.nextPageToken || null);
          }
        } else {
          const res = await getStudyHome();
          if (!cancelled) {
            setVideos(res.videos);
            setBlocked(false);
            setNextPageToken(res.nextPageToken || null);
          }
        }
      } catch {
        if (!cancelled) {
          setError('Could not load videos. Is the backend running?');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchData();
    return () => { cancelled = true; };
  }, [searchQuery]);

  // Infinite Scroll Trigger
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useCallback((node: HTMLDivElement | null) => {
    if (loading || isFetchingMore) return;
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(async entries => {
      if (entries[0].isIntersecting && nextPageToken) {
        setIsFetchingMore(true);
        try {
          if (searchQuery.trim()) {
            const res = await searchStudyVideos(searchQuery.trim(), 30, nextPageToken);
            setVideos(prev => [...prev, ...res.videos]);
            setNextPageToken(res.nextPageToken || null);
          } else {
            const res = await getStudyHome(24, nextPageToken);
            setVideos(prev => [...prev, ...res.videos]);
            setNextPageToken(res.nextPageToken || null);
          }
        } catch {
          console.error("Failed to fetch more videos");
        } finally {
          setIsFetchingMore(false);
        }
      }
    }, { rootMargin: '200px' });

    if (node) observerRef.current.observe(node);
  }, [loading, isFetchingMore, nextPageToken, searchQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  return (
    <div className="flex flex-col h-full bg-[#0f0f0f] text-white font-sans overflow-hidden">
      {/* Top Header */}
      <header className="flex-shrink-0 flex items-center justify-between px-4 h-14 bg-[#0f0f0f] z-50">
        <div className="flex items-center gap-4">
          <button className="p-2 hover:bg-white/10 rounded-full transition-colors hidden md:block">
            <MenuIcon />
          </button>
          <div 
            className="flex items-center gap-1 cursor-pointer"
            onClick={() => { setSearchInput(''); setSearchQuery(''); }}
          >
            <div className="bg-red-600 text-white rounded-lg px-2 flex items-center justify-center font-bold tracking-tighter text-lg leading-6 h-6 w-8 mr-1">
              <span className="leading-none" style={{ marginTop: '-2px' }}>▶</span>
            </div>
            <span className="text-xl font-bold tracking-tight">StudyTube</span>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-[720px] mx-10 ml-8 md:ml-24">
          <div className="flex flex-1 rounded-full border border-[#303030] bg-[#121212] ml-4 md:ml-0 shadow-inner overflow-hidden flex-row">
            <div className="hidden md:flex items-center pl-4 pr-2 text-[#888888]">
              <SearchIcon />
            </div>
            <input
              type="text"
              placeholder="Search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="flex-1 bg-transparent px-4 py-2 text-base outline-none custom-placeholder text-[#f1f1f1] w-full"
            />
            <button
              type="submit"
              className="px-5 bg-[#222222] border-l border-[#303030] hover:bg-[#303030] transition-colors flex items-center justify-center"
            >
              <SearchIcon />
            </button>
          </div>
          <button type="button" className="p-2.5 bg-[#181818] hover:bg-[#252525] rounded-full shrink-0 flex items-center justify-center transition-colors">
            <MicIcon />
          </button>
        </form>

        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center font-medium text-sm">
            U
          </div>
        </div>
      </header>

      {/* Body Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-20 lg:w-[240px] flex-shrink-0 flex flex-col hover:overflow-y-auto overflow-hidden custom-scrollbar bg-[#0f0f0f] pb-4 px-3 pt-3 hidden md:flex">
          <div className="flex flex-col gap-1 items-center lg:items-start lg:pl-3 w-full p-2 lg:p-3 hover:bg-white/10 rounded-lg cursor-pointer bg-white/10 text-[#f1f1f1]">
             <svg className="w-6 h-6 fill-current mb-1 lg:mb-0 lg:mr-4 lg:float-left" viewBox="0 0 24 24"><path d="M4 21V10.08l8-6.96 8 6.96V21h-6v-6h-4v6H4z"></path></svg>
             <span className="text-[10px] lg:text-sm font-medium">Home</span>
          </div>
          <div className="flex flex-col gap-1 items-center lg:items-start lg:pl-3 w-full p-2 lg:p-3 hover:bg-white/10 rounded-lg cursor-pointer text-[#f1f1f1]">
             <svg className="w-6 h-6 fill-current mb-1 lg:mb-0 lg:mr-4 lg:float-left" viewBox="0 0 24 24"><path d="M10 14.65v-5.3L15 12l-5 2.65zm7.77-4.33c-.77-.32-1.2-.5-1.2-.5L19 8.6c.76-1.56.24-3.48-1.2-4.22-1.44-.73-3.23-.21-3.95 1.25l-8.4 17.5c-.75 1.56-.23 3.48 1.22 4.22 1.45.74 3.24.21 3.96-1.26L16 23.3c.02-.02.04-.04.06-.06.77.32 1.2.5 1.2.5L15 25.4c-.75 1.55-.24 3.48 1.2 4.22 1.4-1.24.23-3.2.22-3.92-1.25l8.4-17.5c.76-1.56.25-3.48-1.22-4.22z" transform="translate(-1.5,-1.5) scale(0.9)"></path></svg>
             <span className="text-[10px] lg:text-sm">Shorts</span>
          </div>
          <div className="flex flex-col gap-1 items-center lg:items-start lg:pl-3 w-full p-2 lg:p-3 hover:bg-white/10 rounded-lg cursor-pointer text-[#f1f1f1]">
             <svg className="w-6 h-6 fill-current mb-1 lg:mb-0 lg:mr-4 lg:float-left" viewBox="0 0 24 24"><path d="M10 18v-6l5 3-5 3zm7-15H7v1h10V3zm3 3H4v1h16V6zm2 3H2v12h20V9zM3 10h18v10H3V10z"></path></svg>
             <span className="text-[10px] lg:text-sm truncate">Subscriptions</span>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto w-full custom-scrollbar relative bg-[#0f0f0f]" id="scroll-container">
          {/* Filter Chips */}
          <div className="sticky top-0 bg-[#0f0f0f]/95 z-40 py-3 px-4 flex gap-3 h-14 items-center">
            <button className="bg-white text-black px-3 py-1.5 rounded-lg text-sm font-medium transition-colors">All</button>
            <button className="bg-white/10 text-[#f1f1f1] hover:bg-white/20 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors">Podcasts</button>
            <button className="bg-white/10 text-[#f1f1f1] hover:bg-white/20 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors">Computer Science</button>
            <button className="bg-white/10 text-[#f1f1f1] hover:bg-white/20 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors">Mathematics</button>
          </div>

          <div className="px-4 pb-8">
            {error && (
              <div className="mb-4 mt-2 p-4 rounded-xl bg-red-900/30 border border-red-700/50 text-red-200 text-sm">
                {error}
              </div>
            )}

            {blocked ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="text-6xl mb-4">🚫</div>
                <h2 className="text-xl font-semibold text-white">No study content found</h2>
                <p className="text-[#aaaaaa] mt-3 max-w-md">
                  This search may contain entertainment content only. Entertainment videos are blocked in Study Mode.
                </p>
                <button 
                  onClick={() => { setSearchInput(''); setSearchQuery(''); }}
                  className="mt-6 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-full font-medium"
                >
                  Return to Home
                </button>
              </div>
            ) : videos.length === 0 && !loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <p className="text-[#aaaaaa]">
                  {searchQuery ? 'No study videos match your search.' : 'No study videos available right now.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-y-10 gap-x-4 pt-4">
                {videos.map((v, i) => (
                  <VideoCard key={v.videoId + "-" + i} video={v} onClick={() => setSelectedVideo(v)} />
                ))}
                
                {/* Skeletons when loading initially */}
                {loading && Array.from({ length: 12 }).map((_, i) => (
                  <div key={'skeleton'+i} className="flex flex-col gap-3 w-full animate-pulse">
                    <div className="aspect-video bg-[#222222] rounded-xl" />
                    <div className="flex gap-3 px-1">
                      <div className="w-9 h-9 bg-[#222222] rounded-full shrink-0 mt-1" />
                      <div className="flex flex-col gap-2 w-full mt-1">
                        <div className="h-4 bg-[#222222] rounded w-full" />
                        <div className="h-4 bg-[#222222] rounded w-3/4" />
                        <div className="h-3 bg-[#222222] rounded w-1/2 mt-1" />
                      </div>
                    </div>
                  </div>
                ))}

                {/* Infinite scroll observer target */}
                {!loading && <div ref={loadMoreRef} className="col-span-full h-10 w-full flex items-center justify-center">
                   {isFetchingMore && (
                     <div className="w-6 h-6 border-2 border-[#aaaaaa] border-t-transparent rounded-full animate-spin" />
                   )}
                </div>}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Video player overlay */}
      {embedUrl && selectedVideo && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col">
          <div className="flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent absolute top-0 w-full z-10 pointer-events-none">
            <span className="text-white font-medium text-lg pointer-events-auto truncate max-w-3xl drop-shadow-md">
              {selectedVideo.title}
            </span>
            <button
              onClick={() => setSelectedVideo(null)}
              className="text-white hover:bg-white/20 p-2 rounded-full pointer-events-auto backdrop-blur-sm"
            >
              <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"/></svg>
            </button>
          </div>
          <iframe
            src={embedUrl}
            title={selectedVideo.title}
            className="w-full h-full flex-1"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      )}
    </div>
  );
};
