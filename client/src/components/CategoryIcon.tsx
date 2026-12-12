import {
  Utensils, Car, Home, Zap, Film, ShoppingBag, Heart,
  BookOpen, Repeat, MoreHorizontal, Tag, Coffee, Plane,
  Smartphone, Gift, Briefcase, Music, Dumbbell, Scissors,
  Palette, GraduationCap, Baby, PawPrint, Wrench,
} from 'lucide-react';
import type { ComponentType, CSSProperties } from 'react';

const iconMap: Record<string, ComponentType<{ size?: number; className?: string; style?: CSSProperties }>> = {
  utensils: Utensils,
  car: Car,
  home: Home,
  zap: Zap,
  film: Film,
  'shopping-bag': ShoppingBag,
  heart: Heart,
  'book-open': BookOpen,
  repeat: Repeat,
  'more-horizontal': MoreHorizontal,
  tag: Tag,
  coffee: Coffee,
  plane: Plane,
  smartphone: Smartphone,
  gift: Gift,
  briefcase: Briefcase,
  music: Music,
  dumbbell: Dumbbell,
  scissors: Scissors,
  palette: Palette,
  'graduation-cap': GraduationCap,
  baby: Baby,
  'paw-print': PawPrint,
  wrench: Wrench,
};

interface CategoryIconProps {
  icon: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: { container: 'w-8 h-8 rounded-lg', icon: 14 },
  md: { container: 'w-10 h-10 rounded-xl', icon: 18 },
  lg: { container: 'w-12 h-12 rounded-xl', icon: 22 },
};

export function CategoryIcon({ icon, color, size = 'md' }: CategoryIconProps) {
  const IconComponent = iconMap[icon] || Tag;
  const s = sizeClasses[size];

  return (
    <div
      className={`${s.container} flex items-center justify-center flex-shrink-0`}
      style={{ backgroundColor: `${color}20` }}
    >
      <IconComponent size={s.icon} style={{ color }} />
    </div>
  );
}

export const availableIcons = Object.keys(iconMap);
export { iconMap };
