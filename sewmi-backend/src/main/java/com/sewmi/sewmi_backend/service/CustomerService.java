package com.sewmi.sewmi_backend.service;

import com.sewmi.sewmi_backend.dto.CustomerRequest;
import com.sewmi.sewmi_backend.dto.CustomerResponse;
import com.sewmi.sewmi_backend.entity.Customer;
import com.sewmi.sewmi_backend.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository customerRepository;

    // Create new customer
    public CustomerResponse createCustomer(CustomerRequest request) {
        if (customerRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already exists");
        }
        if (customerRepository.existsByNicNumber(request.getNicNumber())) {
            throw new RuntimeException("NIC number already exists");
        }

        Customer customer = Customer.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .address(request.getAddress())
                .nicNumber(request.getNicNumber())
                .isActive(true)
                .build();

        Customer saved = customerRepository.save(customer);
        return mapToResponse(saved);
    }

    // Get all active customers (main view list)
    public List<CustomerResponse> getAllActiveCustomers() {
        return customerRepository.findByIsActiveTrue()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // Get one customer by ID
    public Optional<CustomerResponse> getCustomerById(String id) {
        return customerRepository.findById(id)
                .filter(Customer::isActive)
                .map(this::mapToResponse);
    }

    // Update customer
    public CustomerResponse updateCustomer(String id, CustomerRequest request) {
        Customer customer = customerRepository.findById(id)
                .filter(Customer::isActive)
                .orElseThrow(() -> new RuntimeException("Customer not found or inactive"));

        // Update only provided fields
        if (request.getFullName() != null) customer.setFullName(request.getFullName());
        if (request.getEmail() != null && !request.getEmail().equals(customer.getEmail())) {
            if (customerRepository.existsByEmail(request.getEmail())) {
                throw new RuntimeException("Email already in use");
            }
            customer.setEmail(request.getEmail());
        }
        if (request.getPhone() != null) customer.setPhone(request.getPhone());
        if (request.getAddress() != null) customer.setAddress(request.getAddress());
        if (request.getNicNumber() != null && !request.getNicNumber().equals(customer.getNicNumber())) {
            if (customerRepository.existsByNicNumber(request.getNicNumber())) {
                throw new RuntimeException("NIC number already in use");
            }
            customer.setNicNumber(request.getNicNumber());
        }

        Customer updated = customerRepository.save(customer);
        return mapToResponse(updated);
    }

    // Soft deactivate / delete
    public void deactivateCustomer(String id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Customer not found"));

        customer.setActive(false);
        customerRepository.save(customer);
    }

    private CustomerResponse mapToResponse(Customer customer) {
        CustomerResponse res = new CustomerResponse();
        res.setId(customer.getId());
        res.setFullName(customer.getFullName());
        res.setEmail(customer.getEmail());
        res.setPhone(customer.getPhone());
        res.setAddress(customer.getAddress());
        res.setNicNumber(customer.getNicNumber());
        res.setCreatedAt(customer.getCreatedAt());
        res.setUpdatedAt(customer.getUpdatedAt());
        return res;
    }
}