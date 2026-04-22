// ─────────────────────────────────────────────────────────────────────────────
//  screens/TrackingScreen.js
//  Main tracking screen — Map + Orders list + Status
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from 'react-native';
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
} from 'react-native-maps';

import OrderCard          from '../components/OrderCard';
import RiderBanner        from '../components/RiderBanner';
import StatusProgressBar  from '../components/StatusProgressBar';

import { useOrderTracking }  from '../hooks/useOrderTracking';
import { fetchAllOrders, checkHealth } from '../services/api';
import {
  YOUR_LOCATION,
  STATUS_COLORS,
  DEMO_TOKEN,
  DEMO_CUSTOMER_ID,
} from '../constants/config';

import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Demo orders fallback (jab server na chale) ───────────────────────────────
const DEMO_ORDERS = [
  {
    id: 'ORD001',
    restaurantName: 'Biryani House',
    itemSummary:    'Chicken Biryani × 2',
    status:         'ON_THE_WAY',
    restaurantCoord: { latitude: 17.4401, longitude: 78.4487 },
  },
  {
    id: 'ORD002',
    restaurantName: 'Pizza Palace',
    itemSummary:    'Margherita × 1',
    status:         'PICKED',
    restaurantCoord: { latitude: 17.4450, longitude: 78.4530 },
  },
  {
    id: 'ORD003',
    restaurantName: 'Rolls Corner',
    itemSummary:    'Paneer Roll × 3',
    status:         'DELIVERED',
    restaurantCoord: { latitude: 17.4380, longitude: 78.4460 },
  },
];

