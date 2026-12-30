# Documentation Index

[Screens](portfolio/screens/README.md) · [Feature guide](08-delivery/Feature_Guide.md) · [Portfolio walkthrough](portfolio/README.md) · [Case study and diagrams](portfolio/Case_Study.md) · [CV and interview notes](portfolio/Interview.md) · [64-story register](07-quality-assurance/Portfolio_Review.md)

> [MVP closure review · S0–8.6](07-quality-assurance/MVP_Closure.md) — Local verification complete for selected flows. Pilot acceptance remains open.

> Map of the Voyage engineering blueprint. Start with [the product vision](01-requirements/Product_Vision.md). All documents are proposals until approved; verified facts are labelled as such in each document and in [QA_Audit_Log](07-quality-assurance/QA_Audit_Log.md).

48 MVP stories (32 in R1 and 16 in R2), 16 flagship additions in R3 and 48 unscheduled improvements in R4+. All 112 stories retain their IDs and acceptance criteria.

The SRS owns behaviour and release scope. The backlog owns sprint assignments. OpenAPI owns HTTP shapes, schema.sql owns the proposed database and design-tokens.json owns visual values. Maintain the companion tables manually in the same change. The original registry generator is unavailable. Run `python3 tools/verification/check_documentation.py`, `openapi-spec-validator docs/03-api/openapi.yaml` and `python3 tools/verification/check_api_examples.py` before merging.

## Suggested reading paths

- **Understand the product:** Product_Vision → SRS → Use cases.
- **Understand the system:** System_Architecture → Technology_Stack → Clean_Architecture → ADRs → Database_Schema.
- **Build a feature:** its requirements/stories → API contract → relevant engineering doc → screen specs → test cases.
- **Build sync or money:** Offline_Sync_Strategy → Conflict_Resolution → Concurrency_and_Idempotency → Expense_Settlement_Algorithm.
- **Build AI:** ADR-005 → AI_Architecture → AI_Tools_and_Schemas → AI_Evaluation_Strategy.

## Contents

### Requirements (`01-requirements/`)

| Document | Purpose |
|---|---|
| [Product_Vision.md](01-requirements/Product_Vision.md) | Vision, personas, principles, scope, success measures |
| [Software_Requirements_Specification.md](01-requirements/Software_Requirements_Specification.md) | SRS: scope, constraints, functional requirements by module, business rules |
| [Actor_Classifications.md](01-requirements/Actor_Classifications.md) | Human actors, external systems, capability matrix |
| [Requirements_and_Use_Cases.md](01-requirements/Requirements_and_Use_Cases.md) | 26 use cases with flows |
| [User_Stories.md](01-requirements/User_Stories.md) | Stories with acceptance criteria |
| [Non_Functional_Requirements.md](01-requirements/Non_Functional_Requirements.md) | Measurable NFRs |
| [Requirements_Traceability_Matrix.md](01-requirements/Requirements_Traceability_Matrix.md) | FR → use case → API → tests → sprint |
| [Edge_Case_Analysis.md](01-requirements/Edge_Case_Analysis.md) | Hard cases and decided behaviour |
| [Glossary.md](01-requirements/Glossary.md) | Terminology |

### Architecture (`02-architecture/`)

| Document | Purpose |
|---|---|
| [System_Architecture.md](02-architecture/System_Architecture.md) | Context, containers, modules, flows, tactics |
| [Technology_Stack.md](02-architecture/Technology_Stack.md) | Stack evaluation, versions, hosting, cost register |
| [Clean_Architecture.md](02-architecture/Clean_Architecture.md) | Layers, ports, boundaries, SOLID |
| [ERD.md](02-architecture/ERD.md) | Entity-relationship diagrams from the live catalog |
| [Database_Schema.md](02-architecture/Database_Schema.md) | Tables, constraints, indexes, transactions, full DDL |
| [schema.sql](02-architecture/schema.sql) | Executable PostgreSQL schema |
| [UML_Class_Diagram.md](02-architecture/UML_Class_Diagram.md) | Domain class diagrams |
| [Activity_Diagrams.md](02-architecture/Activity_Diagrams.md) | Activity flows |
| [SSD.md](02-architecture/SSD.md) | System sequence diagrams |
| [Sequence_Diagrams.md](02-architecture/Sequence_Diagrams.md) | Detailed sequences |
| [State_Machine_Diagrams.md](02-architecture/State_Machine_Diagrams.md) | State machines |
| [Deployment_Diagram.md](02-architecture/Deployment_Diagram.md) | Topology and CI/CD flow |
| [ADR/](02-architecture/ADR/) | ADR-001…010 decisions |

### API (`03-api/`)

