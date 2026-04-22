// ─────────────────────────────────────────────────────────────────────────────
//  components/StatusProgressBar.js
//  Placed → Preparing → Picked up → On the way → Delivered
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { STATUS_STEPS, STATUS_INDEX, STATUS_COLORS } from '../constants/config';

export default function StatusProgressBar({ status, color }) {
  const currentStep = STATUS_INDEX[status] !== undefined
    ? STATUS_INDEX[status]
    : 0;

  const activeColor = color || STATUS_COLORS[status] || '#007AFF';

  return (
    <View style={styles.container}>
      {STATUS_STEPS.map(function (label, index) {
        const isDone   = index <= currentStep;
        const isActive = index === currentStep;

        return (
          <View key={label} style={styles.step}>

            {/* Line before dot (except first step) */}
            {index > 0 && (
              <View style={[
                styles.line,
                isDone && { backgroundColor: activeColor },
              ]} />
            )}

            {/* Dot */}
            <View style={[
              styles.dot,
              isDone   && { backgroundColor: activeColor },
              isActive && styles.dotActive,
              isActive && { shadowColor: activeColor },
            ]} />

            {/* Label */}
            <Text style={[
              styles.label,
              isDone && { color: activeColor },
            ]}>
              {label}
            </Text>

          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 4,
  },
  step: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  line: {
    position: 'absolute',
    top: 8,
    left: '-50%',
    right: '50%',
    height: 2,
    backgroundColor: '#E0E0E0',
    zIndex: 0,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#E0E0E0',
    zIndex: 1,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  dotActive: {
    transform: [{ scale: 1.25 }],
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
    elevation: 5,
  },
  label: {
    fontSize: 9,
    color: '#BBBBBB',
    marginTop: 6,
    textAlign: 'center',
    fontWeight: '500',
  },
});