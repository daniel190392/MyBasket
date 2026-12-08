import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  NavigationContainer,
  NavigationIndependentTree,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PIcon, colors, iconSize, textPresets } from 'ui-components';

import { AddProductScreen } from '../screens/AddProduct/AddProductScreen';
import { EditProductsScreen } from '../screens/EditProducts/EditProductsScreen';
import { FavoritesScreen } from '../screens/Favorites/FavoritesScreen';
import { ProductsScreen } from '../screens/Products/ProductsScreen';
import { editProductsStrings, homeStrings } from '../screens/strings';
import { ProductsProvider } from '../state/ProductsProvider';
import type { BarcodeScanner } from '../ports/BarcodeScanner';
import type { ProductRepository } from '../domain/repository/ProductRepository';
import type { HomeStackParamList, HomeTabParamList } from './types';

const Stack = createNativeStackNavigator<HomeStackParamList>();
const Tab = createBottomTabNavigator<HomeTabParamList>();

// With a single destination the bar would be a control that goes nowhere.
const renderNoTabBar = () => null;

type HomeTabsProps = Pick<HomeNavigatorProps, 'onMenuPress'> & {
  hasFavorites: boolean;
};

function HomeTabs({ onMenuPress, hasFavorites }: HomeTabsProps) {
  return (
    <Tab.Navigator
      tabBar={hasFavorites ? undefined : renderNoTabBar}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryText,
        tabBarInactiveTintColor: colors.textMuted,
      }}
    >
      <Tab.Screen
        name="Products"
        options={{
          title: homeStrings.productsTab,
          tabBarIcon: ({ color }) => (
            <PIcon name="store" size={iconSize.lg} color={color} />
          ),
        }}
      >
        {({ navigation }) => (
          <ProductsScreen
            onAddProductPress={() =>
              navigation.getParent()?.navigate('AddProduct')
            }
            onEditProductsPress={() =>
              navigation.getParent()?.navigate('EditProducts')
            }
            onMenuPress={onMenuPress}
            hasTabBar={hasFavorites}
          />
        )}
      </Tab.Screen>
      {hasFavorites && (
        <Tab.Screen
          name="Favorites"
          component={FavoritesScreen}
          options={{
            title: homeStrings.favoritesTab,
            tabBarIcon: ({ color, focused }) => (
              <PIcon
                name="star"
                size={iconSize.lg}
                color={color}
                filled={focused}
              />
            ),
          }}
        />
      )}
    </Tab.Navigator>
  );
}

export type HomeNavigatorProps = {
  productRepository: ProductRepository;
  // Leaving the feature is an event: the host decides what the menu is.
  onMenuPress?: () => void;
  // The camera is a port: without it the add form has no scan button.
  barcodeScanner?: BarcodeScanner;
};

// The tree is independent of the host and of any other embedded feature: this
// is the "app inside a larger app" case React Navigation documents.
export function HomeNavigator({
  productRepository,
  onMenuPress,
  barcodeScanner,
}: HomeNavigatorProps) {
  return (
    <ProductsProvider repository={productRepository}>
      <NavigationIndependentTree>
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerTintColor: colors.primaryText,
              headerTitleStyle: {
                ...textPresets.title,
                color: colors.primaryText,
              },
              headerShadowVisible: false,
            }}
          >
            <Stack.Screen name="Tabs" options={{ headerShown: false }}>
              {() => (
                <HomeTabs
                  onMenuPress={onMenuPress}
                  hasFavorites={productRepository.setFavorite !== undefined}
                />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="AddProduct"
              options={{ title: homeStrings.addProductTitle }}
            >
              {({ navigation }) => (
                <AddProductScreen
                  onProductAdded={navigation.goBack}
                  barcodeScanner={barcodeScanner}
                />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="EditProducts"
              options={{ title: editProductsStrings.title }}
            >
              {({ navigation }) => (
                <EditProductsScreen onSaved={navigation.goBack} />
              )}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      </NavigationIndependentTree>
    </ProductsProvider>
  );
}
