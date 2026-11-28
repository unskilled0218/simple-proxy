# Plan review

- [Health dashboard](#health-dashboard)

## Health dashboard

Mode: Health Dashboard. Scope: task 002 plan. No implementation diff. Architecture 100, debt 99, test quality 99; composite 99/100.

```mermaid
graph LR
  Operator --> Release
  Release --> Buildx
  Release --> Git
  Release --> Gitea
```

- Debt (Suggestion): release state and locks are not in the project ignore list. They can dirty the checkout during publication. Adopt the template's ignore entries.
- Test quality (Suggestion): the template reads `VERSION`, while npm also stores the version in two files. A manual bump can drift. Verify metadata agreement as part of the release checks.
