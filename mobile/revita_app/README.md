# ReVita móvil

Aplicación Flutter con Clean Architecture (`domain`, `data`, `presentation`).
La URL por defecto de la API v1 es `http://localhost:3000/api/v1`.

## Ejecutar contra el backend

```powershell
flutter pub get
flutter run -d chrome --web-port 5000 `
  --dart-define=API_BASE_URL=http://localhost:3000/api/v1
```

Para Chrome, autoriza `http://localhost:5000` en `CORS_ORIGINS` del backend.
En un emulador Android, `localhost` es el propio emulador; cuando se agregue
el target nativo Android, usa `http://10.0.2.2:3000/api/v1` como
`API_BASE_URL`:

```powershell
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

Este checkout no incluye actualmente los directorios `android/` ni `ios/`;
la ejecución nativa requiere generar esos targets y configurar permisos de
ubicación. La integración Web sí está incluida.

El respaldo de credenciales demo está desactivado por defecto. Solo se habilita
explícitamente con `--dart-define=USE_DEMO_FALLBACK=true`; acepta
`demo@revita.co` / `Revita123*` únicamente si la API no responde, nunca cuando
el backend devuelve un error HTTP.

La sesión se guarda con `flutter_secure_storage`. Reportes, materiales, barrios
y saldo de puntos se consultan desde la API. Crear un reporte requiere foto;
la ubicación GPS es opcional.
