package com.example.replicas;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.data.r2dbc.R2dbcDataAutoConfiguration;
import org.springframework.boot.autoconfigure.r2dbc.R2dbcAutoConfiguration;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

// Auto-configuration expects one ConnectionFactory. This app has two (primary and replica),
// so DatabaseConfig creates both and the defaults are turned off.
@SpringBootApplication(exclude = {R2dbcAutoConfiguration.class, R2dbcDataAutoConfiguration.class})
@ConfigurationPropertiesScan
public class ReadReplicasApplication {

    public static void main(String[] args) {
        SpringApplication.run(ReadReplicasApplication.class, args);
    }
}
