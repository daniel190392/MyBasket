import type { NavigatorScreenParams } from '@react-navigation/native';

import type { FavoriteDetail } from '../domain/product/favorite';

export type HomeTabParamList = {
  Products: undefined;
  Favorites: undefined;
  Expired: undefined;
};

export type HomeStackParamList = {
  Tabs: NavigatorScreenParams<HomeTabParamList>;
  // With a favorite, the form opens filled with its detail.
  AddProduct: { prefill?: FavoriteDetail } | undefined;
  EditProducts: undefined;
};
