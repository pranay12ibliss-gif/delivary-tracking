package com.delivary.delivary_tracking.controller;

import com.delivary.delivary_tracking.entity.DeliveryStatusPayload;
import com.delivary.delivary_tracking.entity.Order;
import com.delivary.delivary_tracking.entity.RiderLocationUpdate;
import com.delivary.delivary_tracking.service.EtaCalculationService;
import com.delivary.delivary_tracking.service.OrderService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.annotation.SubscribeMapping;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Slf4j
@Controller
@RequiredArgsConstructor
public class DeliveryTrackingController {

    private final SimpMessagingTemplate messagingTemplate;
    private final OrderService           orderService;
    private final EtaCalculationService  etaService;

    /**
     * Rider app → /app/rider/location
     * Location push chestundi — customer ki orderId based ga route cheyyi
     */
    @MessageMapping("/rider/location")
    public void handleRiderLocation(RiderLocationUpdate update,
                                    Principal principal) {

        log.debug("Location received → orderId: {}", update.getOrderId());

        // Null-safe: principal null ayina update lo riderId use cheyyi
        String riderId = (principal != null)
            ? principal.getName()
            : (update.getRiderId() != null ? update.getRiderId() : "unknown");

        // Order DB lo lekapote skip
        Order order;
        try {
            order = orderService.findById(update.getOrderId());
        } catch (RuntimeException ex) {
            log.warn("Order not found: {} — message dropped", update.getOrderId());
            return;
        }

        // ETA calculate
        long etaSecs = etaService.calculateSeconds(
            update.getLatitude(),   update.getLongitude(),
            order.getDeliveryLat(), order.getDeliveryLon()
        );

        // Status DB lo update
        if (update.getStatus() != null) {
            orderService.updateStatus(update.getOrderId(), update.getStatus());
        }

        // Payload build
        DeliveryStatusPayload payload = new DeliveryStatusPayload();
        payload.setOrderId(update.getOrderId());
        payload.setLocation(update);
        payload.setEtaSeconds(etaSecs);
        payload.setStatusMessage(resolveMessage(update.getStatus(), etaSecs));

        // ONLY this customer ki push — orderId filtering here
        // /user/{customerId}/queue/order/{orderId}
        messagingTemplate.convertAndSendToUser(
            order.getCustomerId(),
            "/queue/order/" + update.getOrderId(),
            payload
        );

        log.debug("Pushed to customerId: {} | order: {} | ETA: {}s",
            order.getCustomerId(), update.getOrderId(), etaSecs);
    }

    /**
     * Customer → /app/order/{orderId}/track subscribe chestunnappudu
     * Immediate snapshot return chestundi
     */
    @SubscribeMapping("/order/{orderId}/track")
    public DeliveryStatusPayload onSubscribe(
            @DestinationVariable String orderId,
            Principal principal) {

        log.debug("Customer subscribed → orderId: {}", orderId);

        DeliveryStatusPayload snapshot = new DeliveryStatusPayload();
        snapshot.setOrderId(orderId);

        try {
            Order order = orderService.findById(orderId);
            snapshot.setStatusMessage(
                order.getStatus() != null ? order.getStatus() : "PLACED"
            );
        } catch (RuntimeException ex) {
            snapshot.setStatusMessage("PLACED");
            log.warn("Order {} not in DB, returned default snapshot", orderId);
        }

        return snapshot;
    }

    private String resolveMessage(String status, long etaSecs) {
        if (status == null) return "Updating...";
        return switch (status) {
            case "PLACED"     -> "Order placed!";
            case "PREPARING"  -> "Preparing your order...";
            case "PICKED"     -> "Order picked up!";
            case "ON_THE_WAY" -> "On the way — " + (etaSecs / 60) + " min away";
            case "DELIVERED"  -> "Delivered! Enjoy your meal!";
            default           -> "Processing...";
        };
    }
}