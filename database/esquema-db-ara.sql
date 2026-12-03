--
-- PostgreSQL database dump
--

\restrict qgxiNNpqoRKmygXspa6b9hhapZwBerfyahCd5EzgHbkhxBJZWRP78oNkdzRefve

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: siarc; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA siarc;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: anio_protocolo; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.anio_protocolo (
    id integer NOT NULL,
    id_protocolo integer NOT NULL,
    anio smallint NOT NULL,
    CONSTRAINT anio_protocolo_anio_check CHECK (((anio >= 1500) AND (anio <= 2100)))
);


--
-- Name: anio_protocolo_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.anio_protocolo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: anio_protocolo_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.anio_protocolo_id_seq OWNED BY siarc.anio_protocolo.id;


--
-- Name: archivo; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.archivo (
    id integer NOT NULL,
    id_titulo_escritura integer NOT NULL,
    id_responsable_descripcion integer,
    id_usuario_carga integer,
    tipologia_documental character varying(100) NOT NULL,
    serie character varying(150),
    subserie character varying(150),
    folios smallint,
    formato character varying(10),
    estado_conservacion character varying(20) DEFAULT 'Bueno'::character varying NOT NULL,
    alcance_contenido text,
    descriptores text,
    fecha_produccion date,
    fecha_carga timestamp without time zone DEFAULT now() NOT NULL,
    ruta_archivo character varying(500),
    ruta_miniatura character varying(500),
    observaciones text,
    ubicacion_fisica character varying(150),
    id_usuario_actualizacion integer,
    fecha_actualizacion timestamp without time zone,
    nombre_original character varying(255),
    tamano_bytes bigint,
    anulado boolean DEFAULT false NOT NULL,
    fecha_anulacion timestamp without time zone,
    id_usuario_anulacion integer,
    motivo_anulacion character varying(500),
    CONSTRAINT archivo_estado_conservacion_check CHECK (((estado_conservacion)::text = ANY ((ARRAY['Bueno'::character varying, 'Regular'::character varying, 'Malo'::character varying])::text[]))),
    CONSTRAINT archivo_folios_check CHECK ((folios > 0)),
    CONSTRAINT archivo_formato_check CHECK (((formato)::text = ANY ((ARRAY['TIFF'::character varying, 'PDF/A'::character varying])::text[])))
);


--
-- Name: TABLE archivo; Type: COMMENT; Schema: siarc; Owner: -
--

COMMENT ON TABLE siarc.archivo IS 'Clase Archivo: documentos digitales (TIFF/PDF-A) del repositorio, referenciados por ruta_archivo.';


--
-- Name: COLUMN archivo.ruta_archivo; Type: COMMENT; Schema: siarc; Owner: -
--

COMMENT ON COLUMN siarc.archivo.ruta_archivo IS 'Ruta relativa dentro del repositorio digital; nunca se expone por URL pública.';


--
-- Name: archivo_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.archivo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: archivo_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.archivo_id_seq OWNED BY siarc.archivo.id;


--
-- Name: entidad_escribano; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.entidad_escribano (
    id integer NOT NULL,
    id_fondo integer NOT NULL,
    nombre_completo character varying(200) NOT NULL,
    periodo_ejercicio character varying(100),
    seccion character varying(100),
    cantidad_protocolos integer DEFAULT 0 NOT NULL
);


--
-- Name: entidad_escribano_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.entidad_escribano_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: entidad_escribano_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.entidad_escribano_id_seq OWNED BY siarc.entidad_escribano.id;


--
-- Name: fondo; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.fondo (
    id integer NOT NULL,
    id_repositorio integer NOT NULL,
    denominacion character varying(200) NOT NULL,
    descripcion text
);


--
-- Name: fondo_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.fondo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: fondo_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.fondo_id_seq OWNED BY siarc.fondo.id;


