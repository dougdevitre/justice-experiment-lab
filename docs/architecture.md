# Architecture — Justice Experiment Lab

## System Overview

```mermaid
flowchart TB
    subgraph Client["Client Applications"]
        SDK[Experiment SDK]
        Dashboard[Experiment Dashboard]
        Wizard[Design Wizard]
    end

    subgraph Core["Core Engine"]
        EM[Experiment Manager]
        VM[Variant Manager]
        HT[Hypothesis Tracker]
    end

    subgraph Assignment["Assignment Layer"]
        AE[Assignment Engine]
        RA[Random Assigner]
        SA[Stratified Assigner]
        FF[Feature Flag Manager]
    end

    subgraph Collection["Data Collection"]
        EC[Event Collector]
        OT[Outcome Tracker]
        SC[Survey Collector]
    end

    subgraph Analysis["Analysis Engine"]
        SE[Stats Engine]
        FC[Fairness Checker]
        RG[Report Generator]
    end

    SDK --> EM
    Dashboard --> EM
    Wizard --> EM
    EM --> VM
    EM --> HT
    EM --> AE
    AE --> RA
    AE --> SA
    AE --> FF
    FF --> EC
    EC --> SE
    OT --> SE
    SC --> SE
    SE --> FC
    FC --> RG
```

## Experiment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft: create()
    Draft --> Review: submit()
    Review --> Active: approve()
    Review --> Draft: revise()
    Active --> Paused: pause()
    Paused --> Active: resume()
    Active --> Completed: reachSampleSize()
    Active --> Stopped: stop()
    Completed --> Archived: archive()
    Stopped --> Archived: archive()
    Archived --> [*]
```

## Assignment Flow

```mermaid
sequenceDiagram
    participant App as Application
    participant AE as Assignment Engine
    participant FF as Feature Flags
    participant DB as Database

    App->>AE: assign(experimentId, userId)
    AE->>DB: check existing assignment
    alt Already assigned
        DB-->>AE: existing variant
    else New user
        AE->>AE: select strategy (random/stratified)
        AE->>AE: compute variant assignment
        AE->>DB: persist assignment
    end
    AE->>FF: update feature flags
    AE-->>App: { variant, flags }
```

## Data Collection Pipeline

```mermaid
flowchart LR
    subgraph Sources["Event Sources"]
        UI[UI Events]
        API[API Events]
        Survey[Survey Responses]
        Outcomes[Case Outcomes]
    end

    subgraph Processing["Event Processing"]
        Buffer[Event Buffer]
        Validate[Validator]
        Enrich[Enricher]
    end

    subgraph Storage["Storage"]
        Events[(Event Store)]
        Aggregates[(Aggregates)]
    end

    UI --> Buffer
    API --> Buffer
    Survey --> Buffer
    Outcomes --> Buffer
    Buffer --> Validate
    Validate --> Enrich
    Enrich --> Events
    Events --> Aggregates
```

## Fairness Analysis Pipeline

```mermaid
flowchart TB
    Results[Experiment Results] --> Split[Split by Protected Attributes]
    Split --> Race[Race Groups]
    Split --> Language[Language Groups]
    Split --> Income[Income Groups]
    Race --> DI1[Disparate Impact Ratio]
    Language --> DI2[Disparate Impact Ratio]
    Income --> DI3[Disparate Impact Ratio]
    DI1 --> Check{Ratio >= 0.8?}
    DI2 --> Check
    DI3 --> Check
    Check -->|Yes| Pass[Fair — Proceed]
    Check -->|No| Flag[Flagged — Review Required]
    Flag --> Remediate[Suggest Remediation]
```
