# Reglas del Proyecto — Publicaciones Dossil

## Git y Push Automático

- **Obligatorio en cada modificación:** después de realizar y verificar cualquier cambio en el código, configuración o reglas del repositorio (por ejemplo con `npm run build` y `npm run lint` cuando corresponda), debes:
  1. Revisar `git status` para asegurarte de no incluir credenciales, archivos `.env` ni archivos temporales.
  2. Hacer `git add` de los archivos modificados/creados correspondientes a la tarea.
  3. Hacer `git commit -m "<mensaje descriptivo en español>"`.
  4. Hacer `git push origin main` para sincronizar inmediatamente con GitHub (y disparar el deploy automático si está conectado).
  5. Confirmar al usuario el hash del commit y el resultado del push.

## Firebase

- Si se modifica `firestore.rules`, validarlo y desplegarlo con `firebase deploy --only firestore:rules --non-interactive --project publicaciones-dossil` cuando el usuario lo solicite o forme parte del cambio acordado.
