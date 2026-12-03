import React from 'react';
import { sound } from '../utils/audio';

// Re-export hardware controls for unified developer ergonomics
export {
  KnurledKnob,
  PrecisionFader,
  MachinedSwitch,
  LaserBadge,
  TitaniumCard
} from './TitaniumControls';
export type {
  KnurledKnobProps,
  PrecisionFaderProps,
  MachinedSwitchProps,
  LaserBadgeProps,
  TitaniumCardProps
} from './TitaniumControls';

// ============================================================================
// 1. TACTILE MACHINED PHYSICAL SWITCH
// Teenage Engineering / Apple Pro inspired physical rocker switch
// ============================================================================

export interface TactileSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  size?: 'sm' | 'md';
}

export const TactileSwitch: React.FC<TactileSwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  size = 'md'
}) => {
  const isSm = size === 'sm';

  const handleClick = () => {
    if (!disabled) {
      sound.playClick();
      onChange(!checked);
    }
  };

  return (
    <div
      onClick={handleClick}
      className={`inline-flex items-center gap-2.5 select-none ${
        disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer group'
      }`}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 ease-out focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 border border-white/12 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8),0_1px_0_rgba(255,255,255,0.08)] bg-[#07090e] ${
          isSm ? 'w-10 h-5 p-0.5' : 'w-12 h-6 p-0.5'
        } ${disabled ? 'cursor-not-allowed' : 'active:scale-95'}`}
      >
        {/* Recessed guide bed */}
        <div className="absolute inset-0.5 rounded-full bg-black/40 pointer-events-none" />

        {/* Machined Metal Sliding Actuator with Micro-Chamfers */}
        <span
          className={`pointer-events-none relative inline-flex items-center justify-center rounded-full border border-white/25 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.5),inset_0_-1px_0_0_rgba(0,0,0,0.7),0_2px_4px_rgba(0,0,0,0.6)] transition-transform duration-200 ease-out ${
            isSm ? 'w-4 h-4' : 'w-5 h-5'
          } ${
            checked
              ? isSm
                ? 'translate-x-5'
                : 'translate-x-6'
              : 'translate-x-0'
          }`}
          style={{
            background: 'linear-gradient(180deg, #2e3544 0%, #1a202c 50%, #0f1218 100%)'
          }}
        >
          {/* Micro-ridge center groove */}
          <span className="w-1.5 h-[1px] bg-white/40 rounded-full" />
        </span>

        {/* Precision Micro-LED indicator */}
        <span
          className={`absolute rounded-full transition-all duration-200 pointer-events-none ${
            isSm ? 'w-1.5 h-1.5' : 'w-1.5 h-1.5'
          } ${
            checked
              ? isSm
                ? 'left-1.5 bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.8)]'
                : 'left-2 bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.8)]'
              : isSm
              ? 'right-1.5 bg-white/10'
              : 'right-2 bg-white/10'
          }`}
        />
      </button>

      {label && (
        <span className="text-xs font-mono font-medium text-slate-300 group-hover:text-white transition-colors">
          {label}
        </span>
      )}
    </div>
  );
};

// ============================================================================
// 2. MODERNIZED TITANIUM OLED CHASSIS CARD (HoloCard)
// Deep OLED black background, brushed titanium hairline border & micro-chamfer
// ============================================================================

export interface HoloCardProps {
  children: React.ReactNode;
  className?: string;
  hoverGlow?: boolean;
  onClick?: () => void;
}

export const HoloCard: React.FC<HoloCardProps> = ({
  children,
  className = '',
  hoverGlow = true,
  onClick
}) => {
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-3xl bg-[#0a0d14] border border-white/[0.09] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12),inset_0_-1px_0_0_rgba(0,0,0,0.5),0_12px_36px_-8px_rgba(0,0,0,0.8)] backdrop-blur-2xl transition-all duration-200 ${
        hoverGlow ? 'hover:border-white/20' : ''
      } ${onClick ? 'cursor-pointer active:scale-[0.99]' : ''} ${className}`}
    >
      {/* Specular hairline top reflection rim */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      {children}
    </div>
  );
};

// ============================================================================
// 3. TACTILE MACHINED ACTION BUTTON
// Tactile physical buttons with micro-specular chamfers and Web Audio feedback
// ============================================================================

export interface TactileButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  icon?: React.ReactNode;
}

