# Sistema Escolar - Frontend

## Descripción y enlaces del proyecto

Aplicación web frontend desarrollada con Angular 20 y TypeScript para la gestión del Sistema Escolar, con autenticación basada en tokens, rutas protegidas por rol, operaciones CRUD para Administradores, Maestros y Alumnos, y visualización de estadísticas con `ng2-charts`.

- **Enlace en producción (Vercel):** `https://<tu-frontend>.vercel.app`
- **Repositorio del backend (Django REST Framework):** https://github.com/Reyvid-byte/sistema_escolar_backend

## Ejecución en local

### Requisitos previos

- Node.js (v20+ / v24.12.0 recomendado) y npm
- Angular CLI (`@angular/cli` 20.x)

### Pasos

1. Clonar el repositorio y entrar a la carpeta del proyecto:

   ```bash
   git clone <url-del-repositorio-frontend>
   cd sistema-escolar-frontend
   ```

2. Instalar dependencias:

   ```bash
   npm install
   ```

3. Verificar que `src/environments/environment.ts` apunte al backend local:

   ```typescript
   export const environment = {
     production: false,
     url_api: "http://127.0.0.1:8000"
   };
   ```

4. Levantar el servidor de desarrollo:

   ```bash
   npm start
   ```

   O mediante Angular CLI:

   ```bash
   ng serve
   ```

   Abrir el navegador en `http://localhost:4200`.

## Despliegue en producción (Vercel)

- En `src/environments/environment.prod.ts` se configura `url_api` con la URL pública HTTPS del backend desplegado en Render (sin barra diagonal al final), aplicada automáticamente durante el build de producción mediante `fileReplacements` en `angular.json`.
- El archivo `vercel.json` define la regla de reescritura hacia `/index.html` para habilitar el enrutamiento SPA de Angular y evitar errores `404` al recargar o acceder directamente a rutas internas (`/login`, `/home`, `/alumnos`, `/maestros`, `/graficas`, etc.).

## Credenciales de prueba (Producción)

| Rol | Correo electrónico | Contraseña |
| :--- | :--- | :--- |
| Administrador | `admin@ejemplo.com` | `<password-admin>` |
| Maestro | `maestro@ejemplo.com` | `<password-maestro>` |
| Alumno | `alumno@ejemplo.com` | `<password-alumno>` |

## Declaración de uso ético de Inteligencia Artificial

En este proyecto se utilizaron herramientas de Inteligencia Artificial (Gemini y Antigravity) únicamente como apoyo técnico para depurar la integración con la API, revisar flujos de Git y configurar el despliegue en Vercel. Todo el código entregado, sus flujos y su arquitectura fueron revisados, validados y comprendidos en su totalidad por el autor.
