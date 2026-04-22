package com.delivary.delivary_tracking.controller;



import com.delivary.delivary_tracking.entity.Order;
import com.delivary.delivary_tracking.repository.OrderRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.CommandLineRunner;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * App start ayinappudu automatically 3 test orders insert chestundi.
 * Manual SQL run cheskovadam avasaram ledu.
 *
 * REST endpoints:
 *   GET /api/health          → server alive check
 *   GET /api/orders          → all orders list
 *   GET /api/orders/{id}     → single order
 *   POST /api/simulate/{id}  → rider location simulate cheyyi (test ki)
 */
@Slf4j
@Component
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TestDataController implements CommandLineRunner {

    private final OrderRepository orderRepository;

    // ── App start lo run ayyi DB seed chestundi ──────────────────────────────
    @Override
    public void run(String... args) {
        if (orderRepository.count() == 0) {
            seedOrders();
            log.info("✅ 3 test orders inserted into delivery_db");
        } else {
            log.info("✅ Orders already exist — seed skipped");
        }
    }

    private void seedOrders() {
        orderRepository.saveAll(List.of(

            order("ORD001", "cust123", "rider1",
                  "Biryani House", "ON_THE_WAY",
                  17.4326, 78.4071,   // customer delivery location
                  17.4401, 78.4487),  // restaurant location

            order("ORD002", "cust123", "rider2",
                  "Pizza Palace",  "PICKED",
                  17.4326, 78.4071,
                  17.4450, 78.4530),

            order("ORD003", "cust123", "rider3",
                  "Rolls Corner",  "DELIVERED",
                  17.4326, 78.4071,
                  17.4380, 78.4460)
        ));
    }

    private Order order(String id, String custId, String riderId,
                        String restaurant, String status,
                        double dLat, double dLon,
                        double rLat, double rLon) {
        Order o = new Order();
        o.setId(id);
        o.setCustomerId(custId);
        o.setRiderId(riderId);
        o.setRestaurantName(restaurant);
        o.setStatus(status);
        o.setDeliveryLat(dLat);
        o.setDeliveryLon(dLon);
        o.setRestaurantLat(rLat);
        o.setRestaurantLon(rLon);
        return o;
    }

    // ── REST Endpoints ────────────────────────────────────────────────────────

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of(
            "status",  "UP",
            "message", "Delivery Tracking Server is running"
        ));
    }

    @GetMapping("/orders")
    public ResponseEntity<List<Order>> getAllOrders() {
        return ResponseEntity.ok(orderRepository.findAll());
    }

    @GetMapping("/orders/{id}")
    public ResponseEntity<Order> getOrder(@PathVariable String id) {
        return orderRepository.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }
    @PostMapping("/orders")
public ResponseEntity<Order> placeOrder(@RequestBody Map<String, Object> body) {
    
    String orderId       = "ORD" + System.currentTimeMillis(); // unique ID
    String restaurantName = (String) body.get("restaurantName");
    String customerId    = (String) body.getOrDefault("customerId", "cust123");
    
    // Restaurant coordinates body లో వస్తాయి
    double rLat = body.get("restaurantLat") != null 
        ? ((Number) body.get("restaurantLat")).doubleValue() : 17.4401;
    double rLon = body.get("restaurantLon") != null 
        ? ((Number) body.get("restaurantLon")).doubleValue() : 78.4487;

    Order o = new Order();
    o.setId(orderId);
    o.setCustomerId(customerId);
    o.setRiderId(null);          // rider ఇంకా assign కాలేదు
    o.setRestaurantName(restaurantName);
    o.setStatus("PLACED");
    o.setDeliveryLat(17.4326);   // customer location (fixed for now)
    o.setDeliveryLon(78.4071);
    o.setRestaurantLat(rLat);
    o.setRestaurantLon(rLon);

    Order saved = orderRepository.save(o);
    log.info("✅ New order placed: {}", saved.getId());
    
    return ResponseEntity.ok(saved);
}
}
