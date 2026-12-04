package com.nexo.service;

import com.nexo.dto.ClientRequest;
import com.nexo.dto.ClientResponse;
import com.nexo.exception.ApiException;
import com.nexo.model.Client;
import com.nexo.repository.ClientRepository;
import com.nexo.repository.TaskRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class ClientService {

    private final ClientRepository clientRepository;
    private final TaskRepository taskRepository;

    public ClientService(ClientRepository clientRepository, TaskRepository taskRepository) {
        this.clientRepository = clientRepository;
        this.taskRepository = taskRepository;
    }

    @Transactional(readOnly = true)
    public List<ClientResponse> getAll() {
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : taskRepository.countGroupedByClient()) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return clientRepository.findAll(Sort.by("name")).stream()
                .map(c -> ClientResponse.from(c, counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public ClientResponse getById(Long id) {
        Client client = find(id);
        return ClientResponse.from(client, taskRepository.countByClientId(id));
    }

    public ClientResponse create(ClientRequest request) {
        String taxId = request.taxId().trim();
        if (clientRepository.existsByTaxId(taxId)) {
            throw ApiException.conflict("Já existe um cliente com este NIF");
        }
        Client client = new Client();
        apply(client, request);
        return ClientResponse.from(clientRepository.save(client), 0);
    }

    public ClientResponse update(Long id, ClientRequest request) {
        Client client = find(id);
        if (clientRepository.existsByTaxIdAndIdNot(request.taxId().trim(), id)) {
            throw ApiException.conflict("Já existe um cliente com este NIF");
        }
        apply(client, request);
        return ClientResponse.from(clientRepository.save(client), taskRepository.countByClientId(id));
    }

    public void delete(Long id) {
        Client client = find(id);
        taskRepository.deleteByClientId(id);
        clientRepository.delete(client);
    }

    Client find(Long id) {
        return clientRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Cliente não encontrado"));
    }

    private void apply(Client client, ClientRequest r) {
        client.setName(r.name().trim());
        client.setTaxId(r.taxId().trim());
        client.setEmail(blankToNull(r.email()));
        client.setPhone(blankToNull(r.phone()));
        client.setAddress(blankToNull(r.address()));
        client.setCity(blankToNull(r.city()));
        client.setCountry(blankToNull(r.country()));
    }

    static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
