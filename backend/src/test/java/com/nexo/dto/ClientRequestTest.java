package com.nexo.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ClientRequestTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void acceptsAnOrdinaryClient() {
        assertThat(validator.validate(client("Rua Augusta 10", "Lisboa", "Portugal"))).isEmpty();
    }

    @Test
    void refusesTextLongerThanTheColumns() {
        assertThat(validator.validate(client("x".repeat(256), "x".repeat(101), "x".repeat(101))))
                .extracting(v -> v.getPropertyPath().toString())
                .containsExactlyInAnyOrder("address", "city", "country");
    }

    private static ClientRequest client(String address, String city, String country) {
        return new ClientRequest("Ana Lda", "123456789", "ana@example.com", "210000000", address, city, country);
    }
}
