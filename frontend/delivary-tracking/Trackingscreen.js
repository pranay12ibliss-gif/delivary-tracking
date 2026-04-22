// ─────────────────────────────────────────────────────────────────────────────
//  TrackingScreen.js  —  Full delivery tracking screen
//  Pure JavaScript  |  React Native  |  No TypeScript
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Animated,
  Platform,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import our JS hooks and helpers
import {
  useOrderTracking,
  useMultipleOrderTracking,
  formatEta,
  getStatusStep,
} from './useOrderTracking';   // adjust path as needed

// ─────────────────────────────────────────────────────────────────────────────
//  Constants
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_STEPS = ['Placed', 'Preparing', 'Picked up', 'On the way', 'Delivered'];

const STATUS_COLORS = {
  PLACED:     '#6C63FF',
  PREPARING:  '#FF9500',
  PICKED:     '#FF9500',
  ON_THE_WAY: '#007AFF',
  DELIVERED:  '#34C759',
};

// Dummy orders for demo — replace with your API call
const DEMO_ORDERS = [
  {
    id: 'ORD001',
    restaurantName: 'Biryani House',
    itemSummary: 'Chicken Biryani × 2',
    restaurantCoord: { latitude: 17.4401, longitude: 78.4487 },
  },
  {
    id: 'ORD002',
    restaurantName: 'Pizza Palace',
    itemSummary: 'Margherita × 1',
    restaurantCoord: { latitude: 17.4450, longitude: 78.4530 },
  },
  {
    id: 'ORD003',
    restaurantName: 'Rolls Corner',
    itemSummary: 'Paneer Roll × 3',
    restaurantCoord: { latitude: 17.4380, longitude: 78.4460 },
  },
];

// Your location (customer delivery address) — in prod, use react-native-geolocation
const YOUR_LOCATION = { latitude: 17.4326, longitude: 78.4071 };

