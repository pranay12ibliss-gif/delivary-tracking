// ─────────────────────────────────────────────────────────────────────────────
//  constants/config.js
//  App-wide constants — IP address oka chota change cheyyi, anni jagallo update
// ─────────────────────────────────────────────────────────────────────────────

// మీ PC IP address ఇక్కడ change చేయండి
// Android emulator  → '10.0.2.2'
// Real device       → మీ PC LAN IP e.g. '192.168.0.11'
// iOS simulator     → 'localhost'
export const SERVER_IP   = '192.168.0.11';
export const SERVER_PORT = '8080';

export const BASE_URL    = `http://${SERVER_IP}:${SERVER_PORT}`;
export const WS_URL      = `${BASE_URL}/ws/delivery`;

// Demo token — production lo real JWT use cheyyali
export const DEMO_TOKEN       = 'test-token';
export const DEMO_CUSTOMER_ID = 'cust123';

// Hyderabad coordinates (demo orders)
export const YOUR_LOCATION = {
  latitude:  17.4326,
  longitude: 78.4071,
};

// Status colors
export const STATUS_COLORS = {
  PLACED:     '#6C63FF',
  PREPARING:  '#FF9500',
  PICKED:     '#FF9500',
  ON_THE_WAY: '#007AFF',
  DELIVERED:  '#34C759',
};

// Status step index for progress bar (0-4)
export const STATUS_STEPS = [
  'Placed',
  'Preparing',
  'Picked up',
  'On the way',
  'Delivered',
];

export const STATUS_INDEX = {
  PLACED:     0,
  PREPARING:  1,
  PICKED:     2,
  ON_THE_WAY: 3,
  DELIVERED:  4,
};