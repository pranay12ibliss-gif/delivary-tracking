// ─────────────────────────────────────────────────────────────────────────────
//  components/OrderCard.js
//  Each card has its own independent WebSocket subscription
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { STATUS_COLORS } from '../constants/config';

function formatEta(seconds) {
  if (!seconds || seconds <= 0) return 'Delivered';
  const min = Math.ceil(seconds / 60);
  if (min < 60) return min + ' min';
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r > 0 ? `${h}h ${r}m` : `${h}h`;
}

export default function OrderCard({ order, isSelected, onPress }) {
  const { data, connected, error } = useOrderTracking(order.id);

  const status    = data && data.location ? data.location.status : order.status;
  const color     = STATUS_COLORS[status] || '#6C63FF';
  const statusMsg = data ? data.statusMessage : 'Connecting...';
  const etaText   = data && data.etaSeconds > 0 ? formatEta(data.etaSeconds) : null;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        styles.card,
        isSelected && styles.cardSelected,
        isSelected && { borderColor: color },
      ]}
    >
      {/* Left color accent bar */}
      <View style={[styles.accent, { backgroundColor: color }]} />

      <View style={styles.body}>

        {/* Top row: restaurant name + connection dot */}
        <View style={styles.topRow}>
          <Text style={styles.restaurant} numberOfLines={1}>
            {order.restaurantName}
          </Text>
          <View style={styles.connRow}>
            <View style={[
              styles.connDot,
              { backgroundColor: connected ? '#34C759' : '#FF3B30' },
            ]} />
            <Text style={[
              styles.connText,
              { color: connected ? '#34C759' : '#FF3B30' },
            ]}>
              {connected ? 'Live' : 'Connecting'}
            </Text>
          </View>
        </View>

        {/* Items */}
        <Text style={styles.items} numberOfLines={1}>
          {order.itemSummary || order.restaurantName}
        </Text>

        {/* Bottom row: status + ETA badge */}
        <View style={styles.bottomRow}>
          <Text style={styles.statusMsg} numberOfLines={1}>
            {statusMsg}
          </Text>
          {etaText && (
            <View style={[styles.etaBadge, { backgroundColor: color + '22' }]}>
              <Text style={[styles.etaText, { color }]}>{etaText}</Text>
            </View>
          )}
        </View>

        {/* Error message */}
        {error && (
          <Text style={styles.errorText} numberOfLines={1}>{error}</Text>
        )}

      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 10,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'transparent',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  cardSelected: {
    elevation: 6,
    shadowOpacity: 0.14,
  },
  accent: {
    width: 5,
  },
  body: {
    flex: 1,
    padding: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  restaurant: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A2E',
    flex: 1,
    marginRight: 8,
  },
  connRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  connDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  connText: {
    fontSize: 10,
    fontWeight: '600',
  },
  items: {
    fontSize: 12,
    color: '#888888',
    marginBottom: 8,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusMsg: {
    fontSize: 12,
    color: '#555555',
    fontWeight: '500',
    flex: 1,
    marginRight: 8,
  },
  etaBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  etaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 10,
    color: '#FF3B30',
    marginTop: 4,
  },
});