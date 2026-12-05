# 🔬 Laboratorio de Electrónica

Aplicación móvil multiplataforma desarrollada con **React Native y Expo** para gestionar los recursos, las reservas y la actividad de un laboratorio de electrónica.

El proyecto se desarrolla como parte de la Práctica de Evaluación Continua 3 de la asignatura Diseño y Despliegue de Aplicaciones Multiplataforma.

**Repositorio:** [GitHub – Laboratorio de Electrónica](URL_DEL_REPOSITORIO)

---

## 📌 Objetivo

Facilitar la gestión de un laboratorio de electrónica mediante una aplicación móvil que permita organizar los turnos de profesores, las reservas de puestos, el inventario de componentes y las incidencias relacionadas con los equipos.

La aplicación contempla tres perfiles de usuario:

- **Administrador:** gestiona los turnos, inventario, puestos e incidencias.
- **Profesor:** consulta la información y los recursos del laboratorio.
- **Alumno:** consulta los turnos, reserva puestos y notifica averías.

## 🚀 Funcionalidades

### 1. Gestión de turnos

- Crear, consultar, modificar y eliminar turnos.
- Registrar asignatura, profesor, grupo, día y horario.
- Consultar los turnos organizados semanalmente.
- Validar horarios.
- Evitar solapamientos entre turnos.

### 2. Reservas y acceso libre

- Consultar las franjas horarias disponibles.
- Comprobar la disponibilidad de los puestos.
- Reservar automáticamente un puesto disponible.
- Cancelar reservas propias.
- Evitar reservas durante las clases.
- Controlar la capacidad disponible del laboratorio.
- Evitar reservas duplicadas y solapamientos.

### 3. Gestión de inventario

- Consultar los materiales del laboratorio.
- Registrar nombre, categoría, cantidad, estado y ubicación.
- Crear, modificar y eliminar materiales.
- Buscar materiales y aplicar filtros.
- Registrar préstamos y devoluciones.
- Actualizar las cantidades disponibles.
- Mostrar avisos de stock mínimo.
- Identificar materiales averiados.
- Registrar necesidades de material por asignatura.

### 4. Gestión de puestos de trabajo

- Visualizar la distribución de los puestos del laboratorio.
- Consultar el estado de cada puesto.
- Organizar los puestos en diferentes mesas.
- Añadir, modificar y eliminar mesas.
- Modificar la capacidad y distribución de los asientos.
- Gestionar los estados de los puestos.
- Notificar averías desde los puestos de trabajo.

### 5. Gestión de incidencias

- Registrar incidencias relacionadas con los puestos.
- Consultar las incidencias existentes.
- Cambiar su estado a pendiente o en revisión.
- Registrar informes de reparación.
- Marcar las incidencias como reparadas.
- Actualizar el estado del puesto tras finalizar la reparación.

---

## 🛠️ Tecnologías utilizadas

- **JavaScript:** lenguaje de programación.
- **React Native:** desarrollo de la aplicación móvil.
- **Expo:** entorno de desarrollo y ejecución.
- **React Hooks:** gestión del estado y del ciclo de vida de los componentes.
- **React Navigation:** navegación entre pantallas.
- **AsyncStorage:** almacenamiento local y persistencia de datos.

---

## 🏗️ Arquitectura del proyecto

El proyecto está organizado en diferentes módulos para separar la navegación, la gestión global de datos y las interfaces de usuario.

```text
LaboratorioElectronica/
│
├── App.js
│
├── src/
│   ├── context/
│   │   └── AppContext.js
│   │
│   ├── data/
│   │   └── initialData.js
│   │
│   ├── navigation/
│   │   └── AppNavigator.js
│   │
│   └── screens/
│       ├── LoginScreen.js
│       ├── HomeScreen.js
│       ├── ShiftsScreen.js
│       ├── ReservationsScreen.js
│       ├── InventoryScreen.js
│       ├── WorkstationsScreen.js
│       └── IncidentsScreen.js
│
├── package.json
└── README.md
```

*La estructura muestra los archivos principales de la aplicación; pueden existir otros archivos auxiliares y de configuración.*

---

## ⚙️ Instalación y ejecución

### Requisitos previos

- Node.js y npm.
- Expo.
- Expo Go en un dispositivo móvil compatible o un emulador Android/iOS.

### 1. Clonar el repositorio

```bash
git clone https://github.com/JaimeMoraleda/Laboratorio-de-Electr-nica.git
```

### 2. Acceder a la carpeta del proyecto

```bash
cd LaboratorioElectronica
```

### 3. Instalar las dependencias

```bash
npm install
```

### 4. Iniciar Expo

```bash
npx expo start
```

Para iniciar limpiando la caché:

```bash
npx expo start -c
```

### 5. Abrir la aplicación

Escanear el código QR desde Expo Go o iniciar la aplicación desde un emulador compatible.

---

## 👥 Roles y permisos

| Funcionalidad | Administrador | Profesor | Alumno |
|---|---|---|---|
| Consultar turnos | Sí | Sí | Sí |
| Gestionar turnos | Sí | No | No |
| Consultar reservas | Todas | Según permisos | Propias |
| Crear reservas | No | No | Sí |
| Cancelar reservas | Todas | No | Propias |
| Gestionar inventario | Sí | No | No |
| Consultar inventario | Sí | Sí | Sí |
| Gestionar puestos | Sí | No | No |
| Notificar averías | Sí | Sí | Sí |
| Gestionar reparaciones | Sí | No | No |

---

## 💾 Persistencia de datos

La aplicación utiliza **AsyncStorage** para almacenar los datos localmente en el dispositivo.

La información se gestiona mediante un contexto global que permite compartir y actualizar los datos entre las distintas pantallas.

Los datos se conservan al cerrar y volver a abrir la aplicación en el mismo dispositivo.

**Limitación:** no existe sincronización de información entre diferentes dispositivos mediante un servidor o una base de datos remota.

---

## 🔐 Acceso a la aplicación

La aplicación incorpora un sistema de acceso de demostración que permite seleccionar un usuario y un rol para comprobar las funcionalidades y los permisos.

Este sistema está destinado a la demostración académica y no constituye un mecanismo de autenticación de producción con contraseñas y gestión segura de cuentas.

---

## 🧪 Pruebas funcionales

Durante el desarrollo se han realizado pruebas de:

- Creación, modificación y eliminación de turnos.
- Validación de horarios y solapamientos.
- Creación y cancelación de reservas.
- Comprobación de disponibilidad de puestos.
- Préstamos y devoluciones de materiales.
- Control de stock mínimo.
- Gestión de mesas y puestos de trabajo.
- Registro y reparación de incidencias.
- Comprobación de permisos por roles.
- Persistencia de datos después de cerrar y volver a abrir la aplicación.

---

## 🔮 Posibles mejoras futuras

- Incorporar autenticación real de usuarios.
- Añadir una API y una base de datos remota.
- Sincronizar información entre dispositivos.
- Implementar notificaciones automáticas.
- Ampliar el sistema de informes y estadísticas.
- Incorporar pruebas automatizadas.

---

## 👨‍💻 Autoría

Proyecto académico desarrollado para la asignatura de **Diseño y Despliegue de Aplicaciones Multiplataforma**.

**Práctica:** Aplicación de gestión para Laboratorio de Electrónica con React Native.