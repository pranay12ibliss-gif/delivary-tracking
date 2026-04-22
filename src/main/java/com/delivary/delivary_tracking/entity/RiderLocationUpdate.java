package com.delivary.delivary_tracking.entity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RiderLocationUpdate {

    private String orderId;
    private String riderId;
    private double latitude;
    private double longitude;

    // PLACED | PREPARING | PICKED | ON_THE_WAY | DELIVERED
    private String status;

    private Instant timestamp = Instant.now();
}