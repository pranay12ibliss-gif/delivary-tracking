package com.delivary.delivary_tracking.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class EtaCalculationService {

    @Value("${app.eta.average-speed-kmh:30}")
    private double avgSpeedKmh;

    public long calculateSeconds(double riderLat, double riderLon,
                                  double destLat,  double destLon) {
        double distanceKm = haversineKm(riderLat, riderLon, destLat, destLon);
        double timeHours  = distanceKm / avgSpeedKmh;
        return Math.round(timeHours * 3600);
    }

    private double haversineKm(double lat1, double lon1,
                                double lat2, double lon2) {
        final double R = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                 + Math.cos(Math.toRadians(lat1))
                 * Math.cos(Math.toRadians(lat2))
                 * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}