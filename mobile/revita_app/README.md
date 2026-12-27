# ReVita móvil

Aplicación Flutter con Clean Architecture (`domain`, `data`, `presentation`).
La URL base de la API se configura en compilación mediante
`--dart-define=API_BASE_URL=...`; no hay una URL de API predeterminada en el
código. Incluye el prefijo de la API, por ejemplo `/api/v1`.

## Ejecutar

```powershell
$ApiBaseUrl = '<URL_BASE_DE_API_DEL_ENTORNO>'
flutter run -d chrome --web-port 5000 "--dart-define=API_BASE_URL=$ApiBaseUrl"
```

Para Chrome, autoriza el origen de desarrollo en `CORS_ORIGINS` del backend.
En Android, asegúrate de que el valor apunte a una dirección accesible desde el
dispositivo o emulador.

## Compilar APK release

Configura `API_BASE_URL` con la URL HTTPS pública de la API y su prefijo
`/api/v1`:

```powershell
$ApiBaseUrl = 'https://<DOMINIO_PUBLICO>/api/v1'
flutter build apk --release "--dart-define=API_BASE_URL=$ApiBaseUrl"
```

El APK se genera en
`build\app\outputs\flutter-apk\app-release.apk`.

## Firma Android

El manifiesto principal declara acceso a Internet y permisos de ubicación para
Geolocator. Para firmar un release con una clave propia:

1. Copia `android\key.properties.example` a `android\key.properties`.
2. Completa `storeFile`, `storePassword`, `keyAlias` y `keyPassword`.
3. Coloca el keystore donde indique `storeFile` (la ruta es relativa a
   `android\`).

`key.properties` y los keystores `.jks`/`.keystore` están ignorados por Git.
Si `key.properties` no existe, Gradle permite compilar con la firma debug solo
como fallback para pruebas o entrega académica; no distribuyas ese APK como
release de producción. Si existe pero está incompleto o apunta a un keystore
inexistente, Gradle falla explícitamente.

Antes de publicar en una tienda, reemplaza también el `applicationId` de
ejemplo `com.example.revita_app` por el identificador único definitivo y
mantén sincronizado el `namespace` y el paquete de `MainActivity`.

## Aplicación

El respaldo de credenciales demo está desactivado por defecto. Solo se habilita
explícitamente con `--dart-define=USE_DEMO_FALLBACK=true`; acepta
`demo@revita.co` / `Revita123*` únicamente si la API no responde, nunca cuando
el backend devuelve un error HTTP.

La sesión se guarda con `flutter_secure_storage`. Reportes, materiales, barrios
y saldo de puntos se consultan desde la API. Crear un reporte requiere foto;
la ubicación GPS es opcional.
