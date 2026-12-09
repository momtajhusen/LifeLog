import type { IconName } from '@/components/Icon';
import type { PlanCategory } from '@/types/api';

export const PLAN_CATEGORIES: Array<{
  key: PlanCategory;
  label: string;
  icon: IconName;
}> = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'education', label: 'Education', icon: 'school' },
  { key: 'emergency', label: 'Emergency', icon: 'health-and-safety' },
  { key: 'land', label: 'Land', icon: 'landscape' },
  { key: 'vehicle', label: 'Vehicle', icon: 'directions-car' },
  { key: 'wedding', label: 'Wedding', icon: 'celebration' },
  { key: 'trip', label: 'Trip', icon: 'flight' },
  { key: 'other', label: 'Other', icon: 'savings' },
];

export function planCategoryMeta(category: PlanCategory) {
  return (
    PLAN_CATEGORIES.find((c) => c.key === category) ?? {
      key: 'other' as PlanCategory,
      label: 'Other',
      icon: 'savings' as IconName,
    }
  );
}
