package com.example.payloads.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3AsyncClient;

import java.net.URI;

@Configuration
public class StorageConfig {

    @Bean
    S3AsyncClient s3AsyncClient(PayloadProperties props) {
        PayloadProperties.Storage storage = props.storage();
        return S3AsyncClient.builder()
                // endpointOverride points the SDK at MinIO locally. Leave it out to use AWS S3.
                .endpointOverride(URI.create(storage.endpoint()))
                .region(Region.of(storage.region()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(storage.accessKey(), storage.secretKey())))
                .forcePathStyle(true)
                .build();
    }
}
