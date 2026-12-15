package com.example.payloads.service;

import com.example.payloads.config.PayloadProperties;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;
import software.amazon.awssdk.core.async.AsyncRequestBody;
import software.amazon.awssdk.core.async.AsyncResponseTransformer;
import software.amazon.awssdk.services.s3.S3AsyncClient;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

/**
 * Blob storage for large payloads. Every method is lazy: the S3 call starts
 * when the Mono is subscribed to, not when it is built.
 */
@Component
public class PayloadStore {

    private final S3AsyncClient s3;
    private final String bucket;

    public PayloadStore(S3AsyncClient s3, PayloadProperties props) {
        this.s3 = s3;
        this.bucket = props.storage().bucket();
    }

    public String bucket() {
        return bucket;
    }

    public Mono<Void> put(String key, byte[] bytes) {
        return Mono.defer(() -> {
            PutObjectRequest request = PutObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .contentType("application/json")
                    .build();
            return Mono.fromFuture(s3.putObject(request, AsyncRequestBody.fromBytes(bytes)));
        }).then();
    }

    /** Fails with NoSuchKeyException when the blob is missing. */
    public Mono<byte[]> get(String key) {
        return Mono.defer(() -> {
            GetObjectRequest request = GetObjectRequest.builder().bucket(bucket).key(key).build();
            return Mono.fromFuture(s3.getObject(request, AsyncResponseTransformer.toBytes()));
        }).map(response -> response.asByteArray());
    }

    public Mono<Void> delete(String key) {
        return Mono.defer(() -> {
            DeleteObjectRequest request = DeleteObjectRequest.builder().bucket(bucket).key(key).build();
            return Mono.fromFuture(s3.deleteObject(request));
        }).then();
    }
}
