'use client';

import { useState, useEffect, memo } from 'react';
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
  star: <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>,
  open: <path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/>,
  delete: <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>,
  heart: <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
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

const FavoriteCard = memo(({ site, onRemove }: {
  site: MailSite;
  onRemove: (siteId: string) => void;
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
              onRemove(site.id);
            }}
            className="shrink-0 p-2 rounded-full bg-white/10 hover:bg-red-500/20 active:scale-95 transition-all touch-manipulation"
            aria-label="取消收藏"
          >
            <Icon name="delete" className="w-5 h-5 text-white/60 hover:text-red-400" />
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
FavoriteCard.displayName = 'FavoriteCard';

export default function FavoritesPage() {
  const [favoriteSites, setFavoriteSites] = useState<MailSite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [bgLoaded, setBgLoaded] = useState(false);
  const [ipInfo, setIpInfo] = useState({ ip: '...', country: 'US' });

  useEffect(() => {
    loadFavorites();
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

  const loadFavorites = async () => {
    try {
      const fingerprint = getBrowserFingerprint();

      const { data, error } = await supabase
        .from('user_favorites')
        .select(`
          site_id,
          temp_mail_sites (*)
        `)
        .eq('user_fingerprint', fingerprint)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const sites = data
          .map(item => item.temp_mail_sites)
          .filter(Boolean) as unknown as MailSite[];
        setFavoriteSites(sites);
      }
    } catch (error) {
      console.error('Failed to load favorites:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const removeFavorite = async (siteId: string) => {
    setFavoriteSites(prev => prev.filter(site => site.id !== siteId));

    try {
      const fingerprint = getBrowserFingerprint();
      await supabase
        .from('user_favorites')
        .delete()
        .eq('user_fingerprint', fingerprint)
        .eq('site_id', siteId);
    } catch (error) {
      console.error('Failed to remove favorite:', error);
      loadFavorites();
    }
  };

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
              {/* 标题区域 */}
              <div className="bg-black/30 backdrop-blur-xl border border-white/20 rounded-[20px] p-6 shadow-xl">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 bg-[#FFD60A]/20 rounded-full">
                    <Icon name="star" className="w-6 h-6 text-[#FFD60A]" />
                  </div>
                  <h2 className="text-[24px] font-bold text-white tracking-tight drop-shadow-md">
                    我的收藏
                  </h2>
                </div>
                <p className="text-[14px] text-white/60 pl-[52px]">
                  已收藏 {favoriteSites.length} 个临时邮箱
                </p>
              </div>

              {/* 收藏列表 */}
              {favoriteSites.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {favoriteSites.map(site => (
                    <FavoriteCard
                      key={site.id}
                      site={site}
                      onRemove={removeFavorite}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-black/30 backdrop-blur-xl border border-white/20 rounded-[20px] p-12 shadow-xl text-center">
                  <div className="flex justify-center mb-4">
                    <div className="p-4 bg-white/5 rounded-full">
                      <Icon name="heart" className="w-12 h-12 text-white/30" />
                    </div>
                  </div>
                  <h3 className="text-[18px] font-semibold text-white/80 mb-2">
                    还没有收藏
                  </h3>
                  <p className="text-[14px] text-white/50 mb-6">
                    去邮箱大全页面收藏你喜欢的临时邮箱吧
                  </p>
                  <a
                    href="/mail"
                    onClick={() => haptic(30)}
                    className="inline-flex items-center gap-2 py-3 px-6 bg-[#007AFF]/30 border border-[#007AFF]/40 rounded-[14px] text-[15px] font-semibold text-[#409CFF] hover:bg-[#007AFF]/40 active:scale-[0.98] transition-all touch-manipulation"
                  >
                    <Icon name="star" className="w-5 h-5" />
                    <span>浏览邮箱大全</span>
                  </a>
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