| Document | Purpose |
|---|---|
| [API_Standards.md](03-api/API_Standards.md) | Conventions, errors, idempotency, limits |
| [openapi.yaml](03-api/openapi.yaml) | OpenAPI 3.1 contract |
| [WebSocket_Contract.md](03-api/WebSocket_Contract.md) | Socket.IO events |
| [API_Contract_*.md](03-api/) | 14 per-area contracts with examples |

### Engineering (`04-engineering/`)

| Document | Purpose |
|---|---|
| [Offline_Sync_Strategy.md](04-engineering/Offline_Sync_Strategy.md) | Sync protocol |
| [Conflict_Resolution.md](04-engineering/Conflict_Resolution.md) | Merge policy |
| [Concurrency_and_Idempotency.md](04-engineering/Concurrency_and_Idempotency.md) | Locking and idempotency |
| [Expense_Settlement_Algorithm.md](04-engineering/Expense_Settlement_Algorithm.md) | Money maths (verified) |
| [Authentication_and_Authorization.md](04-engineering/Authentication_and_Authorization.md) | Auth and RBAC |
| [Security_Threat_Model.md](04-engineering/Security_Threat_Model.md) | STRIDE and abuse cases |
| [AI_Architecture.md](04-engineering/AI_Architecture.md) | AI design |
| [AI_Tools_and_Schemas.md](04-engineering/AI_Tools_and_Schemas.md) | Tools and schemas |
| [AI_Evaluation_Strategy.md](04-engineering/AI_Evaluation_Strategy.md) | Evaluation plan |
| [Error_Handling.md](04-engineering/Error_Handling.md) | Errors |
| [Data_Privacy_and_Retention.md](04-engineering/Data_Privacy_and_Retention.md) | Privacy and retention |
| [reference-vectors/](04-engineering/reference-vectors/) | Verification script and golden vectors |

### Design (`05-design/`)

| Document | Purpose |
|---|---|
| [Design_Direction.md](05-design/Design_Direction.md) | Editorial Cartography |
| [Design_System.md](05-design/Design_System.md) | Tokens, components, states |
| [design-tokens.json](05-design/design-tokens.json) | Machine-readable tokens |
| [Design_References.md](05-design/Design_References.md) | Analysis of 27 reference images |
| [Mobile_Screen_Specifications.md](05-design/Mobile_Screen_Specifications.md) | 29 screens |
| [Web_Page_Specifications.md](05-design/Web_Page_Specifications.md) | 26 pages |
| [User_Flows.md](05-design/User_Flows.md) | 10 journeys |
| [Accessibility.md](05-design/Accessibility.md) | WCAG 2.2 AA plan |
| [Responsive_Design.md](05-design/Responsive_Design.md) | Breakpoints and layouts |

### Project management (`06-project-management/`)

| Document | Purpose |
|---|---|
| [Project_Roadmap.md](06-project-management/Project_Roadmap.md) | Releases and milestones |
| [Product_Backlog.md](06-project-management/Product_Backlog.md) | Backlog by sprint |
| [Sprint_Planning.md](06-project-management/Sprint_Planning.md) | Sprint plan |
| [Agile_Logbook.md](06-project-management/Agile_Logbook.md) | Living log |
| [Risk_Register.md](06-project-management/Risk_Register.md) | Risks |

### Quality assurance (`07-quality-assurance/`)

| Document | Purpose |
|---|---|
| [Testing_Strategy.md](07-quality-assurance/Testing_Strategy.md) | Strategy |
| [Test_Cases.md](07-quality-assurance/Test_Cases.md) | Test case catalogue |
| [Acceptance_Criteria.md](07-quality-assurance/Acceptance_Criteria.md) | Criteria and exit gates |
| [QA_Audit_Log.md](07-quality-assurance/QA_Audit_Log.md) | Living audit log with Phase 1 results |
| [Performance_Testing.md](07-quality-assurance/Performance_Testing.md) | Performance plan |
| [Security_Testing.md](07-quality-assurance/Security_Testing.md) | Security plan |

### Delivery (`08-delivery/`)

| Document | Purpose |
|---|---|
| [CI_CD_Strategy.md](08-delivery/CI_CD_Strategy.md) | Pipelines |
| [Deployment_Guide.md](08-delivery/Deployment_Guide.md) | Runbook |
| [Observability.md](08-delivery/Observability.md) | Telemetry and SLOs |
| [Setup_Guide.md](08-delivery/Setup_Guide.md) | Developer setup |
| [Preliminary_Report.pdf](08-delivery/Preliminary_Report.pdf) | Illustrated summary of the blueprint |

## Root

| File | Purpose |
|---|---|
| [../README.md](../README.md) | Overview and verification summary |
| [the product vision](01-requirements/Product_Vision.md) | Implementation hand-off |
| [../design reference/](<../design reference/>) | 27 original reference images (mobile 12, web 15) |
