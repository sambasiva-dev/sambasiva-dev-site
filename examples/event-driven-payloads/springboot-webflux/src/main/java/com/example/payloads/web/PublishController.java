package com.example.payloads.web;

import com.example.payloads.model.ErrorResponse;
import com.example.payloads.model.PublishResult;
import com.example.payloads.service.PublishService;
import com.fasterxml.jackson.databind.JsonNode;
import org.apache.kafka.common.errors.RecordTooLargeException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/publish")
public class PublishController {

    private final PublishService publishService;

    public PublishController(PublishService publishService) {
        this.publishService = publishService;
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public Mono<ResponseEntity<Object>> publish(
            @RequestBody Mono<JsonNode> document,
            @RequestParam(defaultValue = "false") boolean forceInline) {
        return document
                .flatMap(body -> publishService.publish(body, forceInline))
                .map(result -> ResponseEntity.accepted().<Object>body(result))
                .onErrorResume(
                        error -> error instanceof RecordTooLargeException,
                        error -> Mono.just(ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                                .<Object>body(new ErrorResponse("MESSAGE_TOO_LARGE", error.getMessage()))))
                .onErrorResume(error -> Mono.just(ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                        .<Object>body(new ErrorResponse("PUBLISH_FAILED", error.getMessage()))));
    }
}
