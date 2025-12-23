'use client';

import { useState, useEffect, useMemo, memo } from 'react';
import { supabase, getBrowserFingerprint } from '@/lib/supabase';
import { Sidebar } from '@/components/Sidebar';

interface MailSite {
  id: string;
  name: string;
  url: string;
  description: string;
  logo_url?: string;
  is_recommended: boolean;
  sort_order: number;
}

const ICON_PATHS: Record<string, React.ReactElement> = {
  search: <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>,
  star: <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>,
  starOutline: <path d="M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/>,
  open: <path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/>,
  close: <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>,
  sparkles: <path d="M7 11v2l-4 1 4 1v2l1-4-1-4zm5-7v4l-3 1 3 1v4l2-5-2-5zm5.66 2.94L15 6.26l.66-2.94L18.34 6l2.66.68-2.66.68-.68 2.58-.66-2.94zM15 18l-2-3 2-3 2 3-2 3z"/>
};

const Icon = memo(({ name, className = "w-6 h-6" }: { name: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">{ICON_PATHS[name]}</svg>
));
Icon.displayName = 'Icon';

const haptic = (duration: number = 15) => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(duration);
  }
};

const MailSiteCard = memo(({ site, isFavorited, onToggleFavorite }: {
  site: MailSite;
  isFavorited: boolean;
  onToggleFavorite: (siteId: string) => void;
}) => {
  return (
    <div className="bg-black/30 rounded-[16px] overflow-hidden border border-white/20 shadow-lg hover:bg-black/40 transition-all duration-200">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-[17px] font-bold text-white tracking-tight truncate">
                {site.name}
              </h3>
              {site.is_recommended && (
                <span className="shrink-0 px-2 py-0.5 bg-[#FF9500]/20 border border-[#FF9500]/30 rounded-full text-[11px] font-semibold text-[#FF9500]">
                  推荐
                </span>
              )}
            </div>
            <p className="text-[13px] text-white/60 line-clamp-2 leading-relaxed">
              {site.description}
            </p>
          </div>
          <button
            onClick={() => {
              haptic(30);
              onToggleFavorite(site.id);
            }}
            className="shrink-0 p-2 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all touch-manipulation"
            aria-label={isFavorited ? '取消收藏' : '收藏'}
          >
            <Icon
              name={isFavorited ? 'star' : 'starOutline'}
              className={`w-5 h-5 ${isFavorited ? 'text-[#FFD60A]' : 'text-white/60'}`}
            />
          </button>
        </div>

        <div className="flex items-center gap-2 mt-3">
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => haptic(20)}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-[#007AFF]/30 border border-[#007AFF]/40 rounded-[12px] text-[14px] font-semibold text-[#409CFF] hover:bg-[#007AFF]/40 active:scale-[0.98] transition-all touch-manipulation"
          >
            <Icon name="open" className="w-4 h-4" />
            <span>访问</span>
          </a>
        </div>
      </div>
    </div>
  );
});
MailSiteCard.displayName = 'MailSiteCard';

