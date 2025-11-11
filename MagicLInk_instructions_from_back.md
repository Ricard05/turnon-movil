# Integración de Magic Link (Backend → App Móvil)

Este documento resume el estado actual del backend, el flujo deseado y los ajustes que debe implementar la app móvil (React Native) para soportar el login mediante Magic Link, generar una sesión válida por ~48 h y consumir los servicios protegidos.

---

## 1. Estado actual del backend

- Proyecto Spring Boot 3.5.6 (`turnon-backend`) con persistencia en PostgreSQL 16.
- Al crear un turno con `POST /api/turns`, el backend:
  - Valida las entidades relacionadas (`companyId`, `serviceId`, `userId`, `createdByUserId`).
  - Inserta el turno en la tabla `turns` (requiere columnas `patient_name`, `patient_email`, `patient_phone`, además de las columnas clásicas).
  - Genera automáticamente un token de Magic Link (`UUID`) y construye el deep link usando la propiedad `app.mobile.deeplink.scheme` (por defecto `turnon://auth/verify`).
  - Envía el enlace via email (o SMS cuando se habilite Twilio).
- Flujo de verificación todavía pendiente de consumo desde la app móvil: `POST /api/auth/magic-link/verify`.
- Tokens JWT del backend:
  - Usuarios internos (`role = ADMIN | USER`) reciben JWT estándar.
  - Pacientes con Magic Link reciben un JWT de 48 h (`role = PATIENT`, `subject = turn-{id}`).
- Seguridad: Spring Security exige JWT en todas las rutas excepto `/api/auth/**`.

---

## 2. Endpoints relevantes

### 2.1. Solicitud de Magic Link (backend interno)

- Se dispara automáticamente al crear el turno (`POST /api/turns`).
- Payload sugerido al crear turno (requiere usuario interno autenticado):
  ```json
  {
    "patientName": "Diego Cumplido",
    "patientEmail": "dcumplido04@gmail.com",
    "patientPhone": 56912345678,
    "companyId": 1,
    "serviceId": 2,
    "userId": 2,
    "createdByUserId": 2,
    "startTime": "2025-11-06T10:00:00",
    "endTime": "2025-11-06T11:00:00",
    "status": "PENDING",
    "turn": "Consulta general"
  }
  ```
- Respuesta:
  ```json
  {
    "message": "Turn created and magic link generated successfully",
    "id": 123
  }
  ```
- Magic Link generado:
  - Profundo (app): `turnon://auth/verify?token=<uuid>`
  - Fallback web: `http(s)://<FRONTEND_URL>/turns/verify?token=<uuid>`

### 2.2. Verificación de Magic Link (app móvil)

- Endpoint: `POST /api/auth/magic-link/verify`
- Headers: `Content-Type: application/json`
- Body:
  ```json
  {
    "token": "<uuid_del_magic_link>"
  }
  ```
- Respuesta esperada (ejemplo, depende del DTO final en backend):
  ```json
  {
    "token": "<JWT_válido_48h>",
    "message": "Magic link verified successfully",
    "turnId": 123,
    "patientName": "Diego Cumplido",
    "patientEmail": "dcumplido04@gmail.com",
    "patientPhone": 56912345678,
    "startTime": "2025-11-06T10:00:00",
    "endTime": "2025-11-06T11:00:00",
    "status": "PENDING",
    "serviceName": "Consulta General",
    "companyName": "Clínica TurnOn"
  }
  ```
- Códigos de error relevantes:
  - `400 / 410`: token inválido o expirado (15 min).
  - `409 / 423`: token ya consumido o bloqueado.
  - `500`: error interno (loggear y reintentar).

### 2.3. Consumo de endpoints protegidos

- Cualquier ruta fuera de `/api/auth/**` requiere `Authorization: Bearer <JWT>`.
- Para pacientes autenticados con magic link, el JWT incluye `role: PATIENT` y `subject: turn-{id}`. El backend valida que el paciente solo acceda a su turno.

---

## 3. Requisitos para la app móvil (React Native)

### 3.1. Deep linking

1. **Esquema personalizado**: `turnon://auth/verify?token=...`
   - Android:
     - Añadir `<intent-filter>` en el `AndroidManifest.xml` para el esquema `turnon`, host `auth`, pathPrefix `/verify`.
     - Gestionar la recepción en el `MainActivity` o en el módulo de navegación (React Navigation `Linking`).
   - iOS:
     - Registrar `CFBundleURLTypes` en `Info.plist` con el esquema `turnon`.
     - Implementar `onOpenURL` (React Native Linking) o AppDelegate `openURL` si se usa bridge nativo.

2. **App / Universal Links** (opcional pero recomendado):
   - `https://<frontend>/turns/verify?token=...` debería intentar redirigir a `turnon://...`.
   - Configurar Android App Links y Apple Universal Links para apertura automática si la app está instalada.

