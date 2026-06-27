# main.md — Bitácora de Producción

## Reglas para agentes

1. **main** es la rama de producción. Solo recibe merges desde `develop` cuando una fase completa está validada en su Checkpoint Gate.
2. Cada entrada en este archivo documenta **un merge a producción**: qué fase o feature se promociona, qué cambios incluye, y quién autorizó el merge.
3. No se hacen commits directos a `main`. Todo cambio entra vía merge desde `develop`.

## Formato de cada entrada

```
### YYYY-MM-DD HH:MM — Título del merge

- **Fase / Feature:** [ej: Fase 1 — MVP File-Native]
- **Commits incluidos:** [hash1, hash2, ...]
- **Autor del merge:** [nombre / agente]
- **Revisión / Gate:** [quién validó el Checkpoint Gate]
- **Descripción:** [qué se incorpora a producción]
```

---

## Bitácora

*(Sin merges a producción aún — el proyecto está en desarrollo activo en `develop`.)*
