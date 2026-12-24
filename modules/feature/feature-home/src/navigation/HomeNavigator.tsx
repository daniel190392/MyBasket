import React, { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  NavigationContainer,
  NavigationIndependentTree,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  PIcon,
  PLink,
  colors,
  iconSize,
  spacing,
  textPresets,
} from 'ui-components';

import { ExpiredTabIcon } from '../components/ExpiredTabIcon';
import { SessionExpiredDialog } from '../components/SessionExpiredDialog';
import { notifyOnUnauthorized } from '../domain/repository/notifyOnUnauthorized';
import { AddProductScreen } from '../screens/AddProduct/AddProductScreen';
import { EditProductsScreen } from '../screens/EditProducts/EditProductsScreen';
import { FavoritesScreen } from '../screens/Favorites/FavoritesScreen';
import { ExpiredScreen } from '../screens/Expired/ExpiredScreen';
import { ProductsScreen } from '../screens/Products/ProductsScreen';
import {
  editProductsStrings,
  expiredStrings,
  homeStrings,
} from '../screens/strings';
import { ProductsProvider, useProducts } from '../state/ProductsProvider';
import type { BarcodeScanner } from '../ports/BarcodeScanner';
import type { DatePicker } from '../ports/DatePicker';
import type { ProductRepository } from '../domain/repository/ProductRepository';
import type { HomeStackParamList, HomeTabParamList } from './types';

const Stack = createNativeStackNavigator<HomeStackParamList>();
const Tab = createBottomTabNavigator<HomeTabParamList>();

type HomeTabsProps = Pick<HomeNavigatorProps, 'onMenuPress'> & {
  hasFavorites: boolean;
};

function HomeTabs({ onMenuPress, hasFavorites }: HomeTabsProps) {
  const { hasExpired } = useProducts();

  return (
    <Tab.Navigator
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
            onViewExpiredPress={() => navigation.navigate('Expired')}
            onMenuPress={onMenuPress}
          />
        )}
      </Tab.Screen>
      {hasFavorites && (
        <Tab.Screen
          name="Favorites"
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
        >
          {({ navigation }) => (
            <FavoritesScreen
              onAddLot={(prefill) =>
                navigation.getParent()?.navigate('AddProduct', { prefill })
              }
              onViewPantryPress={() => navigation.navigate('Products')}
              onMenuPress={onMenuPress}
            />
          )}
        </Tab.Screen>
      )}
      <Tab.Screen
        name="Expired"
        options={{
          title: expiredStrings.tab,
          // The dot is read as part of the label, not as an element.
          tabBarAccessibilityLabel: hasExpired
            ? expiredStrings.tabWithExpired
            : expiredStrings.tab,
          tabBarIcon: ({ color }) => (
            <ExpiredTabIcon color={color} hasDot={hasExpired} />
          ),
        }}
      >
        {() => <ExpiredScreen onMenuPress={onMenuPress} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export type HomeNavigatorProps = {
  productRepository: ProductRepository;
  // Leaving the feature is an event: the host decides what the menu is.
  onMenuPress?: () => void;
  // The session is no longer valid: the feature says so and, when the user
  // confirms, emits this. The host takes the user to the login. Without it the
  // screens only show the message of the failed call.
  onSessionExpired?: () => void;
  // The camera is a port: without it the add form has no scan button.
  barcodeScanner?: BarcodeScanner;
  // The calendar is a port: without it the date field has no calendar button.
  datePicker?: DatePicker;
};

// The tree is independent of the host and of any other embedded feature: this
// is the "app inside a larger app" case React Navigation documents.
export function HomeNavigator({
  productRepository,
  onMenuPress,
  onSessionExpired,
  barcodeScanner,
  datePicker,
}: HomeNavigatorProps) {
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  // Only whether the host listens matters to the wrapper, so a new callback
  // each render does not rebuild the repository and reload the lists.
  const isListening = onSessionExpired !== undefined;
  // It stays up until the host leaves the screen: the only way out is the
  // button, which asks the host to go to the login.
  const repository = useMemo(
    () =>
      isListening
        ? notifyOnUnauthorized(productRepository, () =>
            setIsSessionExpired(true)
          )
        : productRepository,
    [productRepository, isListening]
  );

  return (
    <ProductsProvider repository={repository}>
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
                  hasFavorites={productRepository.favorites !== undefined}
                />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="AddProduct"
              options={{ title: homeStrings.addProductTitle }}
            >
              {({ navigation, route }) => (
                <AddProductScreen
                  prefill={route.params?.prefill}
                  onProductAdded={navigation.goBack}
                  barcodeScanner={barcodeScanner}
                  datePicker={datePicker}
                />
              )}
            </Stack.Screen>
            {/* "Cancelar" replaces the back arrow: here the gesture is to leave
                what was edited. It goes back like the system button, so with
                unsaved changes the screen asks first. */}
            <Stack.Screen
              name="EditProducts"
              options={({ navigation }) => ({
                title: editProductsStrings.title,
                headerBackVisible: false,
                // The title is drawn here to leave a gap after "Cancelar": the
                // native header ignores the link's own spacing.
                headerTitle: ({ children }) => (
                  <Text
                    accessibilityRole="header"
                    numberOfLines={1}
                    style={styles.editTitle}
                  >
                    {children}
                  </Text>
                ),
                headerLeft: () => (
                  <PLink
                    link={editProductsStrings.cancel}
                    accessibilityRole="button"
                    accessibilityLabel={
                      editProductsStrings.cancelAccessibilityLabel
                    }
                    onPress={navigation.goBack}
                  />
                ),
              })}
            >
              {({ navigation }) => (
                <EditProductsScreen onSaved={navigation.goBack} />
              )}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      </NavigationIndependentTree>
      {onSessionExpired && (
        <SessionExpiredDialog
          isVisible={isSessionExpired}
          onSignInPress={onSessionExpired}
        />
      )}
    </ProductsProvider>
  );
}

const styles = StyleSheet.create({
  // Keeps "Cancelar" apart from the title that follows it.
  editTitle: {
    ...textPresets.title,
    color: colors.primaryText,
    marginLeft: spacing.md,
  },
});
