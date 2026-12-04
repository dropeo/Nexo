package com.nexo.repository;

import com.nexo.model.Task;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {

    @Override
    @EntityGraph(attributePaths = {"owner", "client"})
    List<Task> findAll(Sort sort);

    boolean existsByOwnerId(Long ownerId);

    @Query("SELECT t.client.id, COUNT(t) FROM Task t GROUP BY t.client.id")
    List<Object[]> countGroupedByClient();

    long countByClientId(Long clientId);

    @Modifying
    @Query("DELETE FROM Task t WHERE t.client.id = :clientId")
    void deleteByClientId(Long clientId);
}
