# Phase 09 dependency graph

Generated from [SOCIALONE_MASTER_V4.md](../../SOCIALONE_MASTER_V4.md) at commit `ba6a76e8361bdbdddb9435782da08f82727c6ea3`. Source SHA-256 `34902334a41f88bc538bf726df090757abeed2b22dfb10ba2d5fe2cd4dcf9eb8`.

Canonical status counts are DONE 90, BLOCKED 22 and PARTIAL 35.
The execution queue has 5 READY, 30 with an explicit blocker and 22 waiting on dependencies without a separate blocker.
42 open tasks have at least one non-DONE direct dependency.

| Task | Status | Direct dependencies | Pending direct dependencies |
| --- | --- | --- | --- |
| A-01 | DONE | — | — |
| A-02 | DONE | A-01 | — |
| A-03 | DONE | A-01 | — |
| A-04 | DONE | A-03 | — |
| A-05 | DONE | A-01 | — |
| A-06 | DONE | A-01 | — |
| A-07 | DONE | A-06 | — |
| A-08 | DONE | A-05 | — |
| A-09 | DONE | A-05 | — |
| A-10 | BLOCKED | A-01 | — |
| A-11 | DONE | A-03 | — |
| A-12 | DONE | A-03, A-05, A-07 | — |
| B-01 | DONE | A-03 | — |
| B-02 | DONE | B-01 | — |
| B-03 | DONE | A-06, A-07 | — |
| B-04 | DONE | B-03, A-05 | — |
| B-05 | DONE | B-03 | — |
| B-06 | DONE | B-05 | — |
| B-07 | DONE | B-05, B-06 | — |
| B-08 | DONE | B-04 | — |
| B-09 | DONE | B-04 | — |
| B-10 | PARTIAL | A-08, B-04 | — |
| B-11 | BLOCKED | B-04 | — |
| C1-01 | DONE | A-03 | — |
| C1-02 | DONE | A-03 | — |
| C1-03 | DONE | C1-01, C1-02 | — |
| C1-04 | DONE | C1-01 | — |
| C1-05 | BLOCKED | A-10 | A-10 |
| C1-06 | BLOCKED | A-10 | A-10 |
| C1-07 | BLOCKED | C1-05, C1-06 | C1-05, C1-06 |
| C1-08 | BLOCKED | C1-07 | C1-07 |
| C1-09 | BLOCKED | C1-08, A-09 | C1-08 |
| C1-10 | BLOCKED | C1-09 | C1-09 |
| C1-11 | BLOCKED | C1-09 | C1-09 |
| C1-12 | BLOCKED | C1-09 | C1-09 |
| C1-13 | BLOCKED | C1-10, C1-11, C1-12, B-07 | C1-10, C1-11, C1-12 |
| C2-01 | DONE | A-03 | — |
| C2-02 | DONE | C2-01 | — |
| C2-03 | DONE | A-09 | — |
| C2-04 | DONE | C2-03 | — |
| C2-05 | DONE | C2-03 | — |
| C2-06 | DONE | C2-05 | — |
| C2-07 | PARTIAL | C2-05, C2-06, B-07 | — |
| C3-01 | DONE | A-01 | — |
| C3-02 | DONE | C3-01 | — |
| C3-03 | DONE | A-09 | — |
| C3-04 | DONE | C3-02, C3-03 | — |
| C3-05 | DONE | C3-02, C3-03 | — |
| C3-06 | DONE | C3-05 | — |
| C3-07 | DONE | C3-05 | — |
| C3-08 | BLOCKED | C3-02, C3-03 | — |
| C3-09 | DONE | C3-02 | — |
| C3-10 | DONE | C3-02 | — |
| C3-11 | PARTIAL | C3-06, C3-07, B-07 | — |
| C3-12 | BLOCKED | C3-11 | C3-11 |
| C3-13 | BLOCKED | C3-11 | C3-11 |
| C3-14 | BLOCKED | C3-11 | C3-11 |
| C3-15 | PARTIAL | C3-02, B-10 | B-10 |
| C3-16 | BLOCKED | C3-08, D-15 | C3-08, D-15 |
| C3-17 | PARTIAL | C3-02, F-09 | F-09 |
| C3-18 | PARTIAL | C3-14, F-08 | C3-14, F-08 |
| C3-19 | BLOCKED | C3-14 | C3-14 |
| C4-01 | PARTIAL | C1-01, C2-01, C3-02, F-09 | F-09 |
| C4-02 | BLOCKED | C1-09, C2-04, C3-04 | C1-09 |
| C4-03 | BLOCKED | C1-13, C2-07, C3-11 | C1-13, C2-07, C3-11 |
| C4-04 | DONE | A-11, D-29 | — |
| C4-05 | PARTIAL | C4-03 | C4-03 |
| C4-06 | PARTIAL | C3-14, F-09 | C3-14, F-09 |
| C4-07 | BLOCKED | D-04, F-09 | F-09 |
| C4-08 | PARTIAL | C3-09, C4-03 | C4-03 |
| C4-09 | BLOCKED | C1-09, C2-04, C3-04 | C1-09 |
| C4-10 | DONE | C1-03, C2-02, C3-02 | — |
| C4-11 | DONE | C1-04, C2-02, C3-02 | — |
| D-01 | DONE | F-01 | — |
| D-02 | DONE | F-01 | — |
| D-03 | DONE | F-01 | — |
| D-04 | DONE | F-01 | — |
| D-05 | DONE | F-01 | — |
| D-06 | DONE | F-01 | — |
| D-07 | DONE | F-01 | — |
| D-08 | DONE | F-01 | — |
| D-09 | DONE | F-01 | — |
| D-10 | DONE | F-01 | — |
| D-11 | DONE | F-01 | — |
| D-12 | PARTIAL | F-01, F-18 | F-18 |
| D-13 | PARTIAL | F-01, F-18 | F-18 |
| D-14 | PARTIAL | F-01, F-18 | F-18 |
| D-15 | PARTIAL | F-01, F-18 | F-18 |
| D-16 | PARTIAL | F-01, F-18 | F-18 |
| D-17 | PARTIAL | F-01 | — |
| D-18 | DONE | F-01 | — |
| D-19 | DONE | F-01 | — |
| D-20 | DONE | F-01 | — |
| D-21 | DONE | F-01 | — |
| D-22 | DONE | F-01 | — |
| D-23 | DONE | F-01 | — |
| D-24 | DONE | F-01 | — |
| D-25 | DONE | F-01 | — |
| D-26 | DONE | F-01 | — |
| D-27 | DONE | F-01 | — |
| D-28 | DONE | F-01 | — |
| D-29 | DONE | A-11 | — |
| D-30 | DONE | F-01 | — |
| E-01 | DONE | F-06 | — |
| E-02 | DONE | F-06 | — |
| E-03 | DONE | F-06 | — |
| E-04 | DONE | F-06 | — |
| E-05 | DONE | F-06 | — |
| E-06 | PARTIAL | F-06 | — |
| E-07 | DONE | F-06 | — |
| E-08 | DONE | F-06 | — |
| E-09 | DONE | F-06 | — |
| E-10 | DONE | F-06 | — |
| E-11 | DONE | F-06 | — |
| E-12 | PARTIAL | F-06 | — |
| E-13 | PARTIAL | F-06 | — |
| E-14 | DONE | F-06 | — |
| E-15 | PARTIAL | F-06, F-09 | F-09 |
| E-16 | PARTIAL | F-06, F-09 | F-09 |
| E-17 | PARTIAL | F-06, F-09 | F-09 |
| E-18 | PARTIAL | F-06, F-09 | F-09 |
| E-19 | PARTIAL | F-06, F-09 | F-09 |
| E-20 | PARTIAL | F-06, F-09 | F-09 |
| E-21 | DONE | F-06 | — |
| E-22 | DONE | F-06 | — |
| E-23 | PARTIAL | F-06 | — |
| E-24 | PARTIAL | F-06 | — |
| F-01 | DONE | A-03 | — |
| F-02 | DONE | A-03 | — |
| F-03 | DONE | A-03 | — |
| F-04 | DONE | F-03 | — |
| F-05 | DONE | B-01, B-02 | — |
| F-06 | DONE | F-04 | — |
| F-07 | DONE | A-12, B-07 | — |
| F-08 | PARTIAL | F-06, F-07 | — |
| F-09 | PARTIAL | F-06, F-07 | — |
| F-10 | PARTIAL | F-08, F-09 | F-08, F-09 |
| F-11 | PARTIAL | F-06, F-12 | F-12 |
| F-12 | PARTIAL | F-06, F-14 | — |
| F-13 | PARTIAL | F-12 | F-12 |
| F-14 | DONE | F-06 | — |
| F-15 | PARTIAL | F-06, F-12 | F-12 |
| F-16 | DONE | F-07, F-14 | — |
| F-17 | DONE | F-04 | — |
| F-18 | PARTIAL | F-07, F-08, F-09 | F-08, F-09 |
| F-19 | DONE | C1-03, C1-04, C3-10, C4-11 | — |
| F-20 | BLOCKED | A-12, B-11, C4-10, D-30, E-24, F-01, F-02, F-03, F-04, F-05, F-06, F-07, F-08, F-09, F-10, F-11, F-12, F-13, F-14, F-15, F-16, F-17, F-18, F-19 | B-11, E-24, F-08, F-09, F-10, F-11, F-12, F-13, F-15, F-18 |