--
-- Name: historial_cambio; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.historial_cambio (
    id integer NOT NULL,
    id_operacion uuid DEFAULT gen_random_uuid() NOT NULL,
    id_usuario integer,
    id_archivo integer,
    entidad character varying(30) NOT NULL,
    id_entidad integer,
    tipo_operacion character varying(30) NOT NULL,
    id_cambio_origen integer,
    antes jsonb,
    despues jsonb,
    fecha_hora timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: historial_cambio_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.historial_cambio_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: historial_cambio_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.historial_cambio_id_seq OWNED BY siarc.historial_cambio.id;


--
-- Name: interesado; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.interesado (
    id integer NOT NULL,
    nombre character varying(200) NOT NULL,
    documento character varying(20)
);


--
-- Name: interesado_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.interesado_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: interesado_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.interesado_id_seq OWNED BY siarc.interesado.id;


--
-- Name: migracion; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.migracion (
    nombre character varying(200) NOT NULL,
    aplicada_en timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: protocolo; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.protocolo (
    id integer NOT NULL,
    id_fondo integer NOT NULL,
    id_escribano integer,
    numero character varying(50) NOT NULL,
    cantidad_registros integer DEFAULT 0 NOT NULL
);


--
-- Name: protocolo_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.protocolo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: protocolo_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.protocolo_id_seq OWNED BY siarc.protocolo.id;


--
-- Name: registro; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.registro (
    id integer NOT NULL,
    id_anio_protocolo integer NOT NULL,
    numero character varying(50) NOT NULL,
    cantidad_documentos integer DEFAULT 0 NOT NULL
);


--
-- Name: registro_auditoria; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.registro_auditoria (
    id integer NOT NULL,
    id_usuario integer,
    tipo_accion character varying(40) NOT NULL,
    fecha_hora timestamp without time zone DEFAULT now() NOT NULL,
    descripcion text NOT NULL
);


--
-- Name: TABLE registro_auditoria; Type: COMMENT; Schema: siarc; Owner: -
--

COMMENT ON TABLE siarc.registro_auditoria IS 'Clase RegistroAuditoria: trazabilidad de operaciones (CU-19).';


--
-- Name: registro_auditoria_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.registro_auditoria_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registro_auditoria_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.registro_auditoria_id_seq OWNED BY siarc.registro_auditoria.id;


--
-- Name: registro_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.registro_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registro_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.registro_id_seq OWNED BY siarc.registro.id;


--
-- Name: repositorio; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.repositorio (
    id integer NOT NULL,
    siglo smallint NOT NULL,
    numero character varying(20) NOT NULL,
    CONSTRAINT repositorio_siglo_check CHECK (((siglo >= 1500) AND (siglo <= 2100)))
);


--
-- Name: repositorio_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.repositorio_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: repositorio_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.repositorio_id_seq OWNED BY siarc.repositorio.id;


--
-- Name: responsable_descripcion; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.responsable_descripcion (
    id integer NOT NULL,
    nombre_completo character varying(200) NOT NULL,
    cantidad_archivos integer DEFAULT 0 NOT NULL
);


--
-- Name: responsable_descripcion_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.responsable_descripcion_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: responsable_descripcion_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.responsable_descripcion_id_seq OWNED BY siarc.responsable_descripcion.id;


--
-- Name: rol_interesado; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.rol_interesado (
    id_titulo_escritura integer NOT NULL,
    id_interesado integer NOT NULL,
    rol character varying(50) NOT NULL
);


--
-- Name: sesion; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.sesion (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    id_usuario integer NOT NULL,
    fecha_creacion timestamp with time zone DEFAULT now() NOT NULL,
    expira_en timestamp with time zone NOT NULL,
    revocada_en timestamp with time zone,
    ip character varying(45),
    user_agent character varying(255)
);


--
-- Name: titulo_escritura; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.titulo_escritura (
    id integer NOT NULL,
    id_registro integer NOT NULL,
    nombre character varying(300) NOT NULL,
    mes smallint,
    CONSTRAINT titulo_escritura_mes_check CHECK (((mes >= 1) AND (mes <= 12)))
);


--
-- Name: titulo_escritura_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.titulo_escritura_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: titulo_escritura_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.titulo_escritura_id_seq OWNED BY siarc.titulo_escritura.id;


--
-- Name: usuario; Type: TABLE; Schema: siarc; Owner: -
--

CREATE TABLE siarc.usuario (
    id integer NOT NULL,
    nombres character varying(100) NOT NULL,
    apellidos character varying(100) NOT NULL,
    correo character varying(150) NOT NULL,
    nombre_usuario character varying(50) NOT NULL,
    password_hash character varying(100) NOT NULL,
    perfil character varying(20) NOT NULL,
    estado character varying(15) DEFAULT 'ACTIVO'::character varying NOT NULL,
    intentos_fallidos smallint DEFAULT 0 NOT NULL,
    bloqueado_hasta timestamp without time zone,
    fecha_creacion timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT usuario_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[]))),
    CONSTRAINT usuario_perfil_check CHECK (((perfil)::text = ANY ((ARRAY['ADMINISTRADOR'::character varying, 'ARCHIVISTA'::character varying, 'USUARIO_EXTERNO'::character varying])::text[])))
);


