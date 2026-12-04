---
paths:
  - "apps/**"
  - "modules/feature/**"
  - "modules/platform/**"
---

# Boundary: keep the host thin

The host holds only what cannot live in a module. Every host (Android today, iOS later) would have to repeat whatever is written there.

## Where code goes

| Code | Belongs to |
|---|---|
| A device capability and everything needed to use it: native view or module, permission request and status, error classification | `modules/platform/<name>` |
| A screen of a business flow, with its states and texts | the feature that owns the flow |
| Registering roots, native navigation, configuration, building adapters and connecting modules | `apps/host-*` |

## Rules

1. **A platform module is self-sufficient.** A consumer must not have to implement its permission handling or interpret its errors.
2. **A feature owns its screens.** Not importing a platform module is no reason to move a screen to the host: make the port smaller instead, so it asks only for the capability.
3. **A host adapter only connects.** No screens, user-facing texts, state machines or business rules. If an adapter needs them, the port or the platform module is incomplete.
4. **Reuse is not assumed.** A screen with one consumer stays in its feature; extract it to a shared module when a second consumer exists.
5. **Say it before writing it.** If a task seems to need more than wiring in the host, explain why and ask first.
6. **No temporary test screens left in the host.** Remove them before the change is done.
