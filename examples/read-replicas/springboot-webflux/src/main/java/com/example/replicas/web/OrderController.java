package com.example.replicas.web;

import com.example.replicas.model.CreateOrderRequest;
import com.example.replicas.model.Order;
import com.example.replicas.store.PrimaryOrderStore;
import com.example.replicas.store.ReplicaOrderStore;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/orders")
public class OrderController {

    private final PrimaryOrderStore primary;
    private final ReplicaOrderStore replica;

    public OrderController(PrimaryOrderStore primary, ReplicaOrderStore replica) {
        this.primary = primary;
        this.replica = replica;
    }

    // Writes always go to the primary.
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public Mono<ResponseEntity<Order>> create(@RequestBody Mono<CreateOrderRequest> body) {
        return body
                .switchIfEmpty(Mono.error(badRequest("request body is required")))
                .flatMap(req -> {
                    if (req.customerId() == null || req.customerId().isBlank() || req.totalCents() < 0) {
                        return Mono.error(badRequest("customerId is required and totalCents must be >= 0"));
                    }
                    return primary.create(req.customerId(), req.totalCents());
                })
                .map(order -> ResponseEntity
                        .created(URI.create("/orders/" + order.id()))
                        .body(order));
    }

    // Reads go to the replica by default. Send "X-Consistency: strong" to read from the primary,
    // for example right after a write, when the replica may not have the new row yet.
    @GetMapping("/{id}")
    public Mono<ResponseEntity<Order>> get(
            @PathVariable UUID id,
            @RequestHeader(name = "X-Consistency", defaultValue = "eventual") String consistency) {

        boolean strong = "strong".equalsIgnoreCase(consistency);
        Mono<Order> lookup = strong ? primary.get(id) : replica.get(id);
        String servedBy = strong ? "primary" : "replica";

        return lookup
                .map(order -> ResponseEntity.ok().header("X-Served-By", servedBy).body(order))
                .defaultIfEmpty(ResponseEntity.notFound().header("X-Served-By", servedBy).build());
    }

    @GetMapping
    public Flux<Order> list(
            @RequestParam String customerId,
            @RequestParam(defaultValue = "20") int limit) {
        return replica.listByCustomer(customerId, Math.min(Math.max(limit, 1), 100));
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