--
-- Name: TABLE usuario; Type: COMMENT; Schema: siarc; Owner: -
--

COMMENT ON TABLE siarc.usuario IS 'Clase Usuario (HU-03, HU-17): perfiles Administrador, Archivista y Usuario Externo.';


--
-- Name: COLUMN usuario.intentos_fallidos; Type: COMMENT; Schema: siarc; Owner: -
--

COMMENT ON COLUMN siarc.usuario.intentos_fallidos IS 'Conteo de intentos fallidos; a 5 se bloquea temporalmente la cuenta.';


--
-- Name: COLUMN usuario.bloqueado_hasta; Type: COMMENT; Schema: siarc; Owner: -
--

COMMENT ON COLUMN siarc.usuario.bloqueado_hasta IS 'Fin del bloqueo temporal por intentos fallidos de autenticación.';


--
-- Name: usuario_id_seq; Type: SEQUENCE; Schema: siarc; Owner: -
--

CREATE SEQUENCE siarc.usuario_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: usuario_id_seq; Type: SEQUENCE OWNED BY; Schema: siarc; Owner: -
--

ALTER SEQUENCE siarc.usuario_id_seq OWNED BY siarc.usuario.id;


--
-- Name: anio_protocolo id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.anio_protocolo ALTER COLUMN id SET DEFAULT nextval('siarc.anio_protocolo_id_seq'::regclass);


--
-- Name: archivo id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.archivo ALTER COLUMN id SET DEFAULT nextval('siarc.archivo_id_seq'::regclass);


--
-- Name: entidad_escribano id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.entidad_escribano ALTER COLUMN id SET DEFAULT nextval('siarc.entidad_escribano_id_seq'::regclass);


--
-- Name: fondo id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.fondo ALTER COLUMN id SET DEFAULT nextval('siarc.fondo_id_seq'::regclass);


--
-- Name: historial_cambio id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.historial_cambio ALTER COLUMN id SET DEFAULT nextval('siarc.historial_cambio_id_seq'::regclass);


--
-- Name: interesado id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.interesado ALTER COLUMN id SET DEFAULT nextval('siarc.interesado_id_seq'::regclass);


--
-- Name: protocolo id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.protocolo ALTER COLUMN id SET DEFAULT nextval('siarc.protocolo_id_seq'::regclass);


--
-- Name: registro id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.registro ALTER COLUMN id SET DEFAULT nextval('siarc.registro_id_seq'::regclass);


--
-- Name: registro_auditoria id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.registro_auditoria ALTER COLUMN id SET DEFAULT nextval('siarc.registro_auditoria_id_seq'::regclass);


--
-- Name: repositorio id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.repositorio ALTER COLUMN id SET DEFAULT nextval('siarc.repositorio_id_seq'::regclass);


--
-- Name: responsable_descripcion id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.responsable_descripcion ALTER COLUMN id SET DEFAULT nextval('siarc.responsable_descripcion_id_seq'::regclass);


--
-- Name: titulo_escritura id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.titulo_escritura ALTER COLUMN id SET DEFAULT nextval('siarc.titulo_escritura_id_seq'::regclass);


--
-- Name: usuario id; Type: DEFAULT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.usuario ALTER COLUMN id SET DEFAULT nextval('siarc.usuario_id_seq'::regclass);


--
-- Name: anio_protocolo anio_protocolo_id_protocolo_anio_key; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.anio_protocolo
    ADD CONSTRAINT anio_protocolo_id_protocolo_anio_key UNIQUE (id_protocolo, anio);


