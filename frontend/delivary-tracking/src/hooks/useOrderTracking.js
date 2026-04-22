// ─────────────────────────────────────────────────────────────────────────────
//  hooks/useOrderTracking.js
//  Single order WebSocket tracking hook
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WS_URL } from '../constants/config';

export function useOrderTracking(orderId) {
  const [data,      setData]      = useState(null);
  const [connected, setConnected] = useState(false);
  const [error,     setError]     = useState(null);

  const clientRef       = useRef(null);
  const subscriptionRef = useRef(null);

  const connect = useCallback(async () => {
    if (!orderId) return;

    const token      = await AsyncStorage.getItem('accessToken');
    const customerId = await AsyncStorage.getItem('customerId');

    if (!token || !customerId) {
      setError('Token missing — login first');
      return;
    }

    // Already connected? skip
    if (clientRef.current && clientRef.current.connected) return;

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),

      connectHeaders: {
        Authorization:   `Bearer ${token}`,
        'X-Customer-Id': customerId,
      },

      reconnectDelay: 5000,

      onConnect: function () {
        setConnected(true);
        setError(null);

        // orderId based private channel subscribe
        // Spring Boot only pushes to /user/{customerId}/queue/order/{orderId}
        subscriptionRef.current = client.subscribe(
          `/user/${customerId}/queue/order/${orderId}`,
          function (message) {
            try {
              const payload = JSON.parse(message.body);
              setData(payload);
            } catch (e) {
              console.error('[WS] Parse error:', e);
            }
          }
        );

        // Immediate snapshot trigger cheyyi
        client.publish({
          destination: `/app/order/${orderId}/track`,
          body: JSON.stringify({ orderId }),
        });
      },

      onDisconnect: function () {
        setConnected(false);
      },

      onStompError: function (frame) {
        const msg = (frame.headers && frame.headers['message']) || 'STOMP error';
        setError(msg);
        setConnected(false);
      },

      onWebSocketError: function () {
        setError('Cannot connect to server — check IP & server running');
        setConnected(false);
      },
    });

    client.activate();
    clientRef.current = client;
  }, [orderId]);

  useEffect(function () {
    connect();
    return function () {
      if (subscriptionRef.current) subscriptionRef.current.unsubscribe();
      if (clientRef.current)       clientRef.current.deactivate();
      subscriptionRef.current = null;
      clientRef.current       = null;
    };
  }, [connect]);

  const disconnect = useCallback(function () {
    if (subscriptionRef.current) subscriptionRef.current.unsubscribe();
    if (clientRef.current)       clientRef.current.deactivate();
    setConnected(false);
  }, []);

  return { data, connected, error, disconnect };
}