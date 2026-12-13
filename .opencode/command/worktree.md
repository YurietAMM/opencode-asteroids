---
description: Crea un git worktree en .worktrees/ con un nombre derivado del contexto dado.
agent: build
---

El usuario invocó `/worktree` con el siguiente argumento: $ARGUMENTS

Instrucciones:
1. A partir del argumento (puede o no tener espacios) y deriva un nombre corto en kebab-case (minúsculas, sin espacios ni acentos) que represente el contexto.
2. Ejecuta únicamente el siguiente comando con la tool bash, sin cambiar de directorio y sin pasos adicionales:
   `git worktree add .worktrees/<nombre-derivado>`
3. No hagas nada más: no te cambies de directorio, no ejecutes comandos adicionales ni modifiques archivos. Solo ejecuta la creación del worktree e informa el resultado.
4. Reporta únicamente el resultado del comando (stdout/stderr y código de salida).