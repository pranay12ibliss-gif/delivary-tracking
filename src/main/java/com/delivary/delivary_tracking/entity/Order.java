package com.delivary.delivary_tracking.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "orders")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Order {

    @Id
    @Column(length = 50)
    private String id;

    @Column(name = "customer_id", length = 50)
    private String customerId;

    @Column(name = "rider_id", length = 50)
    private String riderId;

    @Column(name = "restaurant_name")
    private String restaurantName;

    @Column(length = 20)
    private String status;

    @Column(name = "delivery_lat")
    private double deliveryLat;

    @Column(name = "delivery_lon")
    private double deliveryLon;

    @Column(name = "restaurant_lat")
    private double restaurantLat;

    @Column(name = "restaurant_lon")
    private double restaurantLon;
}