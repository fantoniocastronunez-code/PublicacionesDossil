# Reglas del Proyecto — Publicaciones Dossil

## Versionado Automático

- **Obligatorio en cada commit/git:** antes de hacer `git commit`, debes incrementar el número de versión en `package.json` (SemVer: `patch` para ajustes/correcciones, `minor` para nuevas funcionalidades importantes, `major` para cambios incompatibles).
- `src/components/Navbar.jsx` importa `version` directamente desde `package.json`, así la app siempre muestra la versión actualizada (`vX.Y.Z`) sin desincronizarse.
- Incluye siempre el número de versión (`vX.Y.Z`) al final del mensaje de commit.

## Git y Push Automático

- **Obligatorio en cada modificación:** después de realizar y verificar cualquier cambio en el código, configuración o reglas del repositorio (por ejemplo con `npm run build` y `npm run lint` cuando corresponda), debes:
  1. Incrementar la versión en `package.json` según la regla de Versionado Automático.
  2. Revisar `git status` para asegurarte de no incluir credenciales, archivos `.env` ni archivos temporales.
  3. Hacer `git add` de los archivos modificados/creados correspondientes a la tarea (incluyendo `package.json`).
  4. Hacer `git commit -m "<mensaje descriptivo en español> vX.Y.Z"`.
  5. Hacer `git push origin main` para sincronizar inmediatamente con GitHub (y disparar el deploy automático si está conectado).
  6. Confirmar al usuario la versión asignada, el hash del commit y el resultado del push.

## Firebase

- Si se modifica `firestore.rules`, validarlo y desplegarlo con `firebase deploy --only firestore:rules --non-interactive --project publicaciones-dossil` cuando el usuario lo solicite o forme parte del cambio acordado.
