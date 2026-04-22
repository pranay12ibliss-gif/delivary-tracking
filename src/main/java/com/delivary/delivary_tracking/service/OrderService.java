package com.delivary.delivary_tracking.service;

import com.delivary.delivary_tracking.entity.Order;
import com.delivary.delivary_tracking.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;

    public Order findById(String orderId) {
        return orderRepository.findById(orderId)
            .orElseThrow(() -> new RuntimeException("Order not found: " + orderId));
    }

    public boolean isRiderAssignedToOrder(String riderId, String orderId) {
        return orderRepository.findByIdAndRiderId(orderId, riderId).isPresent();
    }

    public boolean isOrderOwnedBy(String orderId, String customerId) {
        return orderRepository.findByIdAndCustomerId(orderId, customerId).isPresent();
    }

    public void updateStatus(String orderId, String newStatus) {
        Order order = findById(orderId);
        order.setStatus(newStatus);
        orderRepository.save(order);
    }
}