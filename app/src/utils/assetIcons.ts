import type { IconName } from '@/components/Icon';

export function typeIcon(key: string): IconName {
  switch (key) {
    case 'land_property':
      return 'landscape';
    case 'gold_silver':
      return 'stars';
    case 'vehicle':
      return 'directions-car';
    case 'investment':
      return 'trending-up';
    case 'insurance':
      return 'health-and-safety';
    default:
      return 'category';
  }
}

export function fieldLeadingIcon(type: string): IconName | undefined {
  switch (type) {
    case 'date':
      return 'event';
    case 'money':
      return 'payments';
    case 'weight':
      return 'fitness-center';
    case 'area':
      return 'crop-square';
    case 'number':
      return 'tag';
    case 'text':
      return 'notes';
    case 'select':
      return 'list';
    default:
      return undefined;
  }
}