3. **Fallback web**:
   - La web (`localhost:3000` en dev) muestra botón “Abrir en la app” que lanza `turnon://auth/verify?token=...`.
   - Si la app no está instalada, ofrecer acción alternativa (ej. descargar app).

### 3.2. Flujo en la app

1. Recibir deep link → extraer query param `token`.
2. Mostrar loader (“Verificando enlace…”).
3. Consumir endpoint `POST /api/auth/magic-link/verify`.
4. En caso de éxito:
   - Guardar el JWT de 48 horas en almacenamiento seguro:
     - Android: `EncryptedSharedPreferences` o `react-native-keychain`.
     - iOS: Keychain (vía `react-native-keychain`).
   - Guardar datos del turno (turnId, horarios, paciente) para navegación y cache.
   - Actualizar el estado global (`Context`, Redux, Zustand, etc.) marcando sesión iniciada con rol `PATIENT`.
   - Redirigir al flujo de la app (p.ej. pantalla de detalle del turno).
5. Manejo de errores:
   - `400/410`: token caducado → mostrar mensaje + botón “Solicitar nuevo enlace”.
   - `409/423`: token ya usado → mensaje “Este enlace ya fue utilizado. Solicita uno nuevo.”.
   - Otros: “No pudimos verificar el enlace. Inténtalo más tarde.”
6. Al expirar el JWT (claim `exp`) → limpiar storage y enviar al usuario al flujo de solicitud de magic link.

### 3.3. Consumir API autenticada

- Configurar `fetch`/Axios:
  - Interceptor que lea el JWT seguro y lo agregue al header `Authorization`.
  - Manejar 401: limpiar sesión y redirigir al flujo de magic link.
- Ejemplos de rutas relevantes (según back actual):
  - `GET /api/turns/{turnId}` → obtiene detalle del turno.
  - `GET /api/turns/user/{userId}` → opcional, validado por backend para rol PATIENT.

### 3.4. Analítica y métricas

- Registrar en analytics (AppCenter, Firebase, etc.):
  - Intento exitoso de verificación.
  - Link expirado/ya usado.
  - Fallback a navegador.

### 3.5. Seguridad

- No almacenar el token mágico raw una vez consumido.
- Limpiar parámetros en memoria/UI tras éxito.
- Evitar mostrar el token en logs de producción.
- Considerar rate limit / captcha en el frontend cuando se soliciten magic links (a futuro).

---

## 4. Checklist para el equipo móvil

- [ ] Configurar deep linking en Android (intent filter + React Navigation linking).
- [ ] Configurar deep linking en iOS (Info.plist + Linking).
- [ ] Implementar hook/efecto que escuche `Linking.addEventListener('url', ...)`.
- [ ] Parsear query `token` y disparar `verifyMagicLink(token)`.
- [ ] Crear servicio API:
  ```ts
  async function verifyMagicLink(token: string) {
    const response = await api.post('/api/auth/magic-link/verify', { token });
    return response.data as { token: string; turnId: number; ... };
  }
  ```
- [ ] Almacenar JWT en storage seguro (`react-native-keychain` o similar).
- [ ] Configurar interceptores para enviar `Authorization: Bearer`.
- [ ] Manejar errores específicos (expirado, usado, error general).
- [ ] Navegar al flujo autenticado (screen de detalle, home, etc.).
- [ ] Mostrar mensajes UX claros en cada estado.
- [ ] Implementar logout cuando el JWT caduque o sea inválido.
- [ ] Probar escenarios:
  - App cerrada → abrir enlace desde correo.
  - App abierta en background → deep link.
  - Token expirado.
  - Token usado dos veces.
  - Sin conexión.

---

## 5. Notas adicionales para backend

- Asegurar que la respuesta de `verify` incluya:
  - JWT 48 h (`token`).
  - Datos mínimos para la app (turnId, patient, service, company).
  - Mensajes claros.
- Añadir endpoint para solicitar reenvío de magic link si aún no existe (`POST /api/auth/magic-link/request`).
- Añadir auditoría/logging de consumo de magic links (fecha, IP, dispositivo).
- Considerar invalidar tokens previos si se genera uno nuevo para el mismo turno.

---

## 6. Referencias rápidas

- Deep link base: `turnon://auth/verify?token=<uuid>`
- Fallback web base: `https://<FRONTEND_URL>/turns/verify?token=<uuid>`
- Backend verify: `POST /api/auth/magic-link/verify`
- Header: `Authorization: Bearer <JWT_PATIENT>` para rutas protegidas.
- Expiración magic link: 15 min (ajustable en backend).
- Expiración JWT paciente: 48 h (configurable via `jwt.expiration`).

---

Con estos pasos, la app móvil podrá completar el login con magic link, almacenar el JWT de 48 h de manera segura y navegar en la experiencia autenticada acorde a lo definido en el backend.

