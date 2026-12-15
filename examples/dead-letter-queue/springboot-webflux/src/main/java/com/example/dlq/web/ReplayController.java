package com.example.dlq.web;

import com.example.dlq.service.ReplayService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
public class ReplayController {

    private final ReplayService replayService;

    public ReplayController(ReplayService replayService) {
        this.replayService = replayService;
    }

    // Fix the cause before you replay. A record that still fails is parked again.
    @PostMapping("/replay")
    public Mono<Map<String, Integer>> replay() {
        return replayService.replay().map(count -> Map.of("replayed", count));
    }
}
