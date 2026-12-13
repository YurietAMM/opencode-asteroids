---
name: worktree
description: >-
  Crea un git worktree en .worktrees/<nombre-del-worktree> a partir del argumento
  o contexto proporcionado por el usuario al invocar /worktree.
disable-model-invocation: true
---

# Crear Git Worktree

Crea un nuevo git worktree local dentro de `.worktrees/` usando un nombre derivado del argumento o contexto que te dé el usuario.

## Reglas

1. **Analiza el argumento y contexto recibido** después de `/worktree`.
   - El argumento puede contener una o varias palabras (con o sin espacios), o describir una tarea/feature.
   - Si el argumento ya es un identificador corto y válido sin espacios (ej. `fix-colisiones`), úsalo tal cual (en minúsculas).
   - Si el argumento tiene espacios o es una descripción (ej. `agregar pantalla de pausa` o `corregir bug del escudo`), resúmelo y normalízalo en un nombre corto, descriptivo y válido para Git/carpetas en formato `kebab-case`:
     - Solo minúsculas (`a-z`), dígitos (`0-9`) y guiones (`-`).
     - Sin espacios, tildes/acentos ni caracteres especiales.
     - Sin guiones duplicados ni al inicio/final.
   - Si no se pasó ningún argumento, infiere el nombre a partir del contexto inmediato de la conversación; si tampoco hay contexto claro, pregunta brevemente al usuario qué nombre o descripción desea usar y detente.

2. **Ejecuta únicamente este comando**:
   ```bash
   git worktree add .worktrees/<nombre-del-worktree>
   ```

3. **No hagas nada más**:
   - No te cambies de directorio (`cd`).
   - No ejecutes comandos adicionales de Git ni de inspección previa/posterior.
   - No crees, edites ni borres otros archivos.
   - No comiences a implementar ninguna tarea; solo informa brevemente el resultado del comando (o el error si falló).