// ─────────────────────────────────────────────────────────────────────────────
//  StatusProgressBar  —  shows 5-step delivery timeline
// ─────────────────────────────────────────────────────────────────────────────
function StatusProgressBar({ status }) {
  const currentStep = getStatusStep(status);

  return (
    <View style={styles.progressContainer}>
      {STATUS_STEPS.map(function (label, index) {
        const isDone   = index <= currentStep;
        const isActive = index === currentStep;

        return (
          <View key={label} style={styles.progressStep}>
            {/* Line before dot (except first) */}
            {index > 0 && (
              <View
                style={[
                  styles.progressLine,
                  isDone && styles.progressLineDone,
                ]}
              />
            )}
            {/* Dot */}
            <View
              style={[
                styles.progressDot,
                isDone   && styles.progressDotDone,
                isActive && styles.progressDotActive,
              ]}
            />
            {/* Label below dot */}
            <Text
              style={[
                styles.progressLabel,
                isDone && styles.progressLabelDone,
              ]}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  OrderCard  —  individual order in the bottom list
//  Each card independently calls useOrderTracking so it has its own socket
// ─────────────────────────────────────────────────────────────────────────────
function OrderCard({ order, isSelected, onPress }) {
  const { data, connected, error } = useOrderTracking(order.id);

  const status     = data && data.location ? data.location.status : null;
  const bgColor    = status ? STATUS_COLORS[status] : '#6C63FF';
  const etaText    = data ? formatEta(data.etaSeconds) : '—';
  const statusMsg  = data ? data.statusMessage : 'Connecting...';

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        styles.orderCard,
        isSelected && styles.orderCardSelected,
        isSelected && { borderColor: bgColor },
      ]}
    >
      {/* Left accent bar */}
      <View style={[styles.orderCardAccent, { backgroundColor: bgColor }]} />

      {/* Content */}
      <View style={styles.orderCardBody}>
        <View style={styles.orderCardTop}>
          <Text style={styles.orderRestaurant}>{order.restaurantName}</Text>
          {/* Connection indicator */}
          <View
            style={[
              styles.connDot,
              { backgroundColor: connected ? '#34C759' : '#FF3B30' },
            ]}
          />
        </View>

        <Text style={styles.orderItems} numberOfLines={1}>
          {order.itemSummary}
        </Text>

        <View style={styles.orderCardBottom}>
          <Text style={styles.orderStatus}>{statusMsg}</Text>
          {data && data.etaSeconds > 0 && (
            <View style={[styles.etaBadge, { backgroundColor: bgColor + '20' }]}>
              <Text style={[styles.etaBadgeText, { color: bgColor }]}>
                {etaText}
              </Text>
            </View>
          )}
        </View>

        {error && (
          <Text style={styles.errorText}>{error}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  RiderInfoBanner  —  shows rider name + ETA for the selected order
// ─────────────────────────────────────────────────────────────────────────────
function RiderInfoBanner({ data }) {
  if (!data) return null;

  const status  = data.location ? data.location.status : '';
  const bgColor = STATUS_COLORS[status] || '#007AFF';

  return (
    <View style={[styles.riderBanner, { borderLeftColor: bgColor }]}>
      <View style={styles.riderBannerLeft}>
        <View style={[styles.riderAvatar, { backgroundColor: bgColor + '25' }]}>
          <Text style={styles.riderAvatarIcon}>🛵</Text>
        </View>
        <View>
          <Text style={styles.riderName}>
            {data.location ? data.location.riderId : 'Your rider'}
          </Text>
          <Text style={styles.riderStatus}>{data.statusMessage}</Text>
        </View>
      </View>

      {data.etaSeconds > 0 && (
        <View style={styles.etaBlock}>
          <Text style={styles.etaNumber}>{Math.ceil(data.etaSeconds / 60)}</Text>
          <Text style={styles.etaUnit}>min</Text>
        </View>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  TrackingScreen  —  Main screen
// ─────────────────────────────────────────────────────────────────────────────
export default function TrackingScreen() {

    const [ready, setReady] = useState(false);

  // 👇 2. useEffect ని ఇలా మార్చు
  useEffect(() => {
    async function init() {
      await AsyncStorage.setItem('accessToken', 'test-token');
      await AsyncStorage.setItem('customerId', 'cust123');
      setReady(true); // token set అయిన తర్వాత మాత్రమే
    }
    init();
  }, []);

  const [orders]     = useState(DEMO_ORDERS);
  const [selectedId, setSelectedId] = useState(DEMO_ORDERS[0].id);

  // Track the SELECTED order for the map view
   const trackId = ready ? selectedId : null;
  const { data, connected } = useOrderTracking(selectedId);

  const selectedOrder = orders.find(function (o) { return o.id === selectedId; });

  // Rider map coordinate from live websocket data
  const riderCoord = data && data.location
    ? { latitude: data.location.latitude, longitude: data.location.longitude }
    : null;

  // Map region — center between rider and you
  const mapRegion = riderCoord
    ? {
        latitude:      (riderCoord.latitude  + YOUR_LOCATION.latitude)  / 2,
        longitude:     (riderCoord.longitude + YOUR_LOCATION.longitude) / 2,
        latitudeDelta:  Math.abs(riderCoord.latitude  - YOUR_LOCATION.latitude)  * 2.5 + 0.01,
        longitudeDelta: Math.abs(riderCoord.longitude - YOUR_LOCATION.longitude) * 2.5 + 0.01,
      }
    : {
        latitude:      YOUR_LOCATION.latitude,
        longitude:     YOUR_LOCATION.longitude,
        latitudeDelta:  0.04,
        longitudeDelta: 0.04,
      };

  const currentStatus = data && data.location ? data.location.status : null;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Live Tracking</Text>
        <View style={styles.headerRight}>
          <View style={[styles.connDot, { backgroundColor: connected ? '#34C759' : '#FF3B30' }]} />
          <Text style={styles.headerConnText}>{connected ? 'Live' : 'Connecting'}</Text>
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
          {/* Rider marker */}
          {riderCoord && (
            <Marker
              coordinate={riderCoord}
              title="Your rider"
              description={data ? data.statusMessage : ''}
            >
              <View style={styles.riderMarker}>
                <Text style={styles.riderMarkerText}>🛵</Text>
              </View>
            </Marker>
          )}

          {/* Restaurant marker */}
          {selectedOrder && (
            <Marker
              coordinate={selectedOrder.restaurantCoord}
              title={selectedOrder.restaurantName}
            >
              <View style={styles.restaurantMarker}>
                <Text style={styles.markerText}>🏪</Text>
              </View>
            </Marker>
          )}

          {/* Your location marker */}
          <Marker coordinate={YOUR_LOCATION} title="You">
            <View style={styles.youMarker}>
              <Text style={styles.markerText}>🏠</Text>
            </View>
          </Marker>

          {/* Route line from rider → you */}
          {riderCoord && (
            <Polyline
              coordinates={[riderCoord, YOUR_LOCATION]}
              strokeColor={currentStatus ? STATUS_COLORS[currentStatus] : '#007AFF'}
              strokeWidth={3}
              lineDashPattern={[0]}
            />
          )}

          {/* Dashed line from restaurant → rider */}
          {riderCoord && selectedOrder && (
            <Polyline
              coordinates={[selectedOrder.restaurantCoord, riderCoord]}
              strokeColor="#999"
              strokeWidth={2}
              lineDashPattern={[8, 6]}
            />
          )}
        </MapView>
      </View>

      {/* ── Rider Info Banner ── */}
      <RiderInfoBanner data={data} />

      {/* ── Status Progress Bar ── */}
      {currentStatus && (
        <View style={styles.progressWrapper}>
          <StatusProgressBar status={currentStatus} />
        </View>
      )}

      {/* ── Orders List ── */}
<View style={styles.ordersSection}>
  <Text style={styles.ordersSectionTitle}>My Orders</Text>
  {ready ? (
    <FlatList
      data={orders}
      keyExtractor={function (item) { return item.id; }}
      showsVerticalScrollIndicator={false}
      renderItem={function ({ item }) {
        return (
          <OrderCard
            order={item}
            isSelected={item.id === selectedId}
            onPress={function () { setSelectedId(item.id); }}
          />
        );
      }}
      contentContainerStyle={styles.ordersListContent}
    />
  ) : (
    <Text style={{ color: '#888', marginTop: 10, textAlign: 'center' }}>
      Connecting...
    </Text>
  )}
</View>

    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  Styles
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  // Container
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
    letterSpacing: -0.3,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerConnText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },

  // Map
  mapContainer: {
    height: 260,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },

  // Markers
  riderMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  riderMarkerText: {
    fontSize: 20,
  },
  restaurantMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF9500',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  youMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#34C759',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#34C759',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  markerText: {
    fontSize: 18,
  },

  // Rider banner
  riderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 14,
    padding: 14,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  riderBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  riderAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderAvatarIcon: {
    fontSize: 22,
  },
  riderName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  riderStatus: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  etaBlock: {
    alignItems: 'center',
  },
  etaNumber: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1A1A2E',
    lineHeight: 28,
  },
  etaUnit: {
    fontSize: 11,
    color: '#888',
    fontWeight: '500',
  },

  // Progress bar
  progressWrapper: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  progressStep: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  progressLine: {
    position: 'absolute',
    top: 7,
    right: '50%',
    left: '-50%',
    height: 2,
    backgroundColor: '#E0E0E0',
    zIndex: 0,
  },
  progressLineDone: {
    backgroundColor: '#007AFF',
  },
  progressDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E0E0E0',
    zIndex: 1,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  progressDotDone: {
    backgroundColor: '#007AFF',
  },
  progressDotActive: {
    backgroundColor: '#007AFF',
    transform: [{ scale: 1.3 }],
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  progressLabel: {
    fontSize: 9,
    color: '#AAAAAA',
    marginTop: 6,
    textAlign: 'center',
    fontWeight: '500',
  },
  progressLabelDone: {
    color: '#007AFF',
  },

  // Orders section
  ordersSection: {
    flex: 1,
    marginTop: 14,
    paddingHorizontal: 16,
  },
  ordersSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 10,
  },
  ordersListContent: {
    paddingBottom: 20,
  },

  // Order card
  orderCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 10,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  orderCardSelected: {
    borderColor: '#007AFF',
    shadowOpacity: 0.12,
    elevation: 5,
  },
  orderCardAccent: {
    width: 5,
    backgroundColor: '#6C63FF',
  },
  orderCardBody: {
    flex: 1,
    padding: 12,
  },
  orderCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  orderRestaurant: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  orderItems: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  orderCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderStatus: {
    fontSize: 12,
    color: '#555',
    flex: 1,
    fontWeight: '500',
  },
  etaBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  etaBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 11,
    color: '#FF3B30',
    marginTop: 4,
  },

  // Connection dot
  connDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});