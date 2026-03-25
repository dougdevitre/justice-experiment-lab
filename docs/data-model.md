# Data Model — Justice Experiment Lab

## Entity Relationship Diagram

```mermaid
erDiagram
    EXPERIMENT {
        string id PK
        string name
        string hypothesis
        string status
        int sampleSize
        float significanceLevel
        datetime createdAt
        datetime startedAt
        datetime endedAt
    }

    VARIANT {
        string id PK
        string experimentId FK
        string name
        string description
        float weight
        json config
    }

    METRIC {
        string id PK
        string experimentId FK
        string name
        string type
        boolean primary
        string aggregation
    }

    ASSIGNMENT {
        string id PK
        string experimentId FK
        string variantId FK
        string userId
        string strategy
        json demographics
        datetime assignedAt
    }

    EVENT {
        string id PK
        string experimentId FK
        string variantId FK
        string userId
        string eventName
        json properties
        datetime timestamp
    }

    OUTCOME {
        string id PK
        string experimentId FK
        string variantId FK
        string userId
        string caseId
        string outcomeType
        json outcomeData
        datetime recordedAt
    }

    SURVEY_RESPONSE {
        string id PK
        string experimentId FK
        string variantId FK
        string userId
        string questionId
        string answer
        int rating
        datetime submittedAt
    }

    ANALYSIS_RESULT {
        string id PK
        string experimentId FK
        float pValue
        float effectSize
        float confidenceIntervalLow
        float confidenceIntervalHigh
        boolean significant
        json metricResults
        json fairnessReport
        datetime analyzedAt
    }

    EXPERIMENT ||--o{ VARIANT : "has"
    EXPERIMENT ||--o{ METRIC : "measures"
    EXPERIMENT ||--o{ ASSIGNMENT : "assigns"
    EXPERIMENT ||--o{ EVENT : "collects"
    EXPERIMENT ||--o{ OUTCOME : "tracks"
    EXPERIMENT ||--o{ SURVEY_RESPONSE : "surveys"
    EXPERIMENT ||--o{ ANALYSIS_RESULT : "produces"
    VARIANT ||--o{ ASSIGNMENT : "assigned to"
    VARIANT ||--o{ EVENT : "generates"
    VARIANT ||--o{ OUTCOME : "produces"
    VARIANT ||--o{ SURVEY_RESPONSE : "receives"
```
