import {
  Briefcase,
  Car,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  MoreHorizontal,
  ShoppingBag,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import { CategoryConfig } from '../types';

interface CategoryIconProps {
  name: CategoryConfig['iconName'];
  className?: string;
}

export function CategoryIcon({ name, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (name) {
    case 'utensils':
      return <Utensils className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'graduation-cap':
      return <GraduationCap className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'trending-up':
      return <TrendingUp className={className} />;
    case 'gift':
      return <Gift className={className} />;
    default:
      return <MoreHorizontal className={className} />;
  }
}
