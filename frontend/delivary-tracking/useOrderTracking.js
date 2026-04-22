// ─────────────────────────────────────────────────────────────────────────────
//  useOrderTracking.js  —  Pure JavaScript version (no TypeScript)
//  Live Delivery Tracking Hook  |  Swiggy-style
//  Works with: React Native + @stomp/stompjs + sockjs-client
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, useCallback } from 'react';
import { Client }                                    from '@stomp/stompjs';
import SockJS                                        from 'sockjs-client';
import AsyncStorage                                  from '@react-native-async-storage/async-storage';

// ─── Config ──────────────────────────────────────────────────────────────────
//  Android emulator  → 10.0.2.2  (maps to your PC's localhost)
//  iOS simulator     → localhost
//  Real device       → your machine's LAN IP e.g. 192.168.1.5
const WS_BASE_URL = 'http://192.168.0.11:8080/ws/delivery';

// ─────────────────────────────────────────────────────────────────────────────
//  useOrderTracking(orderId)
//
//  Returns:
//    data       – latest TrackingPayload from server  (null until first message)
//    connected  – boolean  (true = STOMP handshake complete)
//    error      – string | null
//    disconnect – call this manually to close the socket early
// ─────────────────────────────────────────────────────────────────────────────
export function useOrderTracking(orderId) {

  const [data,      setData]      = useState(null);
  const [connected, setConnected] = useState(false);
  const [error,     setError]     = useState(null);

  // Keep refs so cleanup doesn't re-trigger the effect
  const clientRef       = useRef(null);
  const subscriptionRef = useRef(null);

  // ── connect ────────────────────────────────────────────────────────────────
  const connect = useCallback(async () => {

    // 1. Load auth credentials from device storage
    const token      = await AsyncStorage.getItem('accessToken');
    const customerId = await AsyncStorage.getItem('customerId');

    // Guard: don't open socket if any required value is missing
    if (!orderId) return; 
    if (!token || !customerId || !orderId) {
      setError('Missing token, customerId, or orderId');
      return;
    }

    // 2. Create STOMP client over SockJS transport
    const client = new Client({

      // SockJS gives a WS-compatible interface even on older environments
      webSocketFactory: () => new SockJS(WS_BASE_URL),

      // These headers are sent on the STOMP CONNECT frame
      // Spring Security reads the Authorization header to authenticate
      connectHeaders: {
        Authorization:   `Bearer ${token}`,
        'X-Customer-Id': customerId,
      },

      // Auto-reconnect after 5 seconds if the connection drops
      reconnectDelay: 5000,

      // ── onConnect ───────────────────────────────────────────────────────
      onConnect: function () {
        setConnected(true);
        setError(null);

        // IMPORTANT — orderId-based filtering:
        //   We subscribe to /user/{customerId}/queue/order/{orderId}
        //   Spring Boot's @EnableWebSocketMessageBroker routes messages
        //   sent via convertAndSendToUser(customerId, ...) to THIS exact
        //   destination.  A different customer gets a different topic —
        //   there is zero cross-order data leakage.
        subscriptionRef.current = client.subscribe(
          `/user/${customerId}/queue/order/${orderId}`,
          function (message) {
            try {
              // message.body is a JSON string — parse into plain object
              const payload = JSON.parse(message.body);
              setData(payload);
            } catch (parseError) {
              console.error('[useOrderTracking] Failed to parse message:', parseError);
            }
          }
        );

        // Trigger the @SubscribeMapping in the controller so we get
        // the last-known snapshot immediately (no waiting for next push)
        client.publish({
          destination: `/app/order/${orderId}/track`,
          body: JSON.stringify({ orderId: orderId }),
        });
      },

      // ── onDisconnect ────────────────────────────────────────────────────
      onDisconnect: function () {
        setConnected(false);
      },

      // ── onStompError ────────────────────────────────────────────────────
      //  Fired for STOMP-level errors (not network errors)
      //  e.g. access denied, invalid destination, auth failure
      onStompError: function (frame) {
        const msg = frame.headers && frame.headers['message']
          ? frame.headers['message']
          : 'WebSocket STOMP error';
        setError(msg);
        setConnected(false);
        console.error('[useOrderTracking] STOMP error:', msg);
      },

      // ── onWebSocketError ────────────────────────────────────────────────
      //  Fired for raw network/connection errors
      onWebSocketError: function (event) {
        setError('Network error — check your connection');
        setConnected(false);
        console.error('[useOrderTracking] WebSocket error:', event);
      },
    });

    // 3. Activate the client — opens the socket + sends CONNECT frame
    client.activate();
    clientRef.current = client;

  }, [orderId]);   // re-connect if orderId changes

  // ── effect ─────────────────────────────────────────────────────────────────
  useEffect(function () {
    connect();

    // Cleanup: unsubscribe + deactivate when component unmounts or orderId changes
    return function () {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
      if (clientRef.current) {
        clientRef.current.deactivate();
        clientRef.current = null;
      }
      setConnected(false);
    };
  }, [connect]);

  // ── manual disconnect ──────────────────────────────────────────────────────
  //  Expose so the screen can close the socket early (e.g. order delivered)
  const disconnect = useCallback(function () {
    if (subscriptionRef.current) {
      subscriptionRef.current.unsubscribe();
      subscriptionRef.current = null;
    }
    if (clientRef.current) {
      clientRef.current.deactivate();
      clientRef.current = null;
    }
    setConnected(false);
  }, []);

  return { data, connected, error, disconnect };
}


