'use client';

import { useState, memo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ICON_PATHS: Record<string, React.ReactElement> = {
  home: <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>,
  mail: <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>,
  star: <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>,
  menu: <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>,
  close: <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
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

const menuItems = [
  { path: '/', icon: 'home', label: '身份生成' },
  { path: '/mail', icon: 'mail', label: '邮箱大全' },
  { path: '/favorites', icon: 'star', label: '我的收藏' }
];

export const Sidebar = memo(() => {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const toggleSidebar = () => {
    haptic(20);
    setIsOpen(prev => !prev);
  };

  return (
    <>
      {/* 菜单按钮 */}
      <button
        onClick={toggleSidebar}
        className="fixed top-3 right-3 z-[60] bg-black/40 backdrop-blur-xl border border-white/20 p-2.5 rounded-full text-white/90 shadow-lg active:scale-95 transition-all touch-manipulation"
        aria-label="菜单"
      >
        <Icon name={isOpen ? 'close' : 'menu'} className="w-5 h-5" />
      </button>

      {/* 遮罩层 */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[50] bg-black/50 backdrop-blur-sm transition-opacity duration-300"
          onClick={toggleSidebar}
        />
      )}

      {/* 侧边栏 */}
      <div
        className={`fixed top-0 right-0 h-full w-64 z-[55] bg-black/40 backdrop-blur-xl border-l border-white/20 shadow-2xl transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="pt-20 px-4 space-y-2">
          {menuItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => {
                  haptic(30);
                  setIsOpen(false);
                }}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 touch-manipulation ${
                  isActive
                    ? 'bg-white/20 border border-white/30 text-white shadow-lg'
                    : 'bg-transparent text-white/70 hover:bg-white/10 active:bg-white/15'
                }`}
              >
                <Icon name={item.icon} className="w-5 h-5" />
                <span className="text-[16px] font-medium tracking-tight drop-shadow-md">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* 底部信息 */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
          <a
            href="https://t.me/fang180"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => haptic(20)}
            className="flex items-center justify-center gap-2 text-[13px] text-white/60 hover:text-white/80 transition-colors touch-manipulation"
          >
            <span>加入 Telegram 频道</span>
          </a>
        </div>
      </div>
    </>
  );
});
Sidebar.displayName = 'Sidebar';