export const TactileButton: React.FC<TactileButtonProps> = ({
  children,
  onClick,
  disabled = false,
  variant = 'secondary',
  size = 'md',
  className = '',
  icon
}) => {
  const handleClick = () => {
    if (!disabled && onClick) {
      sound.playClick();
      onClick();
    }
  };

  const variantStyles = {
    primary:
      'bg-white text-slate-950 hover:bg-slate-100 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.8),0_2px_8px_rgba(255,255,255,0.2)] font-semibold border border-white/40',
    secondary:
      'bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/12 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12),inset_0_-1px_0_0_rgba(0,0,0,0.4)]',
    danger:
      'bg-rose-500/[0.08] hover:bg-rose-500/[0.15] text-rose-300 border border-rose-500/25 shadow-[inset_0_1px_0_0_rgba(244,63,94,0.15)]',
    success:
      'bg-emerald-500/[0.08] hover:bg-emerald-500/[0.15] text-emerald-300 border border-emerald-500/25 shadow-[inset_0_1px_0_0_rgba(16,185,129,0.15)]',
    ghost:
      'bg-transparent hover:bg-white/[0.06] text-slate-400 hover:text-white border border-transparent'
  };

  const sizeStyles = {
    sm: 'px-2.5 py-1 text-xs rounded-lg gap-1.5',
    md: 'px-3.5 py-2 text-xs rounded-xl gap-2',
    lg: 'px-5 py-2.5 text-sm rounded-xl gap-2.5 font-semibold'
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleClick}
      className={`inline-flex items-center justify-center font-mono transition-all duration-150 active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none tracking-tight font-medium ${
        variantStyles[variant]
      } ${sizeStyles[size]} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </button>
  );
};

// ============================================================================
// 4. PRECISION STATUS MICRO-LED
// Recessed metallic bezel ring with functional indicator emission
// ============================================================================

export interface StatusLedProps {
  color?: 'green' | 'amber' | 'red' | 'blue' | 'purple';
  pulse?: boolean;
  size?: 'sm' | 'md';
}

export const StatusLed: React.FC<StatusLedProps> = ({
  color = 'green',
  pulse = true,
  size = 'md'
}) => {
  const colorMap = {
    green: 'bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.8)]',
    amber: 'bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.8)]',
    red: 'bg-rose-400 shadow-[0_0_6px_rgba(239,68,68,0.8)]',
    blue: 'bg-slate-300 shadow-[0_0_5px_rgba(255,255,255,0.7)]',
    purple: 'bg-slate-400 shadow-[0_0_4px_rgba(255,255,255,0.5)]'
  };

  const dimSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';

  return (
    <span className="relative inline-flex items-center justify-center rounded-full p-[1px] bg-black/60 border border-white/15">
      {pulse && (
        <span
          className={`absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping ${
            colorMap[color].split(' ')[0]
          }`}
        />
      )}
      <span className={`relative inline-block rounded-full ${dimSize} ${colorMap[color]}`} />
    </span>
  );
};

// ============================================================================
// 5. MONOCHROMATIC LASER-ETCHED BADGE (CyberBadge)
// Sleek dark titanium plate with laser-engraved monospaced typography
// Stripped of rainbow saturated glows and multi-tinted drop shadows
// ============================================================================

export interface CyberBadgeProps {
  children: React.ReactNode;
  variant?: 'emerald' | 'sky' | 'purple' | 'amber' | 'rose' | 'slate' | 'cyan' | 'indigo';
  size?: 'xs' | 'sm';
}

export const CyberBadge: React.FC<CyberBadgeProps> = ({
  children,
  variant = 'slate',
  size = 'xs'
}) => {
  // Map legacy color variants to disciplined Clean Titanium / OLED Monochrome palettes
  const styles = {
    emerald:
      'bg-emerald-500/[0.06] text-emerald-400 border-emerald-500/20 shadow-[inset_0_1px_0_0_rgba(16,185,129,0.1)]',
    amber:
      'bg-amber-500/[0.06] text-amber-400 border-amber-500/20 shadow-[inset_0_1px_0_0_rgba(245,158,11,0.1)]',
    rose:
      'bg-rose-500/[0.06] text-rose-400 border-rose-500/20 shadow-[inset_0_1px_0_0_rgba(239,68,68,0.1)]',
    sky:
      'bg-white/[0.05] text-slate-200 border-white/15 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]',
    cyan:
      'bg-white/[0.05] text-slate-200 border-white/15 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]',
    indigo:
      'bg-white/[0.04] text-slate-300 border-white/10 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]',
    purple:
      'bg-white/[0.04] text-slate-300 border-white/10 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]',
    slate:
      'bg-white/[0.04] text-slate-300 border-white/10 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]'
  };

  const sizeStyles =
    size === 'xs' ? 'px-2 py-0.5 text-[10px] gap-1' : 'px-2.5 py-1 text-xs gap-1.5';

  const isFunctionalEmerald = variant === 'emerald';
  const isFunctionalAmber = variant === 'amber';
  const isFunctionalRose = variant === 'rose';

  return (
    <span
      className={`inline-flex items-center font-mono font-semibold rounded-md border tracking-wider uppercase ${styles[variant]} ${sizeStyles}`}
    >
      {/* Subtle functional jewel dot for active states */}
      {isFunctionalEmerald && (
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_4px_#34d399] shrink-0" />
      )}
      {isFunctionalAmber && (
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_4px_#fbbf24] shrink-0" />
      )}
      {isFunctionalRose && (
        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shadow-[0_0_4px_#f87171] shrink-0" />
      )}
      <span className="truncate">{children}</span>
    </span>
  );
};

// ============================================================================
// 6. METRIC CIRCULAR PROGRESS RING
// Calibrated brushed circular gauge with SF Mono tabular numbers
// ============================================================================

export interface MetricProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  unit?: string;
  sublabel?: string;
}

export const MetricProgressRing: React.FC<MetricProgressRingProps> = ({
  value,
  max = 100,
  size = 120,
  strokeWidth = 8,
  color = '#ffffff',
  label,
  unit = '%',
  sublabel
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(100, Math.max(0, (value / max) * 100));
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative inline-flex flex-col items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        {/* Background Brushed Titanium Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Active Laser Progress Arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
          style={{ transition: 'stroke-dashoffset 0.5s ease-out' }}
        />
      </svg>
      {/* Central Value Readout */}
      <div className="absolute flex flex-col items-center justify-center text-center">
        <div className="text-xl font-bold font-mono tabular-nums text-white leading-none">
          {label !== undefined ? label : value}
          <span className="text-xs font-normal text-slate-400 ml-0.5">{unit}</span>
        </div>
        {sublabel && (
          <span className="text-[10px] font-mono text-slate-500 mt-1 uppercase tracking-wider">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 7. LUXURY TITANIUM KPI CARD
// Deep OLED surface, brushed titanium borders, tabular numbers
// ============================================================================

export interface GlassKpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  badge?: string;
  badgeVariant?: 'emerald' | 'cyan' | 'purple' | 'amber' | 'rose';
  icon?: React.ReactNode;
  trend?: string;
  accentGlow?: string;
  onClick?: () => void;
  className?: string;
}

export const GlassKpiCard: React.FC<GlassKpiCardProps> = ({
  title,
  value,
  subtitle,
  badge,
  badgeVariant = 'cyan',
  icon,
  trend,
  onClick,
  className = ''
}) => {
  return (
    <div
      onClick={onClick}
      className={`p-6 rounded-3xl bg-[#0a0d14] border border-white/[0.09] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12),0_12px_36px_-8px_rgba(0,0,0,0.8)] hover:border-white/20 transition-all duration-200 flex flex-col justify-between space-y-4 group relative overflow-hidden ${
        onClick ? 'cursor-pointer active:scale-[0.98]' : ''
      } ${className}`}
    >
      {/* Top Specular Rim */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {icon && (
            <div className="w-10 h-10 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-white group-hover:scale-105 transition-transform">
              {icon}
            </div>
          )}
          <span className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider">
            {title}
          </span>
        </div>
        {badge && <CyberBadge variant={badgeVariant}>{badge}</CyberBadge>}
      </div>

      <div>
        <div className="text-3xl font-bold font-mono tabular-nums tracking-tight text-white group-hover:text-slate-200 transition-colors">
          {value}
        </div>
        {subtitle && (
          <p className="text-xs text-slate-400 font-mono mt-1 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {trend && (
        <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>Telemetry:</span>
          <span className="text-white/80 tabular-nums">{trend}</span>
        </div>
      )}
    </div>
  );
};
