# Project language

- Use English for source code, comments, email templates, documentation, and
  other nonlocalized project text.
- Keep Spanish website translations in `apps/web/src/messages/es.json`.
  Tests that exercise Spanish translations must retain the corresponding
  localized input and expectations.

# Pre-release data

- Treat existing records as development data until the user confirms the
  first public release. Skip compatibility paths for hypothetical legacy
  records. The user will handle the database reset before launch.

# Code organization

- Keep feature UI in `apps/web/src/features/<feature>/components`, even when
  a single route uses it. Keep data access in the owning feature.
- Group related files in subdirectories named for their workflow or screen
  when a feature directory grows. Keep the hierarchy shallow and colocate
  files that change together.
- Keep `app` focused on route entry points, metadata, and page composition.
  Colocate adapters in `app` when they coordinate route access, navigation, or
  layouts.
- Use one component per file for pages and feature components. Small, tightly
  coupled helper components may share a file within shared UI primitives.
- Give each feature component one presentation responsibility. When it renders
  distinct views with their own controls, give each view its own component
  and keep the parent focused on choosing and composing them.
- Put client workflows that coordinate requests, session recovery, submission
  state, validation, or navigation in feature hooks when they would make the
  component hard to read. Keep simple display state and event handlers local
  when they are easier to follow beside their JSX.
- Prefer guard clauses and early returns for distinct outcomes. Keep the
  success path and error handling easy to follow, and minimize nested
  conditionals. Extract a function or component when it has a clear
  responsibility and makes the flow easier to read.

# Constant conventions

- Give descriptive names to values that represent business rules, limits,
  deadlines, configuration, application states, or communication contracts.
  Avoid numbers or strings whose meaning depends on knowing their context.
- Keep constants close to their owner. Share them within an app when they have
  multiple consumers; use a workspace package when both apps must follow
  exactly the same rule.
- Reuse existing route, form, environment, theme, time, authentication, and error
  catalogs before introducing equivalent constants.
- Include units in names: seconds, milliseconds, bytes, and so on.
- HTML attributes, CSS classes, translation keys, framework route declarations,
  and obvious indices or arithmetic may remain literals. Extract them when they
  represent a decision or contract that needs a name or reuse. Avoid constants
  that merely repeat the same literal without explaining its meaning.
- Preserve existing values and behavior when refactoring constants. Keep
  credentials in environment variables and out of shared catalogs.

# Testing workflow

- Create, update, review, or run tests only when the user explicitly requests it.
- Document known deferred test work without changing test files or configuration.

# Environment file conventions

- Use double quotes around every value in `.env` files and their examples,
  including ports, boolean flags, and empty placeholders.
- Group variables by responsibility and keep each local file and its example in
  the same order. Preserve existing values when reformatting, keep real secrets
  out of examples, and account for the owning loader's interpolation rules.
