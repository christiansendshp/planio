# develop.md — Bitácora de Desarrollo

## Reglas para agentes

1. **develop** es la rama de desarrollo activo. Todo el trabajo se hace aquí.
2. Cada agente (humano o IA) **debe agregar una entrada** en este archivo al completar una tarea o cambio significativo.
3. Las entradas describen **cambios atómicos**: una feature, un fix, una refactorización. No se acumulan cambios sin documentar.
4. Antes de empezar una tarea, leer las últimas entradas para entender el estado actual.
5. No borrar ni modificar entradas anteriores.

## Formato obligatorio de cada entrada

```
### YYYY-MM-DD HH:MM — Título breve

- **Qué:** [descripción concreta del cambio]
- **Archivos modificados:** [rutas de archivos relevantes]
- **Motivo:** [por qué se hizo]
- **Agente:** [nombre o ID del agente]
- **Instrucciones para otros agentes:** [si hay pasos necesarios después de este cambio, ej: "ejecutar npm install", "correr migración", etc.]
```

Cada entrada **debe incluir estos 5 campos**. Sin excepción.

---

## Bitácora

*(Sin cambios registrados aún. Primer agente, iniciá la bitácora.)*
