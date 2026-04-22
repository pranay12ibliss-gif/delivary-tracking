import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, SafeAreaView, StatusBar,
  ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL, DEMO_TOKEN, DEMO_CUSTOMER_ID } from '../constants/config';

// Available restaurants
const RESTAURANTS = [
  {
    name: 'Biryani House',
    emoji: '🍛',
    item: 'Chicken Biryani',
    lat: 17.4401,
    lon: 78.4487,
  },
  {
    name: 'Pizza Palace',
    emoji: '🍕',
    item: 'Margherita Pizza',
    lat: 17.4450,
    lon: 78.4530,
  },
  {
    name: 'Rolls Corner',
    emoji: '🌯',
    item: 'Paneer Roll',
    lat: 17.4380,
    lon: 78.4460,
  },
  {
    name: 'Burger Barn',
    emoji: '🍔',
    item: 'Classic Burger',
    lat: 17.4360,
    lon: 78.4500,
  },
];

export default function PlaceOrderScreen({ navigation }) {

  const [selected,  setSelected]  = useState(null);
  const [loading,   setLoading]   = useState(false);

  async function handlePlaceOrder() {
    if (!selected) {
      Alert.alert('Select a restaurant first!');
      return;
    }

    setLoading(true);
    try {
      // Token set cheyyi (demo)
      await AsyncStorage.setItem('accessToken', DEMO_TOKEN);
      await AsyncStorage.setItem('customerId',  DEMO_CUSTOMER_ID);

      // POST /api/orders
      const response = await fetch(`${BASE_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${DEMO_TOKEN}`,
        },
        body: JSON.stringify({
          restaurantName: selected.name,
          customerId:     DEMO_CUSTOMER_ID,
          restaurantLat:  selected.lat,
          restaurantLon:  selected.lon,
        }),
      });

      if (!response.ok) throw new Error('Order failed');

      const order = await response.json();

      // TrackingScreen కి navigate — order ID pass చేయి
      navigation.replace('Tracking', { orderId: order.id });

    } catch (err) {
      Alert.alert('Error', err.message || 'Could not place order');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Order Food 🍽️</Text>
        <Text style={styles.headerSub}>Restaurant select చేయి</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Restaurant Cards */}
        {RESTAURANTS.map(function (r) {
          const isSelected = selected?.name === r.name;
          return (
            <TouchableOpacity
              key={r.name}
              onPress={function () { setSelected(r); }}
              activeOpacity={0.85}
              style={[
                styles.card,
                isSelected && styles.cardSelected,
              ]}
            >
              <Text style={styles.cardEmoji}>{r.emoji}</Text>
              <View style={styles.cardBody}>
                <Text style={styles.cardName}>{r.name}</Text>
                <Text style={styles.cardItem}>{r.item}</Text>
              </View>
              {/* Selected checkmark */}
              {isSelected && (
                <View style={styles.checkCircle}>
                  <Text style={styles.checkMark}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

      </ScrollView>

      {/* Place Order Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          onPress={handlePlaceOrder}
          disabled={!selected || loading}
          activeOpacity={0.85}
          style={[
            styles.orderBtn,
            (!selected || loading) && styles.orderBtnDisabled,
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.orderBtnText}>
              {selected ? `Order from ${selected.name} 🛵` : 'Restaurant '}
            </Text>
          )}
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A2E',
  },
  headerSub: {
    fontSize: 13,
    color: '#888',
    marginTop: 2,
  },
  scroll: {
    padding: 16,
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    marginBottom: 12,
  },
  cardSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F7FF',
  },
  cardEmoji: {
    fontSize: 36,
    marginRight: 14,
  },
  cardBody: {
    flex: 1,
  },
  cardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  cardItem: {
    fontSize: 13,
    color: '#888',
    marginTop: 3,
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  orderBtn: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  orderBtnDisabled: {
    backgroundColor: '#C0C0C0',
  },
  orderBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});