-- ============================================================================
-- ADMIN SCHEDULES DASHBOARD — ESQUEMA DE BASE DE DATOS (MySQL 8.0+ / DBeaver)
-- Arquitectura: SaaS Multi-Tenant · Normalización 1FN, 2FN, 3FN y 4FN
-- ============================================================================
-- INSTRUCCIONES PARA DBEAVER:
--   1. Abre este archivo en DBeaver conectado a MySQL 8.0.16+ (o 8.4+).
--   2. Ejecuta todo el script con "Execute SQL Script" (Alt + X).
--   3. En el explorador de DBeaver, haz doble clic en la base
--      `admin_schedules_db` -> pestaña "ER Diagram" para visualizar el diagrama.
--
-- NOTAS TÉCNICAS:
--   - Motor InnoDB + utf8mb4_unicode_ci (correos case-insensitive de forma nativa).
--   - UUIDs almacenados en CHAR(36) con DEFAULT (UUID()) para compatibilidad
--     directa con TypeORM / NestJS / Prisma y lectura limpia en DBeaver.
--   - Todas las fechas/horas operativas (DATETIME) se almacenan en UTC;
--     el frontend/backend formatea según headquarters.timezone (IANA).
--   - Aislamiento multi-tenant reforzado mediante llaves candidatas compuestas
--     UNIQUE (organization_id, id) y FKs compuestas en tablas hijas obligatorias,
--     más triggers de validación para FKs opcionales (ON DELETE SET NULL).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS admin_schedules_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE admin_schedules_db;

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ============================================================================
-- 1. ORGANIZACIONES (Raíz Multi-Tenant)
-- ============================================================================

