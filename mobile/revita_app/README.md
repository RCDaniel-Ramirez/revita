# ReVita móvil

Aplicación Flutter con el módulo de inicio de sesión organizado por capas.
El dominio no depende de Flutter ni de Dio.

## Inicio de sesión

Sin `API_BASE_URL`, la app muestra el modo demostración y acepta cualquier
correo válido y contraseña no vacía usando una sesión local simulada. No
conecta al backend en ese modo.

Para conectar el backend, inicia el servicio y ejecuta Flutter con la URL base
de la API v1, por ejemplo:

```powershell
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

Usa `http://localhost:3000/api/v1` para un cliente de escritorio/web que se
ejecute en el mismo equipo del backend. En un emulador Android, `10.0.2.2`
apunta al equipo anfitrión.

Los tokens se guardan mediante `SecureStorage`; la implementación actual es
en memoria para desarrollo y se vacía al cerrar la app. Para persistencia en
producción, debe conectarse una implementación segura del sistema operativo.

Las rutas `/reports` y `/reports/new` están reservadas en el router; sus
pantallas aún no forman parte de esta entrega.