--
-- Name: anio_protocolo anio_protocolo_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.anio_protocolo
    ADD CONSTRAINT anio_protocolo_pkey PRIMARY KEY (id);


--
-- Name: archivo archivo_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.archivo
    ADD CONSTRAINT archivo_pkey PRIMARY KEY (id);


--
-- Name: archivo archivo_ruta_archivo_key; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.archivo
    ADD CONSTRAINT archivo_ruta_archivo_key UNIQUE (ruta_archivo);


--
-- Name: entidad_escribano entidad_escribano_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.entidad_escribano
    ADD CONSTRAINT entidad_escribano_pkey PRIMARY KEY (id);


--
-- Name: fondo fondo_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.fondo
    ADD CONSTRAINT fondo_pkey PRIMARY KEY (id);


--
-- Name: historial_cambio historial_cambio_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.historial_cambio
    ADD CONSTRAINT historial_cambio_pkey PRIMARY KEY (id);


--
-- Name: interesado interesado_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.interesado
    ADD CONSTRAINT interesado_pkey PRIMARY KEY (id);


--
-- Name: migracion migracion_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.migracion
    ADD CONSTRAINT migracion_pkey PRIMARY KEY (nombre);


--
-- Name: protocolo protocolo_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.protocolo
    ADD CONSTRAINT protocolo_pkey PRIMARY KEY (id);


--
-- Name: registro_auditoria registro_auditoria_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.registro_auditoria
    ADD CONSTRAINT registro_auditoria_pkey PRIMARY KEY (id);


--
-- Name: registro registro_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.registro
    ADD CONSTRAINT registro_pkey PRIMARY KEY (id);


--
-- Name: repositorio repositorio_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.repositorio
    ADD CONSTRAINT repositorio_pkey PRIMARY KEY (id);


--
-- Name: repositorio repositorio_siglo_numero_key; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.repositorio
    ADD CONSTRAINT repositorio_siglo_numero_key UNIQUE (siglo, numero);


--
-- Name: responsable_descripcion responsable_descripcion_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.responsable_descripcion
    ADD CONSTRAINT responsable_descripcion_pkey PRIMARY KEY (id);


--
-- Name: rol_interesado rol_interesado_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.rol_interesado
    ADD CONSTRAINT rol_interesado_pkey PRIMARY KEY (id_titulo_escritura, id_interesado);


--
-- Name: sesion sesion_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.sesion
    ADD CONSTRAINT sesion_pkey PRIMARY KEY (id);


--
-- Name: titulo_escritura titulo_escritura_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.titulo_escritura
    ADD CONSTRAINT titulo_escritura_pkey PRIMARY KEY (id);


--
-- Name: usuario usuario_correo_key; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.usuario
    ADD CONSTRAINT usuario_correo_key UNIQUE (correo);


--
-- Name: usuario usuario_nombre_usuario_key; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.usuario
    ADD CONSTRAINT usuario_nombre_usuario_key UNIQUE (nombre_usuario);


--
-- Name: usuario usuario_pkey; Type: CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.usuario
    ADD CONSTRAINT usuario_pkey PRIMARY KEY (id);


--
-- Name: idx_anio_protocolo; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_anio_protocolo ON siarc.anio_protocolo USING btree (id_protocolo);


--
-- Name: idx_archivo_anulado; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_anulado ON siarc.archivo USING btree (anulado) WHERE anulado;


--
-- Name: idx_archivo_busqueda_texto; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_busqueda_texto ON siarc.archivo USING gin (to_tsvector('spanish'::regconfig, public.f_unaccent(COALESCE(alcance_contenido, ''::text))));


--
-- Name: idx_archivo_descriptores_trgm; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_descriptores_trgm ON siarc.archivo USING gin (public.f_unaccent(COALESCE(descriptores, ''::text)) public.gin_trgm_ops);


--
-- Name: idx_archivo_fecha_carga; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_fecha_carga ON siarc.archivo USING btree (fecha_carga DESC);


--
-- Name: idx_archivo_fecha_prod; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_fecha_prod ON siarc.archivo USING btree (fecha_produccion);


--
-- Name: idx_archivo_folios_duplicado; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_folios_duplicado ON siarc.archivo USING btree (id_titulo_escritura, folios);


