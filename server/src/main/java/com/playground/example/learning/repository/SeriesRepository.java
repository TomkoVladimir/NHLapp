package com.playground.example.learning.repository;

import com.playground.example.learning.entity.Series;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface SeriesRepository extends JpaRepository<Series, Long>, JpaSpecificationExecutor<Series>
{
    static Specification<Series> involvesPlayer(String nickName)
    {
        return (root, query, cb) -> cb.or(
            cb.equal(root.get("playerOne").get("nickName"), nickName),
            cb.equal(root.get("playerTwo").get("nickName"), nickName));
    }

    static Specification<Series> hasCompleted(boolean completed)
    {
        return (root, query, cb) -> cb.equal(root.get("completed"), completed);
    }
}
