'use client';
import React from 'react';

interface AvatarWithStatusProps {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  statusEmoji?: string;
  statusText?: string;
  gradient?: string;
  className?: string;
}

const GRADIENTS = [
  'from-violet-500 to-purple-700',
  'from-blue-500 to-cyan-600',
  'from-emerald-500 to-teal-600',
  'from-orange-500 to-amber-600',
  'from-rose-500 to-pink-600',
  'from-indigo-500 to-blue-600',
  'from-fuchsia-500 to-pink-600',
  'from-sky-500 to-blue-600',
];

export function getAvatarGradient(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return GRADIENTS[Math.abs(h) % GRADIENTS.length];
}

const SIZE_MAP = {
  xs: { avatar: 'h-5 w-5 rounded-md text-[10px]', emoji: '-top-1.5 -right-1.5 text-[8px]' },
  sm: { avatar: 'h-7 w-7 rounded-lg text-[10px]', emoji: '-top-1.5 -right-1.5 text-[9px]' },
  md: { avatar: 'h-9 w-9 rounded-xl text-sm', emoji: '-top-1.5 -right-1.5 text-[11px]' },
  lg: { avatar: 'h-12 w-12 rounded-2xl text-base', emoji: '-top-2 -right-2 text-[13px]' },
};

export function AvatarWithStatus({
  name,
  size = 'md',
  statusEmoji,
  statusText,
  gradient,
  className = '',
}: AvatarWithStatusProps) {
  const grad = gradient || getAvatarGradient(name);
  const sz = SIZE_MAP[size];
  const initials = name.slice(0, 2).toUpperCase();

  return (
    <div className={`relative shrink-0 ${className}`}>
      <div className={`${sz.avatar} bg-gradient-to-tr ${grad} flex items-center justify-center font-black text-white`}>
        {initials}
      </div>
      {statusEmoji && (
        <span
          className={`absolute ${sz.emoji} bg-[#18111c] rounded-full p-0.5 border border-white/10 leading-none select-none`}
          title={statusText}
        >
          {statusEmoji}
        </span>
      )}
    </div>
  );
}
