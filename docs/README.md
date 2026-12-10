# Memorias del repositorio — índice

Documentación para que **cualquier persona** (negocio, ITSM, quien herede el código) entienda qué hay aquí, dónde vive cada pieza y cómo se relacionan los scripts.

| Documento | Contenido |
|---|---|
| [ARQUITECTURA.md](ARQUITECTURA.md) | Visión general, flujo de datos, piezas de este repo |
| [APPS-SCRIPT.md](APPS-SCRIPT.md) | Scripts: qué hace cada archivo, funciones, propiedades, cómo desplegar |
| [MAPA-ECOSISTEMA.md](MAPA-ECOSISTEMA.md) | Proyectos relacionados (BigQuery dashboard, Looker, repo `monthly-report`) |
| [OPERACION.md](OPERACION.md) | Día a día: sync, pruebas, fallos frecuentes |
| [../AGENTS.md](../AGENTS.md) | Reglas para agentes/Cursor (convenciones Holcim) |
| [../apps-script/README.md](../apps-script/README.md) | Resumen corto de instalación en Apps Script |

## En una frase

Este repositorio guarda:

1. Un **dashboard estático** (`index.html`) con datos embebidos (legado / maqueta).
2. Un **proyecto de Apps Script** (`apps-script/`) que sincroniza ServiceNow → Google Sheets y publica un **Summary** web leyendo esas hojas.

El dashboard “oficial” en línea con BigQuery vive en otro repo y otro proyecto de Apps Script; ver [MAPA-ECOSISTEMA.md](MAPA-ECOSISTEMA.md).
