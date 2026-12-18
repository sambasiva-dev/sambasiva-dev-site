package com.example.order;

import java.math.BigDecimal;

public record Order(String id, BigDecimal amount, String address) {}
