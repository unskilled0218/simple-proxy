# Route management plan

1. Serialize create, edit and remove through one atomic store update. Support renaming and target changes using the existing validation rules.
2. Add authenticated, same-origin PUT and DELETE routes keyed by the original DNS label. Expose Edit and Remove beside each dashboard entry. Prefill the edit form and confirm removal by hostname.
3. Verify persistence, routing changes, conflicts, failure paths and dashboard flows. Update deployment documentation and minor release metadata.
   Force failed edit and removal writes; compare both live state and a reopened store with the original route.
