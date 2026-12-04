package com.nexo.dto;

import com.nexo.model.Client;

import java.time.LocalDateTime;

public record ClientResponse(
    Long id,
    String name,
    String taxId,
    String email,
    String phone,
    String address,
    String city,
    String country,
    long taskCount,
    LocalDateTime createdAt
) {
    public static ClientResponse from(Client c, long taskCount) {
        return new ClientResponse(c.getId(), c.getName(), c.getTaxId(), c.getEmail(), c.getPhone(),
                c.getAddress(), c.getCity(), c.getCountry(), taskCount, c.getCreatedAt());
    }
}
