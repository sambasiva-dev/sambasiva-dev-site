package com.example.orders;

import java.time.Instant;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class OrderEventsApplication {

    public static void main(String[] args) {
        SpringApplication.run(OrderEventsApplication.class, args);
    }

    // Demo only: publish a few events for two orders when the application starts.
    @Bean
    CommandLineRunner demo(OrderEventPublisher publisher) {
        return args -> {
            publisher.publish(new OrderEvent("order-1001", "customer-42", "OrderPlaced", 1, Instant.now()));
            publisher.publish(new OrderEvent("order-1002", "customer-7", "OrderPlaced", 1, Instant.now()));
            publisher.publish(new OrderEvent("order-1001", "customer-42", "OrderPaid", 2, Instant.now()));
            publisher.publish(new OrderEvent("order-1001", "customer-42", "OrderShipped", 3, Instant.now()));
        };
    }
}
