import React from 'react';
import { SupplyId } from '../asteria/items';

export type SkillIconKey =
  | 'slash'
  | 'whirl'
  | 'shield'
  | 'slam'
  | 'leap'
  | 'dash'
  | 'dagger'
  | 'shadow'
  | 'bow'
  | 'fire'
  | 'ice'
  | 'arcane'
  | 'meteor'
  | 'lightning'
  | 'poison'
  | 'heal'
  | 'holy'
  | 'nova'
  | 'roar'
  | 'stone'
  | 'wind'
  | 'home';

export function SkillIconSvg({
  icon,
  className = 'w-6 h-6',
}: {
  icon: SkillIconKey;
  className?: string;
}) {
  switch (icon) {
    case 'slash':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M5 27L23 5L27 9L9 27H5Z" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.8" />
          <path d="M6 21C11 10 20 6 27 5" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M7 23L11 27" stroke="#E8B84E" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'whirl':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M16 4C23 4 28 9 28 16C28 21 24 26 18 27" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <path d="M16 28C9 28 4 23 4 16C4 11 8 6 14 5" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="16" cy="16" r="4" fill="#DC2626" stroke="#FEF08A" strokeWidth="1.5" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M16 3L27 7V15C27 22 22 27 16 29C10 27 5 22 5 15V7L16 3Z" fill="#3B82F6" stroke="#E2E8F0" strokeWidth="2" />
          <path d="M16 7V24M10 13H22" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'slam':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="13" y="13" width="6" height="14" rx="1.5" fill="#92400E" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="7" y="5" width="18" height="10" rx="2" fill="#94A3B8" stroke="#F8FAFC" strokeWidth="1.8" />
          <path d="M4 27L10 23M28 27L22 23M16 28V24" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'leap':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M5 24C10 10 19 8 27 12" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" strokeDasharray="3 2" />
          <path d="M21 6L28 12L21 17" fill="#FDE68A" stroke="#0F172A" strokeWidth="1.4" />
          <circle cx="8" cy="24" r="3.5" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.4" />
        </svg>
      );
    case 'dash':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M4 11H19M7 16H26M4 21H17" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M21 10L28 16L21 22" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
        </svg>
      );
    case 'dagger':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 26L14 10L18 14L6 26Z" fill="#A855F7" stroke="#F3E8FF" strokeWidth="1.5" />
          <path d="M26 26L18 10L14 14L26 26Z" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.5" />
          <circle cx="16" cy="8" r="2.5" fill="#F5D062" />
        </svg>
      );
    case 'shadow':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M16 4C9 8 6 16 9 26C13 24 19 24 23 26C26 16 23 8 16 4Z" fill="#312E81" stroke="#A78BFA" strokeWidth="1.8" />
          <circle cx="13" cy="15" r="1.8" fill="#E879F9" />
          <circle cx="19" cy="15" r="1.8" fill="#E879F9" />
        </svg>
      );
    case 'bow':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M10 5C21 10 21 22 10 27" stroke="#A16207" strokeWidth="3" strokeLinecap="round" />
          <path d="M10 5L10 27" stroke="#F8FAFC" strokeWidth="1.2" />
          <path d="M6 16H27" stroke="#4ADE80" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M22 12L28 16L22 20" fill="#86EFAC" />
        </svg>
      );
    case 'fire':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M16 3C21 10 26 14 24 22C22 27 18 29 16 29C12 29 8 25 8 19C8 14 12 10 16 3Z" fill="#EA580C" stroke="#FEF08A" strokeWidth="1.5" />
          <path d="M16 11C19 15 21 18 19 23C18 25 16 26 16 26C13 26 12 23 12 20C12 17 14 14 16 11Z" fill="#FDE047" />
        </svg>
      );
    case 'ice':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M16 3L25 13L16 29L7 13L16 3Z" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.8" />
          <path d="M16 3V29M7 13H25" stroke="#BAE6FD" strokeWidth="1.3" />
        </svg>
      );
    case 'arcane':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <circle cx="16" cy="16" r="10" stroke="#C084FC" strokeWidth="2" />
          <circle cx="16" cy="16" r="5" fill="#9333EA" stroke="#F3E8FF" strokeWidth="1.6" />
          <path d="M16 2V7M16 25V30M2 16H7M25 16H30" stroke="#E879F9" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'meteor':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 6L18 16" stroke="#F97316" strokeWidth="5" strokeLinecap="round" opacity="0.65" />
          <path d="M10 4L20 14" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="20" cy="21" r="7" fill="#DC2626" stroke="#FEF08A" strokeWidth="2" />
        </svg>
      );
    case 'lightning':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M19 3L7 18H16L13 29L25 14H16L19 3Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'poison':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <circle cx="16" cy="18" r="8" fill="#16A34A" stroke="#BBF7D0" strokeWidth="1.6" />
          <circle cx="12" cy="10" r="2.5" fill="#4ADE80" />
          <circle cx="20" cy="8" r="2" fill="#86EFAC" />
          <circle cx="14" cy="18" r="1.8" fill="#DCFCE7" />
        </svg>
      );
    case 'heal':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <circle cx="16" cy="16" r="11" fill="#15803D" stroke="#BBF7D0" strokeWidth="1.8" />
          <path d="M16 9V23M9 16H23" stroke="#F0FDF4" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'holy':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <circle cx="16" cy="16" r="6" fill="#FDE047" stroke="#FFFBEB" strokeWidth="1.5" />
          <path d="M16 3V8M16 24V29M3 16H8M24 16H29M6.5 6.5L10 10M22 22L25.5 25.5M25.5 6.5L22 10M10 22L6.5 25.5" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'nova':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <polygon points="16,2 19,12 29,12 21,18 24,28 16,22 8,28 11,18 3,12 13,12" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" />
        </svg>
      );
    case 'roar':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M7 20C7 12 12 8 18 8C23 8 27 12 27 16C27 21 23 25 18 25" stroke="#EF4444" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M11 18C12 14 15 12 19 13C22 14 23 17 21 20" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="9" cy="21" r="3" fill="#FCA5A5" />
        </svg>
      );
    case 'stone':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <polygon points="16,3 27,10 24,26 8,26 5,10" fill="#64748B" stroke="#E2E8F0" strokeWidth="1.8" />
          <path d="M16 3L14 16L24 26M14 16L5 10" stroke="#CBD5E1" strokeWidth="1.3" />
        </svg>
      );
    case 'wind':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M4 12H20C24 12 24 6 19 6" stroke="#34D399" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M6 17H24C28 17 28 24 22 24" stroke="#A7F3D0" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M4 22H16" stroke="#6EE7B7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'home':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M5 16L16 5L27 16V27H5V16Z" fill="#2563EB" stroke="#FDE68A" strokeWidth="2" strokeLinejoin="round" />
          <rect x="13" y="18" width="6" height="9" fill="#FDE68A" />
          <circle cx="16" cy="11" r="2.2" fill="#93C5FD" />
        </svg>
      );
  }
}