CREATE TABLE IF NOT EXISTS organizations (
    id                CHAR(36)     NOT NULL DEFAULT (UUID()),
    name              VARCHAR(120) NOT NULL,
    slug              VARCHAR(120) NOT NULL,
    legal_name        VARCHAR(180) NULL,
    tax_id            VARCHAR(50)  NULL COMMENT 'RFC / NIT / Tax ID fiscal',
    email             VARCHAR(255) NULL,
    phone             VARCHAR(30)  NULL,
    logo_url          VARCHAR(500) NULL,
    default_currency  CHAR(3)      NOT NULL DEFAULT 'MXN' COMMENT 'Moneda ISO-4217',
    default_timezone  VARCHAR(64)  NOT NULL DEFAULT 'America/Mexico_City' COMMENT 'Zona horaria IANA',
    country_code      CHAR(2)      NOT NULL DEFAULT 'MX' COMMENT 'País ISO-3166-1 alpha-2',
    status            ENUM('trial', 'active', 'suspended', 'cancelled') NOT NULL DEFAULT 'trial',
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at        TIMESTAMP    NULL DEFAULT NULL,

    PRIMARY KEY (id),
    UNIQUE KEY uq_organizations_slug (slug),
    KEY idx_organizations_status (status),

    CONSTRAINT chk_organizations_name CHECK (CHAR_LENGTH(TRIM(name)) >= 2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Tenant raíz del SaaS. Todas las entidades de negocio dependen de organization_id.';

-- ============================================================================
-- 2. ACCESO, IDENTIDAD Y RBAC (users, permissions, roles, role_permissions)
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
    id                 CHAR(36)     NOT NULL DEFAULT (UUID()),
    email              VARCHAR(255) NOT NULL,
    password_hash      VARCHAR(255) NULL COMMENT 'NULL si autentica solo con OAuth / magic link',
    email_verified_at  DATETIME     NULL,
    last_sign_in_at    DATETIME     NULL,
    created_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Identidad de login (1 persona = 1 cuenta). Puede colaborar en varias organizaciones vía staff.';

CREATE TABLE IF NOT EXISTS permissions (
    id           SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    module       VARCHAR(50)       NOT NULL,
    action       VARCHAR(50)       NOT NULL,
    code         VARCHAR(101)      GENERATED ALWAYS AS (CONCAT(module, ':', action)) STORED,
    description  VARCHAR(255)      NULL,

    PRIMARY KEY (id),
    UNIQUE KEY uq_permissions_module_action (module, action),
    UNIQUE KEY uq_permissions_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Catálogo maestro de permisos modulo:accion (espejo de SYSTEM_PERMISSIONS).';

CREATE TABLE IF NOT EXISTS roles (
    id               CHAR(36)     NOT NULL DEFAULT (UUID()),
    organization_id  CHAR(36)     NULL COMMENT 'NULL = rol plantilla del sistema; NOT NULL = rol propio del tenant',
    is_system        TINYINT(1)   NOT NULL DEFAULT 0,
    code             VARCHAR(50)  NOT NULL,
    name             VARCHAR(80)  NOT NULL,
    description      VARCHAR(255) NULL,
    system_code      VARCHAR(50)  GENERATED ALWAYS AS (IF(is_system = 1, code, NULL)) VIRTUAL,
    created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_roles_org_code (organization_id, code),
    UNIQUE KEY uq_roles_system_code (system_code),
    KEY idx_roles_org (organization_id),

    CONSTRAINT chk_roles_system_scope CHECK (
        (is_system = 1 AND organization_id IS NULL) OR
        (is_system = 0 AND organization_id IS NOT NULL)
    ),
    CONSTRAINT fk_roles_organization
        FOREIGN KEY (organization_id) REFERENCES organizations (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Roles base del sistema (administrator, employee, receptionist) y roles custom por organización.';

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id        CHAR(36)          NOT NULL,
    permission_id  SMALLINT UNSIGNED NOT NULL,

    PRIMARY KEY (role_id, permission_id),
    KEY idx_role_permissions_permission (permission_id),

    CONSTRAINT fk_role_permissions_role
        FOREIGN KEY (role_id) REFERENCES roles (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_role_permissions_permission
        FOREIGN KEY (permission_id) REFERENCES permissions (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Relación N:M de permisos plantilla por rol (2FN / 4FN).';

-- ============================================================================
-- 3. SEDES, HORARIOS DE OPERACIÓN Y CIERRES EXCEPCIONALES
-- ============================================================================

CREATE TABLE IF NOT EXISTS headquarters (
    id                CHAR(36)     NOT NULL DEFAULT (UUID()),
    organization_id   CHAR(36)     NOT NULL,
    name              VARCHAR(120) NOT NULL,
    slug              VARCHAR(120) NOT NULL,
    is_main           TINYINT(1)   NOT NULL DEFAULT 0,
    status            ENUM('active', 'inactive', 'maintenance') NOT NULL DEFAULT 'active',
    timezone          VARCHAR(64)  NOT NULL DEFAULT 'America/Mexico_City',
    email             VARCHAR(255) NULL,
    phone             VARCHAR(30)  NULL,
    whatsapp          VARCHAR(30)  NULL,
    image_url         VARCHAR(500) NULL,
    street            VARCHAR(150) NOT NULL,
    ext_number        VARCHAR(20)  NULL,
    int_number        VARCHAR(20)  NULL,
    neighborhood      VARCHAR(120) NULL,
    city              VARCHAR(100) NOT NULL,
    state             VARCHAR(100) NOT NULL,
    zip_code          VARCHAR(20)  NOT NULL,
    country_code      CHAR(2)      NOT NULL DEFAULT 'MX',
    latitude          DECIMAL(9,6) NULL,
    longitude         DECIMAL(9,6) NULL,
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at        TIMESTAMP    NULL DEFAULT NULL,

    -- Columnas virtuales para unicidad condicional en MySQL (sin depender de FK)
    is_active_row     TINYINT(1)   GENERATED ALWAYS AS (IF(deleted_at IS NULL, 1, NULL)) VIRTUAL,
    active_main_flag  TINYINT(1)   GENERATED ALWAYS AS (IF(is_main = 1 AND deleted_at IS NULL, 1, NULL)) VIRTUAL,

    PRIMARY KEY (id),
    UNIQUE KEY uq_headquarters_org_id (organization_id, id),
    UNIQUE KEY uq_headquarters_org_slug (organization_id, slug, is_active_row),
    UNIQUE KEY uq_headquarters_one_main (organization_id, active_main_flag),
    KEY idx_headquarters_org_status (organization_id, status),

    CONSTRAINT fk_headquarters_organization
        FOREIGN KEY (organization_id) REFERENCES organizations (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Sedes o sucursales físicas pertenecientes a una organización.';

CREATE TABLE IF NOT EXISTS headquarter_business_hours (
    id               CHAR(36)         NOT NULL DEFAULT (UUID()),
    organization_id  CHAR(36)         NOT NULL,
    headquarter_id   CHAR(36)         NOT NULL,
    day_of_week      TINYINT UNSIGNED NOT NULL COMMENT 'ISO-8601: 1=Lunes ... 7=Domingo',
    start_time       TIME             NOT NULL,
    end_time         TIME             NOT NULL,

    PRIMARY KEY (id),
    KEY idx_hq_hours_hq_day (headquarter_id, day_of_week, start_time),
    KEY idx_hq_hours_org_hq (organization_id, headquarter_id),

    CONSTRAINT chk_hq_hours_day CHECK (day_of_week BETWEEN 1 AND 7),
    CONSTRAINT chk_hq_hours_range CHECK (end_time > start_time),
    CONSTRAINT fk_hq_hours_headquarter
        FOREIGN KEY (organization_id, headquarter_id)
        REFERENCES headquarters (organization_id, id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='1FN: Bloques horarios de atención por sede. Receso a mediodía = 2 filas el mismo día.';

CREATE TABLE IF NOT EXISTS headquarter_closures (
    id               CHAR(36)     NOT NULL DEFAULT (UUID()),
    organization_id  CHAR(36)     NOT NULL,
    headquarter_id   CHAR(36)     NOT NULL,
    starts_at        DATETIME     NOT NULL COMMENT 'UTC',
    ends_at          DATETIME     NOT NULL COMMENT 'UTC',
    reason           VARCHAR(255) NULL,
    created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_hq_closures_hq_starts (headquarter_id, starts_at),
    KEY idx_hq_closures_org_hq (organization_id, headquarter_id),

    CONSTRAINT chk_hq_closures_range CHECK (ends_at > starts_at),
    CONSTRAINT fk_hq_closures_headquarter
        FOREIGN KEY (organization_id, headquarter_id)
        REFERENCES headquarters (organization_id, id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Cierres excepcionales de sede (días festivos, mantenimiento, inventario).';

-- ============================================================================
-- 4. PERSONAL (staff), SEDES ASIGNADAS, HORARIOS, AUSENCIAS Y PERMISOS
-- ============================================================================

CREATE TABLE IF NOT EXISTS staff (
    id                       CHAR(36)     NOT NULL DEFAULT (UUID()),
    organization_id          CHAR(36)     NOT NULL,
    user_id                  CHAR(36)     NULL COMMENT 'NULL = colaborador sin acceso al panel',
    role_id                  CHAR(36)     NOT NULL,
    first_name               VARCHAR(100) NOT NULL,
    last_name                VARCHAR(100) NOT NULL,
    email                    VARCHAR(255) NOT NULL,
    phone                    VARCHAR(30)  NULL,
    job_position             VARCHAR(120) NULL,
    image_url                VARCHAR(500) NULL,
    status                   ENUM('pending', 'active', 'inactive', 'suspended', 'terminated')
                             NOT NULL DEFAULT 'pending' COMMENT 'Estado contractual/laboral (ausencias van en staff_time_off)',
    emergency_contact_name   VARCHAR(120) NULL,
    emergency_contact_phone  VARCHAR(30)  NULL,
    street                   VARCHAR(150) NULL,
    city                     VARCHAR(100) NULL,
    state                    VARCHAR(100) NULL,
    zip_code                 VARCHAR(20)  NULL,
    country_code             CHAR(2)      NULL,
    hired_at                 DATE         NULL,
    terminated_at            DATE         NULL,
    created_at               TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at               TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at               TIMESTAMP    NULL DEFAULT NULL,

    is_active_row            TINYINT(1)   GENERATED ALWAYS AS (IF(deleted_at IS NULL, 1, NULL)) VIRTUAL,

    PRIMARY KEY (id),
    UNIQUE KEY uq_staff_org_id (organization_id, id),
    UNIQUE KEY uq_staff_org_user (organization_id, user_id, is_active_row),
    UNIQUE KEY uq_staff_org_email (organization_id, email, is_active_row),
    KEY idx_staff_user (user_id),
    KEY idx_staff_role (role_id),
    KEY idx_staff_org_status (organization_id, status),

    CONSTRAINT chk_staff_dates CHECK (
        terminated_at IS NULL OR hired_at IS NULL OR terminated_at >= hired_at
    ),
    CONSTRAINT fk_staff_organization
        FOREIGN KEY (organization_id) REFERENCES organizations (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_staff_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE SET NULL,
    CONSTRAINT fk_staff_role
        FOREIGN KEY (role_id) REFERENCES roles (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Colaboradores / especialistas por organización.';

CREATE TABLE IF NOT EXISTS staff_headquarters (
    organization_id  CHAR(36)  NOT NULL,
    staff_id         CHAR(36)  NOT NULL,
    headquarter_id   CHAR(36)  NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (staff_id, headquarter_id),
    UNIQUE KEY uq_staff_hq_org (organization_id, staff_id, headquarter_id),
    KEY idx_staff_hq_headquarter (headquarter_id),

    CONSTRAINT fk_staff_hq_staff
        FOREIGN KEY (organization_id, staff_id)
        REFERENCES staff (organization_id, id)
        ON DELETE CASCADE,
    CONSTRAINT fk_staff_hq_headquarter
        FOREIGN KEY (organization_id, headquarter_id)
        REFERENCES headquarters (organization_id, id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='1FN / 4FN: Asignación N:M de colaboradores a sedes (reemplaza Staff.idHeadquarters[]).';

CREATE TABLE IF NOT EXISTS staff_working_hours (
    id               CHAR(36)         NOT NULL DEFAULT (UUID()),
    organization_id  CHAR(36)         NOT NULL,
    staff_id         CHAR(36)         NOT NULL,
    headquarter_id   CHAR(36)         NOT NULL,
    day_of_week      TINYINT UNSIGNED NOT NULL COMMENT 'ISO-8601: 1=Lunes ... 7=Domingo',
    start_time       TIME             NOT NULL,
    end_time         TIME             NOT NULL,

    PRIMARY KEY (id),
    KEY idx_staff_hours_staff_day (staff_id, day_of_week, start_time),
    KEY idx_staff_hours_hq_day (headquarter_id, day_of_week),
    KEY idx_staff_hours_assignment (organization_id, staff_id, headquarter_id),

    CONSTRAINT chk_staff_hours_day CHECK (day_of_week BETWEEN 1 AND 7),
    CONSTRAINT chk_staff_hours_range CHECK (end_time > start_time),
    CONSTRAINT fk_staff_hours_assignment
        FOREIGN KEY (organization_id, staff_id, headquarter_id)
        REFERENCES staff_headquarters (organization_id, staff_id, headquarter_id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='1FN / 2FN: Horario laboral por colaborador y sede (FK a staff_headquarters garantiza asignación previa).';

CREATE TABLE IF NOT EXISTS staff_time_off (
    id                    CHAR(36)     NOT NULL DEFAULT (UUID()),
    organization_id       CHAR(36)     NOT NULL,
    staff_id              CHAR(36)     NOT NULL,
    type                  ENUM('vacation', 'sick', 'leave', 'day_off', 'training', 'other') NOT NULL,
    starts_at             DATETIME     NOT NULL COMMENT 'UTC',
    ends_at               DATETIME     NOT NULL COMMENT 'UTC',
    reason                VARCHAR(255) NULL,
    approved_by_staff_id  CHAR(36)     NULL,
    created_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_staff_time_off_staff_dates (staff_id, starts_at, ends_at),
    KEY idx_staff_time_off_org_staff (organization_id, staff_id),
    KEY idx_staff_time_off_approver (approved_by_staff_id),

    CONSTRAINT chk_staff_time_off_range CHECK (ends_at > starts_at),
    CONSTRAINT fk_staff_time_off_staff
        FOREIGN KEY (organization_id, staff_id)
        REFERENCES staff (organization_id, id)
        ON DELETE CASCADE,
    CONSTRAINT fk_staff_time_off_approver
        FOREIGN KEY (approved_by_staff_id)
        REFERENCES staff (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='3FN: Ausencias temporales con vigencia (vacaciones, incapacidad, permiso, descanso, capacitación).';

CREATE TABLE IF NOT EXISTS staff_permissions (
    organization_id  CHAR(36)          NOT NULL,
    staff_id         CHAR(36)          NOT NULL,
    permission_id    SMALLINT UNSIGNED NOT NULL,
    is_granted       TINYINT(1)        NOT NULL COMMENT '1=concede permiso extra; 0=revoca permiso heredado del rol',

    PRIMARY KEY (staff_id, permission_id),
    KEY idx_staff_permissions_permission (permission_id),
    KEY idx_staff_permissions_org_staff (organization_id, staff_id),

    CONSTRAINT fk_staff_permissions_staff
        FOREIGN KEY (organization_id, staff_id)
        REFERENCES staff (organization_id, id)
        ON DELETE CASCADE,
    CONSTRAINT fk_staff_permissions_permission
        FOREIGN KEY (permission_id)
        REFERENCES permissions (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='3FN / 4FN: Excepciones granulares de permisos por colaborador sobre su rol base.';

-- ============================================================================
-- 5. SERVICIOS, CATEGORÍAS Y DISPONIBILIDAD POR SEDE / ESPECIALISTA
-- ============================================================================

CREATE TABLE IF NOT EXISTS service_categories (
    id               CHAR(36)     NOT NULL DEFAULT (UUID()),
    organization_id  CHAR(36)     NOT NULL,
    name             VARCHAR(100) NOT NULL,
    sort_order       INT          NOT NULL DEFAULT 0,
    created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_service_categories_org_id (organization_id, id),
    UNIQUE KEY uq_service_categories_org_name (organization_id, name),

    CONSTRAINT fk_service_categories_organization
        FOREIGN KEY (organization_id) REFERENCES organizations (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='3FN: Catálogo normalizado de categorías de servicios por organización.';

CREATE TABLE IF NOT EXISTS services (
    id                CHAR(36)          NOT NULL DEFAULT (UUID()),
    organization_id   CHAR(36)          NOT NULL,
    category_id       CHAR(36)          NULL,
    name              VARCHAR(150)      NOT NULL,
    description       TEXT              NULL,
    price             DECIMAL(12,2)     NOT NULL,
    discount_percent  DECIMAL(5,2)      NOT NULL DEFAULT 0.00 COMMENT '0 a 100 (0 = sin descuento)',
    duration_minutes  SMALLINT UNSIGNED NOT NULL,
    image_url         VARCHAR(500)      NULL,
    is_available      TINYINT(1)        NOT NULL DEFAULT 1,
    created_at        TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at        TIMESTAMP         NULL DEFAULT NULL,

    is_active_row     TINYINT(1)        GENERATED ALWAYS AS (IF(deleted_at IS NULL, 1, NULL)) VIRTUAL,

    PRIMARY KEY (id),
    UNIQUE KEY uq_services_org_id (organization_id, id),
    UNIQUE KEY uq_services_org_name (organization_id, name, is_active_row),
    KEY idx_services_category (category_id),
    KEY idx_services_org_available (organization_id, is_available),

    CONSTRAINT chk_services_price CHECK (price >= 0),
    CONSTRAINT chk_services_discount CHECK (discount_percent BETWEEN 0 AND 100),
    CONSTRAINT chk_services_duration CHECK (duration_minutes BETWEEN 1 AND 1440),
    CONSTRAINT fk_services_organization
        FOREIGN KEY (organization_id) REFERENCES organizations (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_services_category
        FOREIGN KEY (category_id) REFERENCES service_categories (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Catálogo maestro de servicios por tenant (la moneda base vive en organizations.default_currency).';

CREATE TABLE IF NOT EXISTS service_headquarters (
    organization_id  CHAR(36)      NOT NULL,
    service_id       CHAR(36)      NOT NULL,
    headquarter_id   CHAR(36)      NOT NULL,
    price_override   DECIMAL(12,2) NULL COMMENT 'NULL = hereda services.price',
    is_available     TINYINT(1)    NOT NULL DEFAULT 1,

    PRIMARY KEY (service_id, headquarter_id),
    KEY idx_service_hq_headquarter (headquarter_id),
    KEY idx_service_hq_org_service (organization_id, service_id),

    CONSTRAINT chk_service_hq_price_override CHECK (price_override IS NULL OR price_override >= 0),
    CONSTRAINT fk_service_hq_service
        FOREIGN KEY (organization_id, service_id)
        REFERENCES services (organization_id, id)
        ON DELETE CASCADE,
    CONSTRAINT fk_service_hq_headquarter
        FOREIGN KEY (organization_id, headquarter_id)
        REFERENCES headquarters (organization_id, id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='1FN / 2FN / 4FN: Disponibilidad y precio opcional por sede (reemplaza Service.idHeadquarters[]).';

CREATE TABLE IF NOT EXISTS service_staff (
    organization_id  CHAR(36) NOT NULL,
    service_id       CHAR(36) NOT NULL,
    staff_id         CHAR(36) NOT NULL,

    PRIMARY KEY (service_id, staff_id),
    KEY idx_service_staff_staff (staff_id),
    KEY idx_service_staff_org_service (organization_id, service_id),

    CONSTRAINT fk_service_staff_service
        FOREIGN KEY (organization_id, service_id)
        REFERENCES services (organization_id, id)
        ON DELETE CASCADE,
    CONSTRAINT fk_service_staff_staff
        FOREIGN KEY (organization_id, staff_id)
        REFERENCES staff (organization_id, id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='4FN: Colaboradores habilitados para prestar un servicio (independiente de service_headquarters).';

-- ============================================================================
-- 6. CLIENTES / PACIENTES Y ETIQUETAS (CRM)
-- ============================================================================

CREATE TABLE IF NOT EXISTS clients (
    id                        CHAR(36)     NOT NULL DEFAULT (UUID()),
    organization_id           CHAR(36)     NOT NULL,
    preferred_headquarter_id  CHAR(36)     NULL COMMENT 'Sede de registro o sucursal preferida',
    user_id                   CHAR(36)     NULL COMMENT 'Opcional: cuenta en portal de clientes',
    first_name                VARCHAR(100) NOT NULL,
    last_name                 VARCHAR(100) NOT NULL,
    email                     VARCHAR(255) NULL,
    phone                     VARCHAR(30)  NOT NULL,
    whatsapp                  VARCHAR(30)  NULL,
    birth_date                DATE         NULL,
    notes                     TEXT         NULL,
    status                    ENUM('active', 'inactive', 'blocked') NOT NULL DEFAULT 'active',
    created_at                TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at                TIMESTAMP    NULL DEFAULT NULL,

    is_active_row             TINYINT(1)   GENERATED ALWAYS AS (IF(deleted_at IS NULL, 1, NULL)) VIRTUAL,

    PRIMARY KEY (id),
    UNIQUE KEY uq_clients_org_id (organization_id, id),
    UNIQUE KEY uq_clients_org_email (organization_id, email, is_active_row),
    KEY idx_clients_org_phone (organization_id, phone),
    KEY idx_clients_org_name (organization_id, first_name, last_name),
    KEY idx_clients_org_status (organization_id, status),
    KEY idx_clients_preferred_hq (preferred_headquarter_id),
    KEY idx_clients_user (user_id),

    CONSTRAINT chk_clients_birth_date CHECK (birth_date IS NULL OR birth_date > '1900-01-01'),
    CONSTRAINT fk_clients_organization
        FOREIGN KEY (organization_id) REFERENCES organizations (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_clients_preferred_hq
        FOREIGN KEY (preferred_headquarter_id) REFERENCES headquarters (id)
        ON DELETE SET NULL,
    CONSTRAINT fk_clients_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Cartera de clientes compartida entre sedes de la organización. noShowCount y lastVisitAt se derivan en v_client_stats.';

CREATE TABLE IF NOT EXISTS tags (
    id               CHAR(36)    NOT NULL DEFAULT (UUID()),
    organization_id  CHAR(36)    NOT NULL,
    name             VARCHAR(60) NOT NULL,
    color            CHAR(7)     NULL COMMENT 'Color HEX ej. #6366F1',
    created_at       TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_tags_org_id (organization_id, id),
    UNIQUE KEY uq_tags_org_name (organization_id, name),

    CONSTRAINT fk_tags_organization
        FOREIGN KEY (organization_id) REFERENCES organizations (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Catálogo de etiquetas CRM por organización.';

CREATE TABLE IF NOT EXISTS client_tags (
    organization_id  CHAR(36) NOT NULL,
    client_id        CHAR(36) NOT NULL,
    tag_id           CHAR(36) NOT NULL,

    PRIMARY KEY (client_id, tag_id),
    KEY idx_client_tags_tag (tag_id),
    KEY idx_client_tags_org_client (organization_id, client_id),

    CONSTRAINT fk_client_tags_client
        FOREIGN KEY (organization_id, client_id)
        REFERENCES clients (organization_id, id)
        ON DELETE CASCADE,
    CONSTRAINT fk_client_tags_tag
        FOREIGN KEY (organization_id, tag_id)
        REFERENCES tags (organization_id, id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='1FN / 4FN: Etiquetas asignadas a clientes (reemplaza Client.tags[]).';

-- ============================================================================
-- 7. CITAS (appointments) Y CARRITO DE SERVICIOS (appointment_services)
-- ============================================================================

CREATE TABLE IF NOT EXISTS appointments (
    id                   CHAR(36)     NOT NULL DEFAULT (UUID()),
    organization_id      CHAR(36)     NOT NULL,
    headquarter_id       CHAR(36)     NOT NULL,
    client_id            CHAR(36)     NOT NULL,
    staff_id             CHAR(36)     NOT NULL,
    status               ENUM('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show', 'rescheduled')
                         NOT NULL DEFAULT 'pending',
    source               ENUM('admin', 'web', 'whatsapp', 'phone', 'walk_in')
                         NOT NULL DEFAULT 'admin',
    start_at             DATETIME     NOT NULL COMMENT 'UTC',
    end_at               DATETIME     NULL COMMENT 'UTC. NULL = hora de término abierta / no especificada',
    currency             CHAR(3)      NOT NULL DEFAULT 'MXN' COMMENT 'Snapshot ISO-4217 al agendar',
    discount_percent     DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT 'Descuento global sobre la cita (0 a 100)',
    notes                TEXT         NULL,
    cancellation_reason  VARCHAR(500) NULL,
    cancelled_at         DATETIME     NULL,
    rescheduled_from_id  CHAR(36)     NULL COMMENT 'Cita original cuando esta es una reprogramación',
    reminder_sent_at     DATETIME     NULL COMMENT 'Fecha/hora de envío de recordatorio (reemplaza boolean)',
    created_by_staff_id  CHAR(36)     NULL,
    created_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_appointments_org_id (organization_id, id),
    KEY idx_appointments_org_start (organization_id, start_at),
    KEY idx_appointments_hq_start (headquarter_id, start_at),
    KEY idx_appointments_staff_start (staff_id, start_at, end_at),
    KEY idx_appointments_client_start (client_id, start_at),
    KEY idx_appointments_org_status (organization_id, status),
    KEY idx_appointments_rescheduled (rescheduled_from_id),
    KEY idx_appointments_created_by (created_by_staff_id),

    CONSTRAINT chk_appointments_range CHECK (end_at IS NULL OR end_at > start_at),
    CONSTRAINT chk_appointments_discount CHECK (discount_percent BETWEEN 0 AND 100),
    CONSTRAINT chk_appointments_cancel CHECK (cancellation_reason IS NULL OR status = 'cancelled'),

    CONSTRAINT fk_appointments_headquarter
        FOREIGN KEY (organization_id, headquarter_id)
        REFERENCES headquarters (organization_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_client
        FOREIGN KEY (organization_id, client_id)
        REFERENCES clients (organization_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_staff
        FOREIGN KEY (organization_id, staff_id)
        REFERENCES staff (organization_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_rescheduled_from
        FOREIGN KEY (rescheduled_from_id)
        REFERENCES appointments (id)
        ON DELETE SET NULL,
    CONSTRAINT fk_appointments_created_by
        FOREIGN KEY (created_by_staff_id)
        REFERENCES staff (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Citas agendadas. Totales y estado de pago se calculan en v_appointment_summaries (3FN).';

CREATE TABLE IF NOT EXISTS appointment_services (
    id                     CHAR(36)          NOT NULL DEFAULT (UUID()),
    organization_id        CHAR(36)          NOT NULL,
    appointment_id         CHAR(36)          NOT NULL,
    service_id             CHAR(36)          NOT NULL,
    service_name           VARCHAR(150)      NOT NULL COMMENT 'Snapshot histórico del nombre del servicio',
    quantity               SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    unit_price             DECIMAL(12,2)     NOT NULL COMMENT 'Snapshot histórico del precio unitario',
    unit_duration_minutes  SMALLINT UNSIGNED NOT NULL COMMENT 'Snapshot histórico de duración unitaria',
    discount_percent       DECIMAL(5,2)      NOT NULL DEFAULT 0.00 COMMENT 'Snapshot histórico del descuento (0-100)',
    line_duration_minutes  INT UNSIGNED      GENERATED ALWAYS AS (unit_duration_minutes * quantity) STORED,
    line_total             DECIMAL(12,2)     GENERATED ALWAYS AS (
                               ROUND(unit_price * quantity * (1 - discount_percent / 100), 2)
                           ) STORED,
    created_at             TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_appointment_services_apt_srv (appointment_id, service_id),
    KEY idx_appointment_services_service (service_id),
    KEY idx_appointment_services_org_apt (organization_id, appointment_id),

    CONSTRAINT chk_apt_services_qty CHECK (quantity BETWEEN 1 AND 100),
    CONSTRAINT chk_apt_services_price CHECK (unit_price >= 0),
    CONSTRAINT chk_apt_services_duration CHECK (unit_duration_minutes > 0),
    CONSTRAINT chk_apt_services_discount CHECK (discount_percent BETWEEN 0 AND 100),

    CONSTRAINT fk_apt_services_appointment
        FOREIGN KEY (organization_id, appointment_id)
        REFERENCES appointments (organization_id, id)
        ON DELETE CASCADE,
    CONSTRAINT fk_apt_services_service
        FOREIGN KEY (organization_id, service_id)
        REFERENCES services (organization_id, id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='1FN / 2FN: Carrito multi-servicio por cita con snapshots inmutables de precio/duración.';

-- ============================================================================
-- 8. EXPEDIENTE / HISTORIAL DEL CLIENTE Y ADJUNTOS
-- ============================================================================

CREATE TABLE IF NOT EXISTS client_history (
    id                         CHAR(36)     NOT NULL DEFAULT (UUID()),
    organization_id            CHAR(36)     NOT NULL,
    headquarter_id             CHAR(36)     NOT NULL,
    client_id                  CHAR(36)     NOT NULL,
    staff_id                   CHAR(36)     NOT NULL,
    appointment_id             CHAR(36)     NULL COMMENT 'Cita vinculada (NULL si es registro/nota manual)',
    service_id                 CHAR(36)     NULL COMMENT 'Servicio principal realizado (opcional)',
    title                      VARCHAR(180) NOT NULL,
    description                TEXT         NOT NULL,
    notes                      TEXT         NULL,
    next_visit_recommendation  DATE         NULL COMMENT 'Fecha recomendada para próximo seguimiento (YYYY-MM-DD)',
    performed_at               DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'UTC',
    created_at                 TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                 TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_client_history_org_id (organization_id, id),
    KEY idx_client_history_client_date (client_id, performed_at),
    KEY idx_client_history_org_hq_next (organization_id, headquarter_id, next_visit_recommendation),
    KEY idx_client_history_appointment (appointment_id),
    KEY idx_client_history_staff (staff_id),
    KEY idx_client_history_service (service_id),

    CONSTRAINT fk_client_history_headquarter
        FOREIGN KEY (organization_id, headquarter_id)
        REFERENCES headquarters (organization_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_client_history_client
        FOREIGN KEY (organization_id, client_id)
        REFERENCES clients (organization_id, id)
        ON DELETE CASCADE,
    CONSTRAINT fk_client_history_staff
        FOREIGN KEY (organization_id, staff_id)
        REFERENCES staff (organization_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_client_history_appointment
        FOREIGN KEY (appointment_id)
        REFERENCES appointments (id)
        ON DELETE SET NULL,
    CONSTRAINT fk_client_history_service
        FOREIGN KEY (service_id)
        REFERENCES services (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Línea de tiempo / expediente digital por cliente.';

CREATE TABLE IF NOT EXISTS client_history_attachments (
    id                 CHAR(36)          NOT NULL DEFAULT (UUID()),
    organization_id    CHAR(36)          NOT NULL,
    client_history_id  CHAR(36)          NOT NULL,
    file_url           VARCHAR(500)      NOT NULL COMMENT 'URL en S3 / R2 / Cloudinary',
    mime_type          VARCHAR(100)      NULL,
    caption            VARCHAR(255)      NULL,
    sort_order         SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    created_at         TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_history_attachments_history (client_history_id, sort_order),
    KEY idx_history_attachments_org (organization_id, client_history_id),

    CONSTRAINT fk_history_attachments_history
        FOREIGN KEY (organization_id, client_history_id)
        REFERENCES client_history (organization_id, id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='1FN / 4FN: Evidencias fotográficas o archivos adjuntos del expediente (reemplaza images[]).';

-- ============================================================================
-- 9. FINANZAS (PAGOS Y REEMBOLSOS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS payments (
    id                    CHAR(36)      NOT NULL DEFAULT (UUID()),
    organization_id       CHAR(36)      NOT NULL,
    appointment_id        CHAR(36)      NOT NULL,
    kind                  ENUM('payment', 'refund') NOT NULL DEFAULT 'payment',
    method                ENUM('cash', 'card', 'transfer', 'other') NOT NULL,
    amount                DECIMAL(12,2) NOT NULL COMMENT 'Siempre positivo; kind define el signo contable',
    currency              CHAR(3)       NOT NULL DEFAULT 'MXN',
    reference             VARCHAR(120)  NULL COMMENT 'Folio de terminal bancaria / transferencia',
    notes                 VARCHAR(500)  NULL,
    paid_at               DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'UTC',
    received_by_staff_id  CHAR(36)      NULL,
    created_at            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_payments_appointment (appointment_id),
    KEY idx_payments_org_paid_at (organization_id, paid_at),
    KEY idx_payments_received_by (received_by_staff_id),

    CONSTRAINT chk_payments_amount CHECK (amount > 0),
    CONSTRAINT fk_payments_appointment
        FOREIGN KEY (organization_id, appointment_id)
        REFERENCES appointments (organization_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_payments_received_by
        FOREIGN KEY (received_by_staff_id)
        REFERENCES staff (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='3FN: Movimientos reales de cobro y reembolso por cita (soporta anticipos y pagos parciales).';

-- ============================================================================
-- 10. TRIGGERS DE INTEGRIDAD MULTI-TENANT Y REGLAS DE NEGOCIO
-- ============================================================================

DELIMITER $$

-- 10.1 Validar que staff.role_id sea rol de sistema o de la misma organización
DROP TRIGGER IF EXISTS trg_staff_validate_role_bi$$
CREATE TRIGGER trg_staff_validate_role_bi
BEFORE INSERT ON staff
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM roles r
        WHERE r.id = NEW.role_id
          AND (r.organization_id IS NULL OR r.organization_id = NEW.organization_id)
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El rol asignado no pertenece al sistema ni a la organización del colaborador.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_staff_validate_role_bu$$
CREATE TRIGGER trg_staff_validate_role_bu
BEFORE UPDATE ON staff
FOR EACH ROW
BEGIN
    IF NEW.role_id <> OLD.role_id OR NEW.organization_id <> OLD.organization_id THEN
        IF NOT EXISTS (
            SELECT 1 FROM roles r
            WHERE r.id = NEW.role_id
              AND (r.organization_id IS NULL OR r.organization_id = NEW.organization_id)
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'El rol asignado no pertenece al sistema ni a la organización del colaborador.';
        END IF;
    END IF;
END$$

-- 10.2 Evitar traslapes de bloques horarios en la misma sede el mismo día
DROP TRIGGER IF EXISTS trg_hq_hours_no_overlap_bi$$
CREATE TRIGGER trg_hq_hours_no_overlap_bi
BEFORE INSERT ON headquarter_business_hours
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1 FROM headquarter_business_hours h
        WHERE h.headquarter_id = NEW.headquarter_id
          AND h.day_of_week = NEW.day_of_week
          AND NEW.start_time < h.end_time
          AND NEW.end_time > h.start_time
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El bloque horario se traslapa con otro horario existente en la sede.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_hq_hours_no_overlap_bu$$
CREATE TRIGGER trg_hq_hours_no_overlap_bu
BEFORE UPDATE ON headquarter_business_hours
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1 FROM headquarter_business_hours h
        WHERE h.headquarter_id = NEW.headquarter_id
          AND h.day_of_week = NEW.day_of_week
          AND h.id <> NEW.id
          AND NEW.start_time < h.end_time
          AND NEW.end_time > h.start_time
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El bloque horario se traslapa con otro horario existente en la sede.';
    END IF;
END$$

-- 10.3 Evitar traslapes de horario laboral del mismo colaborador (incluso entre distintas sedes)
DROP TRIGGER IF EXISTS trg_staff_hours_no_overlap_bi$$
CREATE TRIGGER trg_staff_hours_no_overlap_bi
BEFORE INSERT ON staff_working_hours
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1 FROM staff_working_hours sw
        WHERE sw.staff_id = NEW.staff_id
          AND sw.day_of_week = NEW.day_of_week
          AND NEW.start_time < sw.end_time
          AND NEW.end_time > sw.start_time
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El colaborador ya tiene un bloque laboral traslapado en ese día.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_staff_hours_no_overlap_bu$$
CREATE TRIGGER trg_staff_hours_no_overlap_bu
BEFORE UPDATE ON staff_working_hours
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1 FROM staff_working_hours sw
        WHERE sw.staff_id = NEW.staff_id
          AND sw.day_of_week = NEW.day_of_week
          AND sw.id <> NEW.id
          AND NEW.start_time < sw.end_time
          AND NEW.end_time > sw.start_time
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El colaborador ya tiene un bloque laboral traslapado en ese día.';
    END IF;
END$$

-- 10.4 Validar ausencias de personal (sin traslapes + aprobador del mismo tenant)
DROP TRIGGER IF EXISTS trg_staff_time_off_validate_bi$$
CREATE TRIGGER trg_staff_time_off_validate_bi
BEFORE INSERT ON staff_time_off
FOR EACH ROW
BEGIN
    IF NEW.approved_by_staff_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM staff s
        WHERE s.id = NEW.approved_by_staff_id AND s.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El aprobador no pertenece a la organización.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM staff_time_off o
        WHERE o.staff_id = NEW.staff_id
          AND NEW.starts_at < o.ends_at
          AND NEW.ends_at > o.starts_at
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Ya existe una ausencia registrada en ese rango de fechas.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_staff_time_off_validate_bu$$
CREATE TRIGGER trg_staff_time_off_validate_bu
BEFORE UPDATE ON staff_time_off
FOR EACH ROW
BEGIN
    IF NEW.approved_by_staff_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM staff s
        WHERE s.id = NEW.approved_by_staff_id AND s.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El aprobador no pertenece a la organización.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM staff_time_off o
        WHERE o.staff_id = NEW.staff_id
          AND o.id <> NEW.id
          AND NEW.starts_at < o.ends_at
          AND NEW.ends_at > o.starts_at
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Ya existe una ausencia registrada en ese rango de fechas.';
    END IF;
END$$

-- 10.5 Validar citas: asignación staff-sede, anti-empalme de citas activas, tenant de FKs opcionales y cancelled_at
DROP TRIGGER IF EXISTS trg_appointments_validate_bi$$
CREATE TRIGGER trg_appointments_validate_bi
BEFORE INSERT ON appointments
FOR EACH ROW
BEGIN
    DECLARE v_effective_end DATETIME;

    -- 1. Verificar que el colaborador esté asignado a la sede
    IF NOT EXISTS (
        SELECT 1 FROM staff_headquarters sh
        WHERE sh.organization_id = NEW.organization_id
          AND sh.staff_id = NEW.staff_id
          AND sh.headquarter_id = NEW.headquarter_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El colaborador seleccionado no está asignado a esta sede.';
    END IF;

    -- 2. Validar FKs opcionales contra el mismo tenant
    IF NEW.rescheduled_from_id IS NOT NULL THEN
        IF NEW.rescheduled_from_id = NEW.id OR NOT EXISTS (
            SELECT 1 FROM appointments a
            WHERE a.id = NEW.rescheduled_from_id AND a.organization_id = NEW.organization_id
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'La cita original de reprogramación no es válida para esta organización.';
        END IF;
    END IF;

    IF NEW.created_by_staff_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM staff s
        WHERE s.id = NEW.created_by_staff_id AND s.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El colaborador creador no pertenece a la organización.';
    END IF;

    -- 3. Prevenir empalmes de citas vigentes del mismo colaborador
    IF NEW.status IN ('pending', 'confirmed', 'in_progress', 'completed') THEN
        SET v_effective_end = COALESCE(NEW.end_at, DATE_ADD(NEW.start_at, INTERVAL 30 MINUTE));
        IF EXISTS (
            SELECT 1 FROM appointments a
            WHERE a.staff_id = NEW.staff_id
              AND a.status IN ('pending', 'confirmed', 'in_progress', 'completed')
              AND NEW.start_at < COALESCE(a.end_at, DATE_ADD(a.start_at, INTERVAL 30 MINUTE))
              AND v_effective_end > a.start_at
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'El colaborador ya tiene otra cita programada en ese horario.';
        END IF;
    END IF;

    -- 4. Gestionar timestamp de cancelación
    IF NEW.status = 'cancelled' AND NEW.cancelled_at IS NULL THEN
        SET NEW.cancelled_at = UTC_TIMESTAMP();
    ELSEIF NEW.status <> 'cancelled' THEN
        SET NEW.cancelled_at = NULL;
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_appointments_validate_bu$$
CREATE TRIGGER trg_appointments_validate_bu
BEFORE UPDATE ON appointments
FOR EACH ROW
BEGIN
    DECLARE v_effective_end DATETIME;

    IF NEW.staff_id <> OLD.staff_id OR NEW.headquarter_id <> OLD.headquarter_id THEN
        IF NOT EXISTS (
            SELECT 1 FROM staff_headquarters sh
            WHERE sh.organization_id = NEW.organization_id
              AND sh.staff_id = NEW.staff_id
              AND sh.headquarter_id = NEW.headquarter_id
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'El colaborador seleccionado no está asignado a esta sede.';
        END IF;
    END IF;

    IF NEW.rescheduled_from_id IS NOT NULL THEN
        IF NEW.rescheduled_from_id = NEW.id OR NOT EXISTS (
            SELECT 1 FROM appointments a
            WHERE a.id = NEW.rescheduled_from_id AND a.organization_id = NEW.organization_id
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'La cita original de reprogramación no es válida para esta organización.';
        END IF;
    END IF;

    IF NEW.status IN ('pending', 'confirmed', 'in_progress', 'completed') THEN
        SET v_effective_end = COALESCE(NEW.end_at, DATE_ADD(NEW.start_at, INTERVAL 30 MINUTE));
        IF EXISTS (
            SELECT 1 FROM appointments a
            WHERE a.staff_id = NEW.staff_id
              AND a.id <> NEW.id
              AND a.status IN ('pending', 'confirmed', 'in_progress', 'completed')
              AND NEW.start_at < COALESCE(a.end_at, DATE_ADD(a.start_at, INTERVAL 30 MINUTE))
              AND v_effective_end > a.start_at
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'El colaborador ya tiene otra cita programada en ese horario.';
        END IF;
    END IF;

    IF NEW.status = 'cancelled' AND NEW.cancelled_at IS NULL THEN
        SET NEW.cancelled_at = UTC_TIMESTAMP();
    ELSEIF NEW.status <> 'cancelled' THEN
        SET NEW.cancelled_at = NULL;
    END IF;
END$$

-- 10.6 Validar consistencia multi-tenant de FKs opcionales en services, clients, client_history y payments (INSERT y UPDATE)
DROP TRIGGER IF EXISTS trg_services_validate_org_bi$$
CREATE TRIGGER trg_services_validate_org_bi
BEFORE INSERT ON services
FOR EACH ROW
BEGIN
    IF NEW.category_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM service_categories sc
        WHERE sc.id = NEW.category_id AND sc.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La categoría no pertenece a la organización del servicio.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_services_validate_org_bu$$
CREATE TRIGGER trg_services_validate_org_bu
BEFORE UPDATE ON services
FOR EACH ROW
BEGIN
    IF NEW.category_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM service_categories sc
        WHERE sc.id = NEW.category_id AND sc.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La categoría no pertenece a la organización del servicio.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_clients_validate_org_bi$$
CREATE TRIGGER trg_clients_validate_org_bi
BEFORE INSERT ON clients
FOR EACH ROW
BEGIN
    IF NEW.preferred_headquarter_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM headquarters h
        WHERE h.id = NEW.preferred_headquarter_id AND h.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La sede preferida no pertenece a la organización del cliente.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_clients_validate_org_bu$$
CREATE TRIGGER trg_clients_validate_org_bu
BEFORE UPDATE ON clients
FOR EACH ROW
BEGIN
    IF NEW.preferred_headquarter_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM headquarters h
        WHERE h.id = NEW.preferred_headquarter_id AND h.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La sede preferida no pertenece a la organización del cliente.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_client_history_validate_org_bi$$
CREATE TRIGGER trg_client_history_validate_org_bi
BEFORE INSERT ON client_history
FOR EACH ROW
BEGIN
    IF NEW.appointment_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM appointments a
        WHERE a.id = NEW.appointment_id AND a.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La cita vinculada no pertenece a la organización.';
    END IF;

    IF NEW.service_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM services s
        WHERE s.id = NEW.service_id AND s.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El servicio vinculado no pertenece a la organización.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_client_history_validate_org_bu$$
CREATE TRIGGER trg_client_history_validate_org_bu
BEFORE UPDATE ON client_history
FOR EACH ROW
BEGIN
    IF NEW.appointment_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM appointments a
        WHERE a.id = NEW.appointment_id AND a.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La cita vinculada no pertenece a la organización.';
    END IF;

    IF NEW.service_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM services s
        WHERE s.id = NEW.service_id AND s.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El servicio vinculado no pertenece a la organización.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_payments_validate_org_bi$$
CREATE TRIGGER trg_payments_validate_org_bi
BEFORE INSERT ON payments
FOR EACH ROW
BEGIN
    IF NEW.received_by_staff_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM staff s
        WHERE s.id = NEW.received_by_staff_id AND s.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El colaborador que recibe el pago no pertenece a la organización.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_payments_validate_org_bu$$
CREATE TRIGGER trg_payments_validate_org_bu
BEFORE UPDATE ON payments
FOR EACH ROW
BEGIN
    IF NEW.received_by_staff_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM staff s
        WHERE s.id = NEW.received_by_staff_id AND s.organization_id = NEW.organization_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El colaborador que recibe el pago no pertenece a la organización.';
    END IF;
END$$

DELIMITER ;

-- ============================================================================
-- 11. VISTAS DERIVADAS (3FN — Evitan almacenar datos calculados redundantes)
-- ============================================================================

-- 11.1 Permisos efectivos por colaborador (rol base - revocados + concedidos)
CREATE OR REPLACE VIEW v_staff_effective_permissions AS
SELECT
    s.organization_id,
    s.id AS staff_id,
    p.code
FROM staff s
JOIN role_permissions rp ON rp.role_id = s.role_id
JOIN permissions p       ON p.id = rp.permission_id
WHERE s.deleted_at IS NULL
  AND NOT EXISTS (
      SELECT 1
      FROM staff_permissions sp
      WHERE sp.staff_id = s.id
        AND sp.permission_id = p.id
        AND sp.is_granted = 0
  )
UNION
SELECT
    sp.organization_id,
    sp.staff_id,
    p.code
FROM staff_permissions sp
JOIN staff s       ON s.id = sp.staff_id AND s.deleted_at IS NULL
JOIN permissions p ON p.id = sp.permission_id
WHERE sp.is_granted = 1;

-- 11.2 Estado efectivo del colaborador (cruza estado contractual con ausencia vigente)
CREATE OR REPLACE VIEW v_staff_current_status AS
SELECT
    s.organization_id,
    s.id AS staff_id,
    s.status AS employment_status,
    (
        SELECT o.type
        FROM staff_time_off o
        WHERE o.staff_id = s.id
          AND UTC_TIMESTAMP() >= o.starts_at
          AND UTC_TIMESTAMP() < o.ends_at
        ORDER BY o.starts_at DESC
        LIMIT 1
    ) AS current_time_off,
    CASE
        WHEN s.status = 'active' AND EXISTS (
            SELECT 1
            FROM staff_time_off o
            WHERE o.staff_id = s.id
              AND UTC_TIMESTAMP() >= o.starts_at
              AND UTC_TIMESTAMP() < o.ends_at
        ) THEN (
            SELECT o.type
            FROM staff_time_off o
            WHERE o.staff_id = s.id
              AND UTC_TIMESTAMP() >= o.starts_at
              AND UTC_TIMESTAMP() < o.ends_at
            ORDER BY o.starts_at DESC
            LIMIT 1
        )
        ELSE s.status
    END AS effective_status
FROM staff s
WHERE s.deleted_at IS NULL;

-- 11.3 Estadísticas derivadas por cliente (reemplaza noShowCount y lastVisitAt almacenados)
CREATE OR REPLACE VIEW v_client_stats AS
SELECT
    c.organization_id,
    c.id AS client_id,
    COUNT(CASE WHEN a.status = 'completed' THEN 1 END) AS completed_count,
    COUNT(CASE WHEN a.status = 'no_show'   THEN 1 END) AS no_show_count,
    MAX(CASE WHEN a.status = 'completed' THEN a.start_at END) AS last_visit_at,
    MIN(CASE
        WHEN a.status IN ('pending', 'confirmed') AND a.start_at > UTC_TIMESTAMP()
        THEN a.start_at
    END) AS next_appointment_at
FROM clients c
LEFT JOIN appointments a ON a.client_id = c.id
WHERE c.deleted_at IS NULL
GROUP BY c.organization_id, c.id;

-- 11.4 Resumen financiero y operativo por cita (duración, subtotal, total final y estatus de pago)
CREATE OR REPLACE VIEW v_appointment_summaries AS
SELECT
    a.id AS appointment_id,
    a.organization_id,
    a.headquarter_id,
    a.client_id,
    a.staff_id,
    a.status,
    a.source,
    a.start_at,
    a.end_at,
    a.currency,
    COALESCE(i.duration_minutes, 0) AS duration_minutes,
    COALESCE(i.subtotal, 0.00) AS subtotal,
    a.discount_percent,
    ROUND(COALESCE(i.items_total, 0.00) * (1 - a.discount_percent / 100), 2) AS final_price,
    COALESCE(p.paid, 0.00) - COALESCE(p.refunded, 0.00) AS amount_paid,
    CASE
        WHEN COALESCE(p.refunded, 0.00) > 0
             AND (COALESCE(p.paid, 0.00) - COALESCE(p.refunded, 0.00)) <= 0 THEN 'refunded'
        WHEN (COALESCE(p.paid, 0.00) - COALESCE(p.refunded, 0.00)) >=
             ROUND(COALESCE(i.items_total, 0.00) * (1 - a.discount_percent / 100), 2)
             AND COALESCE(p.paid, 0.00) > 0 THEN 'paid'
        WHEN (COALESCE(p.paid, 0.00) - COALESCE(p.refunded, 0.00)) > 0 THEN 'partial'
        ELSE 'pending'
    END AS payment_status
FROM appointments a
LEFT JOIN (
    SELECT
        appointment_id,
        SUM(line_duration_minutes) AS duration_minutes,
        SUM(unit_price * quantity) AS subtotal,
        SUM(line_total) AS items_total
    FROM appointment_services
    GROUP BY appointment_id
) i ON i.appointment_id = a.id
LEFT JOIN (
    SELECT
        appointment_id,
        SUM(CASE WHEN kind = 'payment' THEN amount ELSE 0.00 END) AS paid,
        SUM(CASE WHEN kind = 'refund'  THEN amount ELSE 0.00 END) AS refunded
    FROM payments
    GROUP BY appointment_id
) p ON p.appointment_id = a.id;

-- 11.5 Ingresos netos diarios por sede y moneda (para Dashboard / IncomeSummaryTable)
CREATE OR REPLACE VIEW v_revenue_by_day AS
SELECT
    pm.organization_id,
    a.headquarter_id,
    DATE(COALESCE(CONVERT_TZ(pm.paid_at, '+00:00', h.timezone), pm.paid_at)) AS revenue_day,
    pm.currency,
    SUM(CASE WHEN pm.kind = 'payment' THEN pm.amount ELSE -pm.amount END) AS net_amount,
    COUNT(CASE WHEN pm.kind = 'payment' THEN 1 END) AS payments_count,
    COUNT(CASE WHEN pm.kind = 'refund'  THEN 1 END) AS refunds_count
FROM payments pm
JOIN appointments a ON a.id = pm.appointment_id
JOIN headquarters h ON h.id = a.headquarter_id
GROUP BY
    pm.organization_id,
    a.headquarter_id,
    DATE(COALESCE(CONVERT_TZ(pm.paid_at, '+00:00', h.timezone), pm.paid_at)),
    pm.currency;

-- ============================================================================
-- 12. SEED INICIAL (Catálogo de Permisos y Roles de Sistema — Idempotente)
-- Espejo exacto de SYSTEM_PERMISSIONS y ROLE_SYSTEM en src/utils/constants.ts
-- ============================================================================

INSERT IGNORE INTO permissions (module, action, description) VALUES
    ('dashboard',    'read',   'Ver dashboard y métricas generales'),
    ('clients',      'read',   'Ver clientes y expedientes'),
    ('clients',      'create', 'Registrar nuevos clientes'),
    ('clients',      'update', 'Editar clientes y agregar registros al expediente'),
    ('clients',      'delete', 'Eliminar clientes'),
    ('appointments', 'read',   'Ver agenda y citas'),
    ('appointments', 'create', 'Agendar nuevas citas'),
    ('appointments', 'update', 'Editar, reagendar o cambiar estatus de citas'),
    ('appointments', 'delete', 'Eliminar citas'),
    ('staff',        'read',   'Ver personal / colaboradores'),
    ('staff',        'create', 'Registrar nuevos colaboradores'),
    ('staff',        'update', 'Editar colaboradores, horarios y permisos'),
    ('staff',        'delete', 'Eliminar colaboradores'),
    ('headquarters', 'read',   'Ver sedes'),
    ('headquarters', 'create', 'Crear nuevas sedes'),
    ('headquarters', 'update', 'Editar sedes y horarios de atención'),
    ('headquarters', 'delete', 'Eliminar sedes'),
    ('services',     'read',   'Ver catálogo de servicios'),
    ('services',     'create', 'Crear nuevos servicios'),
    ('services',     'update', 'Editar servicios, precios y disponibilidad'),
    ('services',     'delete', 'Eliminar servicios');

INSERT IGNORE INTO roles (id, organization_id, is_system, code, name, description) VALUES
    ('00000000-0000-4000-8000-000000000001', NULL, 1, 'administrator', 'Administrador', 'Acceso total a la organización y todas sus sedes'),
    ('00000000-0000-4000-8000-000000000002', NULL, 1, 'employee',      'Colaborador',   'Gestión operativa de citas, clientes y consulta de sedes'),
    ('00000000-0000-4000-8000-000000000003', NULL, 1, 'receptionist',  'Recepcionista', 'Gestión ágil de agenda, recepción de clientes y consulta de sedes');

-- Permisos de administrator: todos los permisos del catálogo
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.is_system = 1 AND r.code = 'administrator';

-- Permisos de employee y receptionist (espejo de PERMISSIONS_EMPLOYEE / PERMISSIONS_RECEPTIONIST)
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN (
    'clients:read', 'clients:create', 'clients:update', 'clients:delete',
    'appointments:read', 'appointments:create', 'appointments:update', 'appointments:delete',
    'headquarters:read'
)
WHERE r.is_system = 1 AND r.code IN ('employee', 'receptionist');