--
-- Name: idx_archivo_responsable; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_responsable ON siarc.archivo USING btree (id_responsable_descripcion);


--
-- Name: idx_archivo_serie; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_serie ON siarc.archivo USING btree (serie);


--
-- Name: idx_archivo_tipologia; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_tipologia ON siarc.archivo USING btree (tipologia_documental);


--
-- Name: idx_archivo_titulo; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_titulo ON siarc.archivo USING btree (id_titulo_escritura);


--
-- Name: idx_archivo_usuario_actualizacion; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_usuario_actualizacion ON siarc.archivo USING btree (id_usuario_actualizacion);


--
-- Name: idx_archivo_usuario_anulacion; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_usuario_anulacion ON siarc.archivo USING btree (id_usuario_anulacion);


--
-- Name: idx_archivo_usuario_carga; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_archivo_usuario_carga ON siarc.archivo USING btree (id_usuario_carga);


--
-- Name: idx_auditoria_fecha; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_auditoria_fecha ON siarc.registro_auditoria USING btree (fecha_hora DESC);


--
-- Name: idx_auditoria_usuario; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_auditoria_usuario ON siarc.registro_auditoria USING btree (id_usuario, fecha_hora DESC);


--
-- Name: idx_escribano_fondo; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_escribano_fondo ON siarc.entidad_escribano USING btree (id_fondo);


--
-- Name: idx_fondo_repositorio; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_fondo_repositorio ON siarc.fondo USING btree (id_repositorio);


--
-- Name: idx_historial_archivo; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_historial_archivo ON siarc.historial_cambio USING btree (id_archivo, fecha_hora DESC);


--
-- Name: idx_historial_entidad; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_historial_entidad ON siarc.historial_cambio USING btree (entidad, id_entidad, fecha_hora DESC);


--
-- Name: idx_historial_operacion; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_historial_operacion ON siarc.historial_cambio USING btree (id_operacion);


--
-- Name: idx_historial_origen; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_historial_origen ON siarc.historial_cambio USING btree (id_cambio_origen);


--
-- Name: idx_historial_usuario; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_historial_usuario ON siarc.historial_cambio USING btree (id_usuario);


--
-- Name: idx_protocolo_escribano; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_protocolo_escribano ON siarc.protocolo USING btree (id_escribano);


--
-- Name: idx_protocolo_fondo; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_protocolo_fondo ON siarc.protocolo USING btree (id_fondo);


--
-- Name: idx_registro_anio; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_registro_anio ON siarc.registro USING btree (id_anio_protocolo);


--
-- Name: idx_rol_interesado_interesado; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_rol_interesado_interesado ON siarc.rol_interesado USING btree (id_interesado);


--
-- Name: idx_sesion_expira; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_sesion_expira ON siarc.sesion USING btree (expira_en);


--
-- Name: idx_sesion_usuario; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_sesion_usuario ON siarc.sesion USING btree (id_usuario);


--
-- Name: idx_titulo_nombre_trgm; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_titulo_nombre_trgm ON siarc.titulo_escritura USING gin (public.f_unaccent((nombre)::text) public.gin_trgm_ops);


--
-- Name: idx_titulo_registro; Type: INDEX; Schema: siarc; Owner: -
--

CREATE INDEX idx_titulo_registro ON siarc.titulo_escritura USING btree (id_registro);


--
-- Name: anio_protocolo anio_protocolo_id_protocolo_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.anio_protocolo
    ADD CONSTRAINT anio_protocolo_id_protocolo_fkey FOREIGN KEY (id_protocolo) REFERENCES siarc.protocolo(id) ON DELETE CASCADE;


--
-- Name: archivo archivo_id_responsable_descripcion_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.archivo
    ADD CONSTRAINT archivo_id_responsable_descripcion_fkey FOREIGN KEY (id_responsable_descripcion) REFERENCES siarc.responsable_descripcion(id);


--
-- Name: archivo archivo_id_titulo_escritura_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.archivo
    ADD CONSTRAINT archivo_id_titulo_escritura_fkey FOREIGN KEY (id_titulo_escritura) REFERENCES siarc.titulo_escritura(id);