export function PotionIconSvg({
  id,
  className = 'w-6 h-6',
}: {
  id: SupplyId;
  className?: string;
}) {
  const colorMap: Record<SupplyId, { liquid: string; rim: string; glow: string }> = {
    pocion_vida: { liquid: '#EF4444', rim: '#FECACA', glow: '#991B1B' },
    pocion_mana: { liquid: '#3B82F6', rim: '#BFDBFE', glow: '#1E3A8A' },
    elixir_fuerza: { liquid: '#F59E0B', rim: '#FEF08A', glow: '#92400E' },
    tonico_escudo: { liquid: '#94A3B8', rim: '#F1F5F9', glow: '#334155' },
    kit_reparacion: { liquid: '#10B981', rim: '#A7F3D0', glow: '#065F46' },
  };
  const c = colorMap[id];
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      {/* Tapón / Corcho */}
      <rect x="12" y="3" width="8" height="4" rx="1" fill="#A16207" stroke="#FEF3C7" strokeWidth="1" />
      {/* Cuello */}
      <rect x="13" y="7" width="6" height="5" fill="#1E293B" stroke={c.rim} strokeWidth="1.4" />
      {/* Cuerpo de matraz */}
      <path
        d="M13 12L6 23C4.8 25 6.2 28 9 28H23C25.8 28 27.2 25 26 23L19 12H13Z"
        fill={c.glow}
        stroke={c.rim}
        strokeWidth="1.8"
      />
      {/* Líquido */}
      <path
        d="M10.5 18L7.2 23.2C6.6 24.4 7.5 26.2 9 26.2H23C24.5 26.2 25.4 24.4 24.8 23.2L21.5 18H10.5Z"
        fill={c.liquid}
      />
      {/* Brillo */}
      <circle cx="13" cy="22" r="2" fill="#FFFFFF" opacity="0.6" />
      <circle cx="18" cy="20" r="1.1" fill="#FFFFFF" opacity="0.5" />
    </svg>
  );
}
