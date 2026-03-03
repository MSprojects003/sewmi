package com.sewmi.sewmi_backend.repository;

import com.sewmi.sewmi_backend.entity.Customer;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends MongoRepository<Customer, String> {

    Optional<Customer> findByEmail(String email);

    Optional<Customer> findByNicNumber(String nicNumber);

    List<Customer> findByIsActiveTrue();

    boolean existsByEmail(String email);

    boolean existsByNicNumber(String nicNumber);
}