export default function MailPage() {
  const [sites, setSites] = useState<MailSite[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [bgLoaded, setBgLoaded] = useState(false);
  const [ipInfo, setIpInfo] = useState({ ip: '...', country: 'US' });

  useEffect(() => {
    loadData();
    loadIpInfo();
  }, []);

  const loadIpInfo = async () => {
    try {
      const response = await fetch('/api/ip-info');
      const data = await response.json();
      setIpInfo({ ip: data.ip || '未知', country: data.country || 'US' });
    } catch (error) {
      console.error('Failed to load IP info:', error);
    }
  };

  const loadData = async () => {
    try {
      const fingerprint = getBrowserFingerprint();

      const [sitesResponse, favoritesResponse] = await Promise.all([
        supabase.from('temp_mail_sites').select('*').order('sort_order', { ascending: false }),
        supabase.from('user_favorites').select('site_id').eq('user_fingerprint', fingerprint)
      ]);

      if (sitesResponse.data) {
        setSites(sitesResponse.data);
      }

      if (favoritesResponse.data) {
        setFavorites(new Set(favoritesResponse.data.map(f => f.site_id)));
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleFavorite = async (siteId: string) => {
    const fingerprint = getBrowserFingerprint();
    const isFavorited = favorites.has(siteId);

    setFavorites(prev => {
      const next = new Set(prev);
      if (isFavorited) {
        next.delete(siteId);
      } else {
        next.add(siteId);
      }
      return next;
    });

    try {
      if (isFavorited) {
        await supabase
          .from('user_favorites')
          .delete()
          .eq('user_fingerprint', fingerprint)
          .eq('site_id', siteId);
      } else {
        await supabase
          .from('user_favorites')
          .insert({ user_fingerprint: fingerprint, site_id: siteId });
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      setFavorites(prev => {
        const next = new Set(prev);
        if (isFavorited) {
          next.add(siteId);
        } else {
          next.delete(siteId);
        }
        return next;
      });
    }
  };

  const filteredSites = useMemo(() => {
    if (!searchQuery.trim()) return sites;
    const query = searchQuery.toLowerCase();
    return sites.filter(site =>
      site.name.toLowerCase().includes(query) ||
      site.description.toLowerCase().includes(query) ||
      site.url.toLowerCase().includes(query)
    );
  }, [sites, searchQuery]);

  const recommendedSites = useMemo(() =>
    filteredSites.filter(s => s.is_recommended),
    [filteredSites]
  );

  const otherSites = useMemo(() =>
    filteredSites.filter(s => !s.is_recommended),
    [filteredSites]
  );

  return (
    <div className="min-h-screen relative font-sans text-white pb-10 selection:bg-blue-400/30 overflow-x-hidden">

      {/* 背景层 */}
      <div className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#312e81]">
        <img
          src="https://loliapi.com/acg/"
          alt="background"
          className={`w-full h-full object-cover transition-opacity duration-1000 ${bgLoaded ? 'opacity-100' : 'opacity-0'}`}
          loading="eager"
          onLoad={() => setBgLoaded(true)}
        />
      </div>

      {/* 侧边栏 */}
      <Sidebar />

      {/* 内容层 */}
      <div className="relative z-10">

        {/* 头部 */}
        <header className="fixed top-0 left-0 right-0 h-[52px] z-40 flex items-center justify-between px-4 pt-2">
          <h1 className="text-[17px] font-semibold text-white tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] select-none">
            脸书小助手
          </h1>

          <div className="flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-full bg-black/40 border border-white/20 shadow-lg mr-12">
            <div className="w-1.5 h-1.5 rounded-full bg-[#34C759] shadow-[0_0_6px_rgba(52,199,89,1)] animate-pulse" />
            <span className="text-[11px] font-semibold text-white/95 font-mono tracking-tight drop-shadow-md">
              {ipInfo.ip}
            </span>
          </div>
        </header>

        {/* 主内容 */}
        <main className="max-w-[920px] mx-auto px-5 pt-20 pb-10 space-y-6">

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-32 space-y-4">
              <div className="w-8 h-8 border-[3px] border-white/20 border-t-[#007AFF] rounded-full animate-spin drop-shadow-lg" />
              <p className="text-white/60 text-sm">加载中...</p>
            </div>
          ) : (
            <>
              {/* 搜索框 */}
              <div className="sticky top-[60px] z-30 bg-black/30 backdrop-blur-xl border border-white/20 rounded-[16px] p-4 shadow-xl">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Icon name="search" className="w-5 h-5 text-white/40" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索临时邮箱..."
                    className="w-full pl-11 pr-10 py-3 bg-black/30 border border-white/10 rounded-[12px] text-[16px] text-white placeholder-white/40 focus:ring-2 focus:ring-white/20 focus:bg-black/40 transition-colors caret-[#007AFF] outline-none"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => {
                        haptic(20);
                        setSearchQuery('');
                      }}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center touch-manipulation active:scale-90 transition-transform"
                    >
                      <div className="bg-white/20 rounded-full p-1">
                        <Icon name="close" className="w-3.5 h-3.5 text-white" />
                      </div>
                    </button>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between text-[13px]">
                  <span className="text-white/60">
                    找到 {filteredSites.length} 个结果
                  </span>
                  <span className="text-[#FFD60A]">
                    {favorites.size} 个收藏
                  </span>
                </div>
              </div>

              {/* 推荐邮箱 */}
              {recommendedSites.length > 0 && (
                <section>
                  <div className="flex items-center gap-2 mb-3 pl-1">
                    <Icon name="sparkles" className="w-5 h-5 text-[#FF9500]" />
                    <h2 className="text-[15px] font-bold text-white/90 uppercase tracking-wide drop-shadow-md">
                      推荐邮箱
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {recommendedSites.map(site => (
                      <MailSiteCard
                        key={site.id}
                        site={site}
                        isFavorited={favorites.has(site.id)}
                        onToggleFavorite={toggleFavorite}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* 全部邮箱 */}
              {otherSites.length > 0 && (
                <section>
                  <h2 className="text-[15px] font-bold text-white/80 uppercase tracking-wide mb-3 pl-1 drop-shadow-md">
                    全部邮箱
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {otherSites.map(site => (
                      <MailSiteCard
                        key={site.id}
                        site={site}
                        isFavorited={favorites.has(site.id)}
                        onToggleFavorite={toggleFavorite}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* 无结果 */}
              {filteredSites.length === 0 && (
                <div className="text-center py-20">
                  <p className="text-white/40 text-[15px]">未找到匹配的邮箱</p>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
}