--
-- Name: archivo archivo_id_usuario_actualizacion_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.archivo
    ADD CONSTRAINT archivo_id_usuario_actualizacion_fkey FOREIGN KEY (id_usuario_actualizacion) REFERENCES siarc.usuario(id);


--
-- Name: archivo archivo_id_usuario_anulacion_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.archivo
    ADD CONSTRAINT archivo_id_usuario_anulacion_fkey FOREIGN KEY (id_usuario_anulacion) REFERENCES siarc.usuario(id);


--
-- Name: archivo archivo_id_usuario_carga_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.archivo
    ADD CONSTRAINT archivo_id_usuario_carga_fkey FOREIGN KEY (id_usuario_carga) REFERENCES siarc.usuario(id);


--
-- Name: entidad_escribano entidad_escribano_id_fondo_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.entidad_escribano
    ADD CONSTRAINT entidad_escribano_id_fondo_fkey FOREIGN KEY (id_fondo) REFERENCES siarc.fondo(id);


--
-- Name: fondo fondo_id_repositorio_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.fondo
    ADD CONSTRAINT fondo_id_repositorio_fkey FOREIGN KEY (id_repositorio) REFERENCES siarc.repositorio(id);


--
-- Name: historial_cambio historial_cambio_id_archivo_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.historial_cambio
    ADD CONSTRAINT historial_cambio_id_archivo_fkey FOREIGN KEY (id_archivo) REFERENCES siarc.archivo(id) ON DELETE CASCADE;


--
-- Name: historial_cambio historial_cambio_id_cambio_origen_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.historial_cambio
    ADD CONSTRAINT historial_cambio_id_cambio_origen_fkey FOREIGN KEY (id_cambio_origen) REFERENCES siarc.historial_cambio(id) ON DELETE SET NULL;


--
-- Name: historial_cambio historial_cambio_id_usuario_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.historial_cambio
    ADD CONSTRAINT historial_cambio_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES siarc.usuario(id) ON DELETE SET NULL;


--
-- Name: protocolo protocolo_id_escribano_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.protocolo
    ADD CONSTRAINT protocolo_id_escribano_fkey FOREIGN KEY (id_escribano) REFERENCES siarc.entidad_escribano(id) ON DELETE SET NULL;


--
-- Name: protocolo protocolo_id_fondo_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.protocolo
    ADD CONSTRAINT protocolo_id_fondo_fkey FOREIGN KEY (id_fondo) REFERENCES siarc.fondo(id);


--
-- Name: registro_auditoria registro_auditoria_id_usuario_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.registro_auditoria
    ADD CONSTRAINT registro_auditoria_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES siarc.usuario(id) ON DELETE SET NULL;


--
-- Name: registro registro_id_anio_protocolo_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.registro
    ADD CONSTRAINT registro_id_anio_protocolo_fkey FOREIGN KEY (id_anio_protocolo) REFERENCES siarc.anio_protocolo(id) ON DELETE CASCADE;


--
-- Name: rol_interesado rol_interesado_id_interesado_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.rol_interesado
    ADD CONSTRAINT rol_interesado_id_interesado_fkey FOREIGN KEY (id_interesado) REFERENCES siarc.interesado(id) ON DELETE CASCADE;


--
-- Name: rol_interesado rol_interesado_id_titulo_escritura_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.rol_interesado
    ADD CONSTRAINT rol_interesado_id_titulo_escritura_fkey FOREIGN KEY (id_titulo_escritura) REFERENCES siarc.titulo_escritura(id) ON DELETE CASCADE;


--
-- Name: sesion sesion_id_usuario_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.sesion
    ADD CONSTRAINT sesion_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES siarc.usuario(id) ON DELETE CASCADE;


--
-- Name: titulo_escritura titulo_escritura_id_registro_fkey; Type: FK CONSTRAINT; Schema: siarc; Owner: -
--

ALTER TABLE ONLY siarc.titulo_escritura
    ADD CONSTRAINT titulo_escritura_id_registro_fkey FOREIGN KEY (id_registro) REFERENCES siarc.registro(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict qgxiNNpqoRKmygXspa6b9hhapZwBerfyahCd5EzgHbkhxBJZWRP78oNkdzRefve

