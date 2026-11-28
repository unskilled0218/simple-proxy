# Implementation

The dashboard now offers a prefilled edit form and hostname-specific removal confirmation. Authenticated same-origin PUT and DELETE requests use the same serialized, atomic store update as creation. New requests see changes after the store has been saved.

Four Node integration tests passed, including retargeting, renaming, deletion, conflict handling, persistence and write-failure rollback. Playwright passed at 360px and 760px, including canceling and confirming removal. Six release checks and local validation passed for version 0.4.0.
