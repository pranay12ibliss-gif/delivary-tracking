// ─────────────────────────────────────────────────────────────────────────────
//  components/RiderBanner.js
//  Selected order rider info + ETA display
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { STATUS_COLORS } from '../constants/config';

export default function RiderBanner({ data }) {
  if (!data) return null;

  const status  = data.location ? data.location.status : '';
  const color   = STATUS_COLORS[status] || '#007AFF';
  const riderId = data.location ? data.location.riderId : 'Your rider';
  const etaMin  = data.etaSeconds > 0 ? Math.ceil(data.etaSeconds / 60) : null;

  return (
    <View style={[styles.banner, { borderLeftColor: color }]}>

      {/* Left: avatar + name + status */}
      <View style={styles.left}>
        <View style={[styles.avatar, { backgroundColor: color + '20' }]}>
          <Text style={styles.avatarIcon}>🛵</Text>
        </View>
        <View>
          <Text style={styles.riderName}>{riderId}</Text>
          <Text style={styles.statusMsg} numberOfLines={1}>
            {data.statusMessage || status}
          </Text>
        </View>
      </View>

      {/* Right: ETA */}
      {etaMin !== null && (
        <View style={styles.etaBlock}>
          <Text style={[styles.etaNum, { color }]}>{etaMin}</Text>
          <Text style={styles.etaUnit}>min</Text>
        </View>
      )}

      {/* Delivered checkmark */}
      {status === 'DELIVERED' && (
        <Text style={styles.deliveredIcon}>✅</Text>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 14,
    padding: 14,
    borderLeftWidth: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarIcon: {
    fontSize: 22,
  },
  riderName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  statusMsg: {
    fontSize: 12,
    color: '#888888',
    marginTop: 2,
    maxWidth: 180,
  },
  etaBlock: {
    alignItems: 'center',
    minWidth: 48,
  },
  etaNum: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 30,
  },
  etaUnit: {
    fontSize: 11,
    color: '#888888',
    fontWeight: '500',
  },
  deliveredIcon: {
    fontSize: 28,
  },
});