package com.example.payloads;

import com.example.payloads.config.PayloadProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(PayloadProperties.class)
public class PayloadClaimCheckApplication {

    public static void main(String[] args) {
        SpringApplication.run(PayloadClaimCheckApplication.class, args);
    }
}
