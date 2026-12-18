# Adding a new step type

1. **Schema**: add an interface in `src/types.ts` and include it in the `Step` union.
2. **Component**: create `src/components/steps/<Name>Step.tsx`. It receives the step and must follow the contract in `StepProps` (see `registry.tsx`).
3. **Register**: add the type to the map in `src/components/steps/registry.tsx`.
4. **Validate**: add a case in `scripts/validate-content.mjs`.
5. **Document**: add a row to the table in `docs/CONTENT_FORMAT.md`.
