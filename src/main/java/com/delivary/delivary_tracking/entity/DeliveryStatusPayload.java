package com.delivary.delivary_tracking.entity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryStatusPayload {

    private String orderId;
    private RiderLocationUpdate location;
    private long etaSeconds;
    private String statusMessage;
}