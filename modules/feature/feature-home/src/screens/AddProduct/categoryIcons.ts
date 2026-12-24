import type { IconName } from 'ui-components';

import type { ProductCategory } from '../../domain/product/product';

export const categoryIcons: Record<ProductCategory, IconName> = {
  food: 'apple',
  drinks: 'cupSoda',
  dairy: 'milk',
  other: 'shapes',
};
