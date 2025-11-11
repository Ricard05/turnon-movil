# Implementación de Magic Link con Deep Linking para App Móvil

## Índice
1. [Flujo completo simplificado](#flujo-completo-simplificado)
2. [Comparación: Email vs SMS](#comparación-email-vs-sms)
3. [Cambios necesarios en el backend](#cambios-necesarios-en-el-backend)
4. [Implementación con Email](#implementación-con-email)
5. [Implementación con SMS](#implementación-con-sms)
6. [Solución híbrida (Recomendada)](#solución-híbrida-recomendada)
7. [Configuración en Expo](#configuración-en-expo)
8. [Casos especiales](#casos-especiales)

---

## Flujo completo simplificado

### Paso 1: Empleado crea un turno (desde web/admin)
- Empleado ingresa datos del paciente y detalles del turno
- Hace click en "Crear turno"
- Backend recibe el POST en `/api/turns`

### Paso 2: Backend automáticamente (sin intervención del paciente)
- ✅ Guarda el turno en la base de datos
- ✅ Genera un token UUID para el magic link
- ✅ Guarda el magic link en la tabla `magic_links` (expira en 15 min)
- ✅ **Envía SMS/Email al paciente** con el deep link

### Paso 3: Paciente recibe el mensaje
**Ejemplo de SMS:**
```
Hola Juan, tu turno está confirmado para el 08/11 a las 10:00.

Ver detalles: turnon://auth/verify?token=abc-123-xyz
```

**Ejemplo de Email:**
```
Asunto: Tu turno ha sido confirmado

Hola Juan Pérez,

Tu turno ha sido confirmado para el 08/11/2025 a las 10:00

Servicio: Consulta Médica
Empresa: Clínica Axolotl

[ABRIR MI TURNO] ← turnon://auth/verify?token=abc-123-xyz
```

### Paso 4: Paciente hace click en el link
- El sistema operativo detecta el scheme `turnon://`
- **Automáticamente abre la app TurnOn** (si está instalada)
- La app se abre y recibe el URL completo: `turnon://auth/verify?token=abc-123-xyz`

### Paso 5: La app automáticamente (en segundo plano)
- Extrae el token del URL: `abc-123-xyz`
- Llama al backend: `POST /api/auth/magic-link/verify` con `{token: "abc-123-xyz"}`
- Backend verifica el token y retorna JWT + datos del turno
- **Guarda el JWT en AsyncStorage** del teléfono
- **Redirige automáticamente** a la pantalla de detalles del turno

### Paso 6: Usuario ve su turno
- El paciente **nunca vio una pantalla de login**
- Ve todos los detalles de su turno
- Puede interactuar con la app

### Paso 7: Próximas veces que abra la app
- La app verifica si hay un JWT guardado en AsyncStorage
- Si existe y no expiró → Va directo a ver su turno
- Si expiró → Muestra mensaje para solicitar nuevo link

---

## Comparación: Email vs SMS

### Email

#### Ventajas ✅
- **Gratis**: No tiene costo por mensaje
- **Información completa**: Puedes enviar emails con mucho contenido
- **Historial**: El paciente puede buscar el email después
- **Links alternativos**: Puedes incluir link web de respaldo

#### Desventajas ❌
- **Spam**: Puede llegar a la carpeta de spam (baja tasa de apertura ~20%)
- **Requiere cambio de dispositivo**: Si abre el email en PC, debe copiar el link al móvil
- **Menos inmediato**: El paciente puede tardar en abrir el email
- **Si no tiene app instalada**: El deep link no funcionará

### SMS

#### Ventajas ✅
- **Alta tasa de apertura**: 98% de SMS se abren
- **Sin spam**: No hay filtros de spam
- **Inmediato**: Se abre en segundos
- **Ya está en el móvil**: No necesita cambiar de dispositivo
- **Más confiable**: Para magic links en apps móviles

#### Desventajas ❌
- **Costo**: ~$0.015 USD por SMS (con Twilio)
- **Límite de caracteres**: Máximo 160 caracteres (o 1600 con concatenación)
- **Requiere proveedor**: Necesitas cuenta en Twilio, AWS SNS, etc.

### Comparación directa

| Característica | Email | SMS |
|----------------|-------|-----|
| Costo | Gratis | ~$0.015 USD/msg |
| Tasa de apertura | ~20% | ~98% |
| Inmediatez | Media | Alta |
| Spam | Sí | No |
| Contenido | Ilimitado | 160 chars |
| UX para mobile | Regular | Excelente |

---

## Cambios necesarios en el backend

### 1. Variables de entorno (application.properties)

```properties
# Deep link scheme para la app móvil
app.mobile.deeplink.scheme=turnon://auth/verify

# Configuración de Email (si usas email)
spring.mail.host=smtp.gmail.com
spring.mail.port=587
spring.mail.username=${EMAIL_USERNAME}
spring.mail.password=${EMAIL_PASSWORD}
spring.mail.properties.mail.smtp.auth=true
spring.mail.properties.mail.smtp.starttls.enable=true

# Configuración de SMS (si usas Twilio)
twilio.account.sid=${TWILIO_ACCOUNT_SID}
twilio.auth.token=${TWILIO_AUTH_TOKEN}
twilio.phone.number=${TWILIO_PHONE_NUMBER}
```

### 2. Modificar MagicLinkService

**Agregar método para construir el deep link completo:**

```java
@Service
@RequiredArgsConstructor
public class MagicLinkService {

    @Value("${app.mobile.deeplink.scheme}")
    private String deepLinkScheme;

    // ... métodos existentes ...

    /**
     * Construye el deep link completo para abrir la app móvil
     * @param token Token del magic link
     * @return Deep link completo (ej: turnon://auth/verify?token=abc-123)
     */
    public String buildDeepLink(String token) {
        return deepLinkScheme + "?token=" + token;
    }
}
```

### 3. Modificar TurnService.createTurnFromRequest()

**Agregar al final del método (después de guardar el turno):**

```java
@Transactional
public TurnEntity createTurnFromRequest(CreateTurnRequest request) {
    // ... código existente que crea y guarda el turno ...

    TurnEntity savedTurn = turnRepository.save(turn);

    // NUEVO: Generar magic link automáticamente
    String token = magicLinkService.generateMagicLink(savedTurn.getId());
    String deepLink = magicLinkService.buildDeepLink(token);

    // NUEVO: Enviar notificación al paciente
    // Opción 1: Solo SMS
    smsService.sendMagicLinkSms(
        savedTurn.getPatientPhone(),
        savedTurn.getPatientName(),
        deepLink,
        savedTurn
    );

    // Opción 2: Solo Email
    emailService.sendMagicLinkEmail(
        savedTurn.getPatientEmail(),
        savedTurn.getPatientName(),
        deepLink,
        savedTurn
    );

    // Opción 3: Ambos (recomendado)
    smsService.sendMagicLinkSms(...);
    emailService.sendMagicLinkEmail(...);

    return savedTurn;
}
```

---

## Implementación con Email

### 1. Dependencia (pom.xml)

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-mail</artifactId>
</dependency>
```

### 2. Crear EmailService

```java
package com.axolotl.turnonback.service;

import com.axolotl.turnonback.entity.TurnEntity;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    /**
     * Envía un email con el magic link al paciente
     */
    public void sendMagicLinkEmail(String toEmail, String patientName,
                                    String deepLink, TurnEntity turn) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(toEmail);
            helper.setSubject("Tu turno ha sido confirmado");

            String htmlContent = buildEmailTemplate(patientName, deepLink, turn);
            helper.setText(htmlContent, true);

            mailSender.send(message);
        } catch (MessagingException e) {
            throw new RuntimeException("Error sending email: " + e.getMessage());
        }
    }

    private String buildEmailTemplate(String patientName, String deepLink, TurnEntity turn) {
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
        String formattedDate = turn.getStartTime().format(formatter);

        return """
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; }
                    .content { background-color: #f9f9f9; padding: 20px; }
                    .button {
                        display: inline-block;
                        padding: 15px 30px;
                        background-color: #4CAF50;
                        color: white;
                        text-decoration: none;
                        border-radius: 5px;
                        margin: 20px 0;
                    }
                    .info { background-color: white; padding: 15px; margin: 10px 0; border-left: 4px solid #4CAF50; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>Turno Confirmado</h1>
                    </div>
                    <div class="content">
                        <p>Hola <strong>%s</strong>,</p>
                        <p>Tu turno ha sido confirmado exitosamente.</p>

                        <div class="info">
                            <p><strong>Fecha:</strong> %s</p>
                            <p><strong>Servicio:</strong> %s</p>
                            <p><strong>Empresa:</strong> %s</p>
                        </div>

                        <p>Haz click en el siguiente botón para ver los detalles en la app:</p>

                        <a href="%s" class="button">VER MI TURNO</a>

                        <p>O copia este enlace: <code>%s</code></p>

                        <p style="color: #666; font-size: 12px;">
                            Si no puedes abrir el enlace desde tu móvil, también puedes acceder desde:
                            <a href="%s/turns/verify?token=%s">%s/turns/verify?token=%s</a>
                        </p>
                    </div>
                </div>
            </body>
            </html>
            """.formatted(
                patientName,
                formattedDate,
                turn.getService() != null ? turn.getService().getName() : "N/A",
                turn.getCompany() != null ? turn.getCompany().getName() : "N/A",
                deepLink,
                deepLink,
                frontendUrl, extractToken(deepLink),
                frontendUrl, extractToken(deepLink)
            );
    }

    private String extractToken(String deepLink) {
        return deepLink.substring(deepLink.indexOf("token=") + 6);
    }
}
```

---

## Implementación con SMS

### 1. Dependencia (pom.xml)

```xml
<dependency>
    <groupId>com.twilio.sdk</groupId>
    <artifactId>twilio</artifactId>
    <version>9.14.1</version>
</dependency>
```

### 2. Crear SmsService

```java
package com.axolotl.turnonback.service;

import com.axolotl.turnonback.entity.TurnEntity;
import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;

@Service
public class SmsService {

    @Value("${twilio.account.sid}")
    private String accountSid;

    @Value("${twilio.auth.token}")
    private String authToken;

    @Value("${twilio.phone.number}")
    private String fromNumber;

    /**
     * Envía un SMS con el magic link al paciente
     */
    public void sendMagicLinkSms(String toPhone, String patientName,
                                  String deepLink, TurnEntity turn) {
        // Inicializar Twilio
        Twilio.init(accountSid, authToken);

        // Formatear fecha
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM HH:mm");
        String formattedDate = turn.getStartTime().format(formatter);

        // Construir mensaje (máximo 160 caracteres para SMS simple)
        String message = String.format(
            "Hola %s, tu turno está confirmado para el %s.\n\nVer detalles: %s",
            patientName,
            formattedDate,
            deepLink
        );

        // Enviar SMS
        try {
            Message.creator(
                new PhoneNumber(toPhone),      // To
                new PhoneNumber(fromNumber),   // From
                message                         // Body
            ).create();
        } catch (Exception e) {
            throw new RuntimeException("Error sending SMS: " + e.getMessage());
        }
    }
}
```

### 3. Proveedores de SMS alternativos

#### AWS SNS
```xml
<dependency>
    <groupId>software.amazon.awssdk</groupId>
    <artifactId>sns</artifactId>
    <version>2.20.0</version>
</dependency>
```

#### MessageBird
```xml
<dependency>
    <groupId>com.messagebird</groupId>
    <artifactId>messagebird-api</artifactId>
    <version>4.0.0</version>
</dependency>
```

---

## Solución híbrida (Recomendada)

### Enviar SMS + Email para máxima cobertura

```java
@Transactional
public TurnEntity createTurnFromRequest(CreateTurnRequest request) {
    // ... código existente ...

    TurnEntity savedTurn = turnRepository.save(turn);

    // Generar magic link
    String token = magicLinkService.generateMagicLink(savedTurn.getId());
    String deepLink = magicLinkService.buildDeepLink(token);

    try {
        // Canal principal: SMS (más inmediato)
        smsService.sendMagicLinkSms(
            savedTurn.getPatientPhone(),
            savedTurn.getPatientName(),
            deepLink,
            savedTurn
        );
    } catch (Exception e) {
        // Log error pero no falla la creación del turno
        log.error("Error sending SMS: {}", e.getMessage());
    }

    try {
        // Canal secundario: Email (información completa)
        emailService.sendMagicLinkEmail(
            savedTurn.getPatientEmail(),
            savedTurn.getPatientName(),
            deepLink,
            savedTurn
        );
    } catch (Exception e) {
        log.error("Error sending email: {}", e.getMessage());
    }

    return savedTurn;
}
```

### Ventajas de la solución híbrida
- ✅ SMS: Inmediatez y alta tasa de apertura
- ✅ Email: Información completa e historial
- ✅ Redundancia: Si uno falla, el otro funciona
- ✅ UX óptima: El paciente elige su canal preferido

---

## Configuración en Expo

### 1. Configurar app.json

```json
{
  "expo": {
    "name": "TurnOn",
    "slug": "turnon",
    "scheme": "turnon",
    "version": "1.0.0",
    "platforms": ["ios", "android"],
    "android": {
      "package": "com.axolotl.turnon",
      "intentFilters": [
        {
          "action": "VIEW",
          "data": [
            {
              "scheme": "turnon",
              "host": "auth"
            }
          ],
          "category": ["BROWSABLE", "DEFAULT"]
        }
      ]
    },
    "ios": {
      "bundleIdentifier": "com.axolotl.turnon",
      "supportsTablet": true
    }
  }
}
```

### 2. Implementar Deep Link Listener

```javascript
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';

export default function App() {
  const navigation = useNavigation();

  useEffect(() => {
    // Handler para deep links
    const handleDeepLink = async ({ url }) => {
      console.log('Deep link received:', url);

      // Parsear URL: "turnon://auth/verify?token=abc-123"
      const { queryParams } = Linking.parse(url);
      const token = queryParams?.token;

      if (token) {
        await verifyMagicLinkAndLogin(token);
      }
    };

    // Escuchar deep links cuando la app está abierta
    const subscription = Linking.addEventListener('url', handleDeepLink);

    // Verificar si la app se abrió desde un deep link
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink({ url });
    });

    return () => subscription.remove();
  }, []);

  const verifyMagicLinkAndLogin = async (token) => {
    try {
      // Llamar al backend para verificar el token
      const response = await fetch('https://tu-api.com/api/auth/magic-link/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });

      if (!response.ok) {
        throw new Error('Token inválido o expirado');
      }

      const data = await response.json();
      // data = { token: "JWT...", turnId: 123, patientName: "Juan", ... }

      // Guardar JWT en almacenamiento local
      await AsyncStorage.setItem('authToken', data.token);
      await AsyncStorage.setItem('turnId', data.turnId.toString());
      await AsyncStorage.setItem('patientData', JSON.stringify({
        name: data.patientName,
        email: data.patientEmail,
        phone: data.patientPhone
      }));

      // Redirigir a pantalla principal
      navigation.reset({
        index: 0,
        routes: [{ name: 'TurnDetails', params: { turnId: data.turnId } }]
      });

    } catch (error) {
      console.error('Error verifying magic link:', error);
      Alert.alert(
        'Error',
        'El enlace es inválido o ha expirado. Por favor, solicita uno nuevo.'
      );
    }
  };

  return (
    // ... tu app
  );
}
```

### 3. Verificar autenticación al iniciar app

```javascript
useEffect(() => {
  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');

      if (token) {
        // TODO: Opcional - validar que el token no haya expirado
        const turnId = await AsyncStorage.getItem('turnId');

        // Usuario ya autenticado, ir directo a detalles del turno
        navigation.reset({
          index: 0,
          routes: [{ name: 'TurnDetails', params: { turnId: parseInt(turnId) } }]
        });
      } else {
        // No hay token, mostrar pantalla de bienvenida
        navigation.reset({
          index: 0,
          routes: [{ name: 'Welcome' }]
        });
      }
    } catch (error) {
      console.error('Error checking auth:', error);
    }
  };

  checkAuth();
}, []);
```

### 4. Usar JWT en peticiones API

```javascript
const getTurnDetails = async (turnId) => {
  try {
    const token = await AsyncStorage.getItem('authToken');

    const response = await fetch(`https://tu-api.com/api/turns/${turnId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.status === 401) {
      // Token expirado, limpiar y pedir nuevo login
      await AsyncStorage.clear();
      navigation.reset({
        index: 0,
        routes: [{ name: 'Welcome' }]
      });
      return;
    }

    const turnData = await response.json();
    return turnData;

  } catch (error) {
    console.error('Error fetching turn:', error);
  }
};
```

---

## Casos especiales

### 1. ¿Qué pasa si el usuario NO tiene la app instalada?

**Problema:**
- El link `turnon://` no funcionará
- El navegador mostrará un error o no hará nada

**Solución:**
- Incluir en el email un link web alternativo:
```
Si no tienes la app instalada, descárgala aquí:
- Android: https://play.google.com/store/apps/details?id=com.axolotl.turnon
- iOS: https://apps.apple.com/app/turnon/id123456789

O accede desde la web: https://turnon.app/turns/verify?token=abc-123
```

### 2. ¿Qué pasa si el token ya expiró (15 min)?

**Backend:**
```java
// En MagicLinkService.verifyMagicLink()
if (LocalDateTime.now().isAfter(magicLink.getExpiresAt())) {
    magicLink.setStatus("EXPIRED");
    magicLinkRepository.save(magicLink);
    return Optional.empty();
}
```

**Frontend:**
```javascript
// Manejar error 401
Alert.alert(
  'Enlace expirado',
  'El enlace ha expirado. ¿Deseas solicitar uno nuevo?',
  [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Solicitar nuevo', onPress: () => requestNewMagicLink() }
  ]
);
```

**Solución:**
- Aumentar tiempo de expiración a 30 min o 1 hora
- Permitir regenerar el link desde la app/email

### 3. ¿Qué pasa si el JWT de 2 días expira?

**Frontend:**
```javascript
// En cada petición API, verificar status 401
if (response.status === 401) {
  await AsyncStorage.clear();
  Alert.alert(
    'Sesión expirada',
    'Tu sesión ha expirado. Por favor, accede nuevamente desde el enlace que recibiste.'
  );
  navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
}
```

### 4. ¿Qué pasa si el paciente cambia de teléfono?

**Solución:**
- El magic link sigue funcionando (está en el email/SMS)
- Instala la app en el nuevo teléfono
- Hace click en el link del email/SMS
- Se autentica automáticamente

### 5. ¿Seguridad del magic link?

**Medidas implementadas:**
✅ Token único UUID (imposible de adivinar)
✅ Expira en 15 minutos
✅ Solo se puede usar una vez (se marca como USED)
✅ JWT con expiración de 2 días
✅ Asociado a un turno específico

**Recomendaciones adicionales:**
- Enviar solo por canales seguros (SMS/Email del paciente)
- Invalidar tokens anteriores al generar uno nuevo
- Registrar intentos de uso de tokens inválidos (audit log)

---

## Resumen de decisiones

### Opción 1: Solo Email
- ✅ Gratis
- ❌ Baja tasa de apertura
- ✅ Información completa
- **Ideal para:** Presupuesto limitado, info detallada

### Opción 2: Solo SMS
- ❌ Costo (~$0.015/msg)
- ✅ Alta tasa de apertura (98%)
- ✅ Inmediato
- **Ideal para:** Mejor UX, app móvil

### Opción 3: SMS + Email (RECOMENDADO)
- ⚖️ Costo moderado
- ✅ Mejor UX
- ✅ Redundancia
- ✅ Información completa
- **Ideal para:** Máxima confiabilidad

---

## Costos estimados (SMS con Twilio)

| Turnos/mes | Costo/mes | Costo/año |
|------------|-----------|-----------|
| 100 | $1.50 | $18 |
| 500 | $7.50 | $90 |
| 1,000 | $15.00 | $180 |
| 5,000 | $75.00 | $900 |
| 10,000 | $150.00 | $1,800 |

*Precios aproximados con Twilio en Chile/Latam*

---

## Próximos pasos

1. **Decidir canal de notificación:** Email, SMS, o ambos
2. **Configurar proveedor:** Gmail, Twilio, AWS SNS, etc.
3. **Implementar servicios:** EmailService y/o SmsService
4. **Modificar TurnService:** Agregar envío automático
5. **Probar flujo completo:** Crear turno → Recibir link → Abrir app
6. **Configurar Expo:** Deep linking en app.json
7. **Deploy:** Variables de entorno en producción

---

## Referencias

- [Expo Linking Documentation](https://docs.expo.dev/guides/linking/)
- [Twilio SMS API](https://www.twilio.com/docs/sms)
- [Spring Boot Mail](https://spring.io/guides/gs/sending-email/)
- [JWT Best Practices](https://datatracker.ietf.org/doc/html/rfc8725)