// ─────────────────────────────────────────────────────────────────────────────
//  useMultipleOrderTracking(orderIds)
//
//  Tracks MULTIPLE orders simultaneously.
//  Each orderId gets its own independent STOMP subscription.
//
//  Returns:
//    trackingMap  – { [orderId]: { data, connected, error } }
// ─────────────────────────────────────────────────────────────────────────────
export function useMultipleOrderTracking(orderIds) {

  // Map of orderId → { client, subscription }
  const clientsRef = useRef({});

  const [trackingMap, setTrackingMap] = useState(function () {
    // initialise empty state for each orderId
    const initial = {};
    (orderIds || []).forEach(function (id) {
      initial[id] = { data: null, connected: false, error: null };
    });
    return initial;
  });

  // Helper: update one orderId's slice without clobbering the others
  function updateSlice(orderId, patch) {
    setTrackingMap(function (prev) {
      return Object.assign({}, prev, {
        [orderId]: Object.assign({}, prev[orderId], patch),
      });
    });
  }

  useEffect(function () {
    if (!orderIds || orderIds.length === 0) return;

    async function openAll() {
      const token      = await AsyncStorage.getItem('accessToken');
      const customerId = await AsyncStorage.getItem('customerId');
      if (!token || !customerId) return;

      orderIds.forEach(function (orderId) {
        // Don't open a second socket if one already exists for this orderId
        if (clientsRef.current[orderId]) return;

        const client = new Client({
          webSocketFactory: () => new SockJS(WS_BASE_URL),
          connectHeaders: {
            Authorization:   `Bearer ${token}`,
            'X-Customer-Id': customerId,
          },
          reconnectDelay: 5000,

          onConnect: function () {
            updateSlice(orderId, { connected: true, error: null });

            const sub = client.subscribe(
              `/user/${customerId}/queue/order/${orderId}`,
              function (message) {
                try {
                  const payload = JSON.parse(message.body);
                  updateSlice(orderId, { data: payload });
                } catch (e) {
                  console.error('[useMultipleOrderTracking] parse error for', orderId, e);
                }
              }
            );

            client.publish({
              destination: `/app/order/${orderId}/track`,
              body: JSON.stringify({ orderId: orderId }),
            });

            // Store subscription ref for cleanup
            clientsRef.current[orderId].subscription = sub;
          },

          onDisconnect: function () {
            updateSlice(orderId, { connected: false });
          },

          onStompError: function (frame) {
            const msg = (frame.headers && frame.headers['message']) || 'STOMP error';
            updateSlice(orderId, { error: msg, connected: false });
          },
        });

        client.activate();
        clientsRef.current[orderId] = { client: client, subscription: null };
      });
    }

    openAll();

    // Cleanup: deactivate ALL clients on unmount
    return function () {
      Object.keys(clientsRef.current).forEach(function (orderId) {
        const entry = clientsRef.current[orderId];
        if (entry.subscription) entry.subscription.unsubscribe();
        if (entry.client)       entry.client.deactivate();
      });
      clientsRef.current = {};
    };
  }, [JSON.stringify(orderIds)]);  // re-run if the orderIds array changes

  return { trackingMap };
}


// ─────────────────────────────────────────────────────────────────────────────
//  Helper: formatEta(seconds)  →  "12 min"  |  "Just now"
// ─────────────────────────────────────────────────────────────────────────────
export function formatEta(seconds) {
  if (!seconds || seconds <= 0) return 'Just now';
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return minutes + ' min';
  const hours = Math.floor(minutes / 60);
  const rem   = minutes % 60;
  return rem > 0 ? hours + 'h ' + rem + 'm' : hours + 'h';
}


// ─────────────────────────────────────────────────────────────────────────────
//  Helper: getStatusStep(status)  →  0..3  (for progress bar)
// ─────────────────────────────────────────────────────────────────────────────
export function getStatusStep(status) {
  const steps = { PLACED: 0, PREPARING: 1, PICKED: 2, ON_THE_WAY: 3, DELIVERED: 4 };
  return steps[status] !== undefined ? steps[status] : 0;
}