// ─────────────────────────────────────────────────────────────────────────────
//  TrackingScreen
// ─────────────────────────────────────────────────────────────────────────────
export default function TrackingScreen({ route,navigation }) {
  const passedOrderId = route?.params?.orderId || null;

  const [orders,      setOrders]     = useState([]);
const [selectedId, setSelectedId] = useState(passedOrderId);
  const [loading,     setLoading]    = useState(true);
  const [refreshing,  setRefreshing] = useState(false);
  const [serverOnline, setServerOnline] = useState(false);

  // Selected order live tracking
  const { data, connected } = useOrderTracking(selectedId);

  // ── Init: save demo credentials + load orders ───────────────────────────
  useEffect(function () {
    async function init() {
      // Demo credentials AsyncStorage lo save cheyyi
      await AsyncStorage.setItem('accessToken', DEMO_TOKEN);
      await AsyncStorage.setItem('customerId',  DEMO_CUSTOMER_ID);

      await loadOrders();
    }
    init();
  }, []);

  const loadOrders = useCallback(async function () {
    try {
      // Server health check
      await checkHealth();
      setServerOnline(true);

      // Server running — orders fetch cheyyi
      const serverOrders = await fetchAllOrders();

      // Server data ni UI format ki map cheyyi
      const mapped = serverOrders.map(function (o) {
        return {
          id:             o.id,
          restaurantName: o.restaurantName,
          itemSummary:    o.restaurantName,
          status:         o.status,
          restaurantCoord: {
            latitude:  o.restaurantLat  || 17.4401,
            longitude: o.restaurantLon  || 78.4487,
          },
        };
      });

      setOrders(mapped);
      if (mapped.length > 0 && !selectedId) {
        setSelectedId(mapped[0].id);
      }

    } catch (err) {
      // Server offline — demo orders use cheyyi
      console.warn('[TrackingScreen] Server offline, using demo data:', err.message);
      setServerOnline(false);
      setOrders(DEMO_ORDERS);
      if (!selectedId) setSelectedId(DEMO_ORDERS[0].id);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedId]);

  const onRefresh = useCallback(function () {
    setRefreshing(true);
    loadOrders();
  }, [loadOrders]);

  // ── Map data ───────────────────────────────────────────────────────────
  const selectedOrder = orders.find(function (o) { return o.id === selectedId; });
  const currentStatus = data && data.location ? data.location.status : selectedOrder?.status;
  const color         = STATUS_COLORS[currentStatus] || '#007AFF';

  // Rider coordinate: live WS data or null
  const riderCoord = data && data.location
    ? {
        latitude:  data.location.latitude,
        longitude: data.location.longitude,
      }
    : null;

  // Map camera region
  const mapRegion = riderCoord
    ? {
        latitude:  (riderCoord.latitude  + YOUR_LOCATION.latitude)  / 2,
        longitude: (riderCoord.longitude + YOUR_LOCATION.longitude) / 2,
        latitudeDelta:  Math.abs(riderCoord.latitude  - YOUR_LOCATION.latitude)  * 3 + 0.02,
        longitudeDelta: Math.abs(riderCoord.longitude - YOUR_LOCATION.longitude) * 3 + 0.02,
      }
    : {
        latitude:      YOUR_LOCATION.latitude,
        longitude:     YOUR_LOCATION.longitude,
        latitudeDelta:  0.05,
        longitudeDelta: 0.05,
      };

  // ── Render ─────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading orders...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── Header ── */}
      <View style={styles.header}>

  {/* 👇 ఇది మార్చు — View కి headerLeft style పెట్టు */}
  <View style={styles.headerLeft}>

    {/* 👇 Back button add చేయి */}
    <TouchableOpacity
      onPress={() => navigation.navigate('PlaceOrder')}
      style={styles.backBtn}
    >
      <Text style={styles.backArrow}>←</Text>
    </TouchableOpacity>

    <View>
      <Text style={styles.headerTitle}>Live Tracking</Text>
      <Text style={styles.headerSub}>
        {orders.length} active order{orders.length !== 1 ? 's' : ''}
      </Text>
    </View>

  </View>

  <View style={styles.headerRight}>
    {/* Server status */}
    <View style={[
      styles.serverBadge,
      { backgroundColor: serverOnline ? '#EAF3DE' : '#FCEBEB' },
    ]}>
      <View style={[
        styles.dot,
        { backgroundColor: serverOnline ? '#34C759' : '#FF3B30' },
      ]} />
      <Text style={[
        styles.serverText,
        { color: serverOnline ? '#3B6D11' : '#A32D2D' },
      ]}>
        {serverOnline ? 'Server' : 'Offline'}
      </Text>
    </View>
    {/* WS connection status */}
    <View style={[
      styles.serverBadge,
      { backgroundColor: connected ? '#E6F1FB' : '#F1EFE8', marginLeft: 6 },
    ]}>
      <View style={[
        styles.dot,
        { backgroundColor: connected ? '#007AFF' : '#888780' },
      ]} />
      <Text style={[
        styles.serverText,
        { color: connected ? '#185FA5' : '#5F5E5A' },
      ]}>
        {connected ? 'Live' : 'WS'}
      </Text>
    </View>
  </View>

</View>

      {/* ── Map ── */}
      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          region={mapRegion}
          showsUserLocation={false}
          showsMyLocationButton={false}
        >
          {/* Rider marker (only when live data available) */}
          {riderCoord && (
            <Marker
              coordinate={riderCoord}
              title="Your rider"
              description={data?.statusMessage || ''}
            >
              <View style={[styles.markerRider, { backgroundColor: color }]}>
                <Text style={styles.markerEmoji}>🛵</Text>
              </View>
            </Marker>
          )}

          {/* Restaurant marker */}
          {selectedOrder && (
            <Marker
              coordinate={selectedOrder.restaurantCoord}
              title={selectedOrder.restaurantName}
            >
              <View style={styles.markerRestaurant}>
                <Text style={styles.markerEmoji}>🏪</Text>
              </View>
            </Marker>
          )}

          {/* Your location marker */}
          <Marker coordinate={YOUR_LOCATION} title="Your Location">
            <View style={styles.markerYou}>
              <Text style={styles.markerEmoji}>🏠</Text>
            </View>
          </Marker>

          {/* Solid route: rider → you */}
          {riderCoord && (
            <Polyline
              coordinates={[riderCoord, YOUR_LOCATION]}
              strokeColor={color}
              strokeWidth={3}
            />
          )}

          {/* Dashed route: restaurant → rider */}
          {riderCoord && selectedOrder && (
            <Polyline
              coordinates={[selectedOrder.restaurantCoord, riderCoord]}
              strokeColor="#AAAAAA"
              strokeWidth={2}
              lineDashPattern={[8, 6]}
            />
          )}
        </MapView>

        {/* Map overlay: order id */}
        {selectedId && (
          <View style={styles.mapOverlay}>
            <Text style={styles.mapOverlayText}>{selectedId}</Text>
          </View>
        )}
      </View>

      {/* ── Rider Banner ── */}
      <RiderBanner data={data} />

      {/* ── Status Progress Bar ── */}
      {currentStatus && (
        <View style={styles.progressWrapper}>
          <StatusProgressBar status={currentStatus} color={color} />
        </View>
      )}

      {/* ── Orders List ── */}
      <View style={styles.listSection}>
        <Text style={styles.listTitle}>My Orders</Text>
        <FlatList
          data={orders}
          keyExtractor={function (item) { return item.id; }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#007AFF']}
              tintColor="#007AFF"
            />
          }
          renderItem={function ({ item }) {
            return (
              <OrderCard
                order={item}
                isSelected={item.id === selectedId}
                onPress={function () { setSelectedId(item.id); }}
              />
            );
          }}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No orders found</Text>
              <Text style={styles.emptySubText}>
                Pull down to refresh
              </Text>
            </View>
          }
        />
      </View>

    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  Styles
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F5F7',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#1A1A2E',
    letterSpacing: -0.4,
  },
  headerSub: {
    fontSize: 12,
    color: '#888',
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serverBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  serverText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // Map
  mapContainer: {
    height: 250,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  mapOverlayText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },

  // Markers
  markerRider: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  markerRestaurant: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FF9500',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  markerYou: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#34C759',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  markerEmoji: {
    fontSize: 18,
  },

  // Progress wrapper
  progressWrapper: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },

  // Orders list
  listSection: {
    flex: 1,
    marginTop: 12,
    paddingHorizontal: 16,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 10,
  },
  listContent: {
    paddingBottom: 24,
  },

  // Empty state
  emptyBox: {
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#888',
  },
  emptySubText: {
    fontSize: 13,
    color: '#AAAAAA',
    marginTop: 6,
  },
  headerLeft: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 10,
},
backBtn: {
  width: 36,
  height: 36,
  borderRadius: 18,
  backgroundColor: '#F0F0F0',
  alignItems: 'center',
  justifyContent: 'center',
},
backArrow: {
  fontSize: 18,
  color: '#1A1A2E',
  fontWeight: '700',
},
});