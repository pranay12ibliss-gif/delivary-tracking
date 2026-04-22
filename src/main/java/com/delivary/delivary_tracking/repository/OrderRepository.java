package com.delivary.delivary_tracking.repository;

import com.delivary.delivary_tracking.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, String> {

    Optional<Order> findByIdAndCustomerId(String id, String customerId);

    Optional<Order> findByIdAndRiderId(String id, String riderId);
}