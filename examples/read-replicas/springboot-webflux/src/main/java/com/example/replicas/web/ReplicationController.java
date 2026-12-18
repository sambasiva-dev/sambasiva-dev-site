package com.example.replicas.web;

import com.example.replicas.store.ReplicaOrderStore;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/replication")
public class ReplicationController {

    private final ReplicaOrderStore replica;

    public ReplicationController(ReplicaOrderStore replica) {
        this.replica = replica;
    }

    @GetMapping("/lag")
    public Mono<Map<String, Double>> lag() {
        return replica.replicationLagSeconds()
                .map(seconds -> Map.of("replicaLagSeconds", seconds));
    }
}
