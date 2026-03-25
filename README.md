# 🧪 Justice Experimentation Lab — Test What Actually Improves Outcomes

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)
![Contributions Welcome](https://img.shields.io/badge/contributions-welcome-brightgreen.svg)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)

## The Problem

Justice tech organizations guess what works. Nobody runs controlled experiments on UI flows, messaging, intervention timing, or service delivery. Without data, resources are wasted on ineffective approaches, and the people who need help most continue to fall through the cracks.

## The Solution

An A/B testing framework purpose-built for justice applications. Run experiments on UI flows, messaging, intervention timing, and service delivery models. Measure completion rates, fairness perception, user satisfaction, and actual case outcomes — with guardrails that ensure experiments never create new disparities.

```mermaid
flowchart LR
    A[Experiment Definition<br/>Hypothesis + Variants + Metrics] --> B[Assignment Engine<br/>Random + Stratified + Cohort]
    B --> C[Feature Flag Manager]
    C --> D[Data Collection<br/>Events + Surveys + Outcomes]
    D --> E[Analysis Engine<br/>Statistical Significance +<br/>Effect Size + Bias Check]
    E --> F[Report<br/>Results + Recommendations +<br/>Confidence Intervals]
```

## Who This Helps

- **Justice tech product managers** — make data-driven decisions about features and flows
- **Court administrators** — test notification timing, form redesigns, and process changes
- **Legal aid program directors** — measure which interventions actually move the needle
- **Researchers** — run controlled studies on justice technology effectiveness
- **Funders evaluating interventions** — demand evidence, not anecdotes

## Features

- **Experiment design wizard** — step-by-step hypothesis, variant, and metric definition
- **Random and stratified assignment** — balanced across demographics and case types
- **Feature flag integration** — toggle features by experiment assignment in real time
- **Real-time data collection** — events, surveys, and outcome tracking
- **Statistical significance testing** — p-values, confidence intervals, effect sizes
- **Fairness-aware analysis** — ensure experiments don't create disparities across groups
- **Compliance guardrails** — ethical review checklist and IRB-ready documentation

## Quick Start

```bash
npm install @justice-os/experiment-lab
```

```typescript
import {
  ExperimentManager,
  AssignmentEngine,
  StatsEngine,
  FairnessChecker
} from '@justice-os/experiment-lab';

// 1. Define an experiment
const manager = new ExperimentManager();
const experiment = await manager.create({
  name: 'simplified-filing-flow',
  hypothesis: 'Reducing form fields from 12 to 6 increases completion rate',
  variants: [
    { id: 'control', name: 'Current 12-field form', weight: 0.5 },
    { id: 'treatment', name: 'Simplified 6-field form', weight: 0.5 }
  ],
  metrics: [
    { name: 'completion_rate', type: 'conversion', primary: true },
    { name: 'time_to_complete', type: 'continuous' },
    { name: 'error_count', type: 'count' }
  ],
  sampleSize: 500
});

// 2. Assign users to variants
const engine = new AssignmentEngine({ strategy: 'stratified' });
const assignment = engine.assign(experiment.id, userId, {
  demographics: { language: 'es', caseType: 'family' }
});

// 3. Analyze results when ready
const stats = new StatsEngine();
const results = await stats.analyze(experiment.id);
console.log(`p-value: ${results.pValue}, effect size: ${results.effectSize}`);

// 4. Check for fairness
const fairness = new FairnessChecker();
const report = await fairness.check(experiment.id, {
  protectedAttributes: ['race', 'language', 'income_level']
});
console.log(`Disparate impact: ${report.hasDisparateImpact}`);
```

## Roadmap

| Phase | Milestone | Status |
|-------|-----------|--------|
| 1 | Core experiment lifecycle (create, start, stop, archive) | In Progress |
| 2 | Assignment engine with stratification | Planned |
| 3 | Real-time event collection and outcome tracking | Planned |
| 4 | Statistical analysis engine with fairness checks | Planned |
| 5 | Dashboard UI with experiment design wizard | Planned |
| 6 | Multi-arm bandit and adaptive experiments | Future |
| 7 | Integration with Justice OS analytics platform | Future |

---

## Justice OS Ecosystem

This repository is part of the **Justice OS** open-source ecosystem — 32 interconnected projects building the infrastructure for accessible justice technology.

### Core System Layer
| Repository | Description |
|-----------|-------------|
| [justice-os](https://github.com/dougdevitre/justice-os) | Core modular platform — the foundation |
| [justice-api-gateway](https://github.com/dougdevitre/justice-api-gateway) | Interoperability layer for courts |
| [legal-identity-layer](https://github.com/dougdevitre/legal-identity-layer) | Universal legal identity and auth |
| [case-continuity-engine](https://github.com/dougdevitre/case-continuity-engine) | Never lose case history across systems |
| [offline-justice-sync](https://github.com/dougdevitre/offline-justice-sync) | Works without internet — local-first sync |

### User Experience Layer
| Repository | Description |
|-----------|-------------|
| [justice-navigator](https://github.com/dougdevitre/justice-navigator) | Google Maps for legal problems |
| [mobile-court-access](https://github.com/dougdevitre/mobile-court-access) | Mobile-first court access kit |
| [cognitive-load-ui](https://github.com/dougdevitre/cognitive-load-ui) | Design system for stressed users |
| [multilingual-justice](https://github.com/dougdevitre/multilingual-justice) | Real-time legal translation |
| [voice-legal-interface](https://github.com/dougdevitre/voice-legal-interface) | Justice without reading or typing |
| [legal-plain-language](https://github.com/dougdevitre/legal-plain-language) | Turn legalese into human language |

### AI + Intelligence Layer
| Repository | Description |
|-----------|-------------|
| [vetted-legal-ai](https://github.com/dougdevitre/vetted-legal-ai) | RAG engine with citation validation |
| [justice-knowledge-graph](https://github.com/dougdevitre/justice-knowledge-graph) | Open data layer for laws and procedures |
| [legal-ai-guardrails](https://github.com/dougdevitre/legal-ai-guardrails) | AI safety SDK for justice use |
| [emotional-intelligence-ai](https://github.com/dougdevitre/emotional-intelligence-ai) | Reduce conflict, improve outcomes |
| [ai-reasoning-engine](https://github.com/dougdevitre/ai-reasoning-engine) | Show your work for AI decisions |

### Infrastructure + Trust Layer
| Repository | Description |
|-----------|-------------|
| [evidence-vault](https://github.com/dougdevitre/evidence-vault) | Privacy-first secure evidence storage |
| [court-notification-engine](https://github.com/dougdevitre/court-notification-engine) | Smart deadline and hearing alerts |
| [justice-analytics](https://github.com/dougdevitre/justice-analytics) | Bias detection and disparity dashboards |
| [evidence-timeline](https://github.com/dougdevitre/evidence-timeline) | Evidence timeline builder |

### Tools + Automation Layer
| Repository | Description |
|-----------|-------------|
| [court-doc-engine](https://github.com/dougdevitre/court-doc-engine) | TurboTax for legal filings |
| [justice-workflow-engine](https://github.com/dougdevitre/justice-workflow-engine) | Zapier for legal processes |
| [pro-se-toolkit](https://github.com/dougdevitre/pro-se-toolkit) | Self-represented litigant tools |
| [justice-score-engine](https://github.com/dougdevitre/justice-score-engine) | Access-to-justice measurement |
| [justice-app-generator](https://github.com/dougdevitre/justice-app-generator) | No-code builder for justice tools |

### Quality + Testing Layer
| Repository | Description |
|-----------|-------------|
| [justice-persona-simulator](https://github.com/dougdevitre/justice-persona-simulator) | Test products against real human realities |
| [justice-experiment-lab](https://github.com/dougdevitre/justice-experiment-lab) | A/B testing for justice outcomes |

### Adoption Layer
| Repository | Description |
|-----------|-------------|
| [digital-literacy-sim](https://github.com/dougdevitre/digital-literacy-sim) | Digital literacy simulator |
| [legal-resource-discovery](https://github.com/dougdevitre/legal-resource-discovery) | Find the right help instantly |
| [court-simulation-sandbox](https://github.com/dougdevitre/court-simulation-sandbox) | Practice before the real thing |
| [justice-components](https://github.com/dougdevitre/justice-components) | Reusable component library |
| [justice-dev-starter-kit](https://github.com/dougdevitre/justice-dev-starter-kit) | Ultimate boilerplate for justice tech builders |

> Built with purpose. Open by design. Justice for all.


---

### ⚠️ Disclaimer

This project is provided for **informational and educational purposes only** and does **not** constitute legal advice, legal representation, or an attorney-client relationship. No warranty is made regarding accuracy, completeness, or fitness for any particular legal matter. **Always consult a licensed attorney** in your jurisdiction before making legal decisions. Use of this software does not create any professional-client relationship.

---

### Built by Doug Devitre

I build AI-powered platforms that solve real problems. I also speak about it.

**[CoTrackPro](https://cotrackpro.com)** · admin@cotrackpro.com

→ **Hire me:** AI platform development · Strategic consulting · Keynote speaking

> *AWS AI/Cloud/Dev Certified · UX Certified (NNg) · Certified Speaking Professional (NSA)*
> *Author of Screen to Screen Selling (McGraw Hill) · 100,000+ professionals trained*
