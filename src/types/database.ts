
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "alumnos": {
                  Row: {
                    "activo": boolean,"carrera": string | null,"creado_en": string,"curso": string | null,"direccion_domicilio": string | null,"direccion_validada": boolean,"es_menor": boolean,"fecha_nacimiento": string | null,"id": string,"instituto": string | null,"nombre_completo": string,"notas_generales_internas": string | null,"perfil_id": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"carrera"?: string | null,"creado_en"?: string,"curso"?: string | null,"direccion_domicilio"?: string | null,"direccion_validada"?: boolean,"es_menor"?: boolean,"fecha_nacimiento"?: string | null,"id"?: string,"instituto"?: string | null,"nombre_completo": string,"notas_generales_internas"?: string | null,"perfil_id"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "activo"?: boolean,"carrera"?: string | null,"creado_en"?: string,"curso"?: string | null,"direccion_domicilio"?: string | null,"direccion_validada"?: boolean,"es_menor"?: boolean,"fecha_nacimiento"?: string | null,"id"?: string,"instituto"?: string | null,"nombre_completo"?: string,"notas_generales_internas"?: string | null,"perfil_id"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "alumnos_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alumnos_tenant_id_perfil_id_fkey"
      columns: ["tenant_id","perfil_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"asignaciones_recursos": {
                  Row: {
                    "alumno_id": string,"asignado_en": string,"asignado_por": string | null,"clase_id": string | null,"estado": Database["public"]['Enums']["estado_recurso"],"id": string,"recurso_id": string,"tenant_id": string,"ultima_interaccion_en": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alumno_id": string,"asignado_en"?: string,"asignado_por"?: string | null,"clase_id"?: string | null,"estado"?: Database["public"]['Enums']["estado_recurso"],"id"?: string,"recurso_id": string,"tenant_id": string,"ultima_interaccion_en"?: string | null
                  }
                  Update: {
                    "alumno_id"?: string,"asignado_en"?: string,"asignado_por"?: string | null,"clase_id"?: string | null,"estado"?: Database["public"]['Enums']["estado_recurso"],"id"?: string,"recurso_id"?: string,"tenant_id"?: string,"ultima_interaccion_en"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "asignaciones_recursos_asignado_por_fkey"
      columns: ["asignado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "asignaciones_recursos_tenant_id_alumno_id_fkey"
      columns: ["tenant_id","alumno_id"]
isOneToOne: false
      referencedRelation: "alumnos"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "asignaciones_recursos_tenant_id_clase_id_fkey"
      columns: ["tenant_id","clase_id"]
isOneToOne: false
      referencedRelation: "clases"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "asignaciones_recursos_tenant_id_recurso_id_fkey"
      columns: ["tenant_id","recurso_id"]
isOneToOne: false
      referencedRelation: "recursos_apps"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"clases": {
                  Row: {
                    "actualizado_en": string,"alumno_id": string,"bloque_fin_at": string,"bloque_inicio_at": string,"buffer_traslado_min": number,"cancelada_en": string | null,"cancelada_por": string | null,"creado_en": string,"creado_por": string | null,"docente_id": string,"duracion_horas": number | null,"estado": Database["public"]['Enums']["estado_clase"],"excepcion_rb09_motivo": string | null,"fin_at": string,"google_calendar_event_id": string | null,"id": string,"inicio_at": string,"modalidad": Database["public"]['Enums']["modalidad_clase"],"nota_interna": string | null,"observacion_visible": string | null,"plan_id": string | null,"reprogramaciones": number,"tarea_asignada": string | null,"tema_visto": string | null,"tenant_id": string,"ubicacion_o_url": string | null,"zoom_meeting_id": string | null,"zoom_numeric_id": string | null,"zoom_passcode": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"alumno_id": string,"bloque_fin_at": string,"bloque_inicio_at": string,"buffer_traslado_min"?: number,"cancelada_en"?: string | null,"cancelada_por"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"docente_id": string,"duracion_horas"?: never,"estado"?: Database["public"]['Enums']["estado_clase"],"excepcion_rb09_motivo"?: string | null,"fin_at": string,"google_calendar_event_id"?: string | null,"id"?: string,"inicio_at": string,"modalidad": Database["public"]['Enums']["modalidad_clase"],"nota_interna"?: string | null,"observacion_visible"?: string | null,"plan_id"?: string | null,"reprogramaciones"?: number,"tarea_asignada"?: string | null,"tema_visto"?: string | null,"tenant_id": string,"ubicacion_o_url"?: string | null,"zoom_meeting_id"?: string | null,"zoom_numeric_id"?: string | null,"zoom_passcode"?: string | null
                  }
                  Update: {
                    "actualizado_en"?: string,"alumno_id"?: string,"bloque_fin_at"?: string,"bloque_inicio_at"?: string,"buffer_traslado_min"?: number,"cancelada_en"?: string | null,"cancelada_por"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"docente_id"?: string,"duracion_horas"?: never,"estado"?: Database["public"]['Enums']["estado_clase"],"excepcion_rb09_motivo"?: string | null,"fin_at"?: string,"google_calendar_event_id"?: string | null,"id"?: string,"inicio_at"?: string,"modalidad"?: Database["public"]['Enums']["modalidad_clase"],"nota_interna"?: string | null,"observacion_visible"?: string | null,"plan_id"?: string | null,"reprogramaciones"?: number,"tarea_asignada"?: string | null,"tema_visto"?: string | null,"tenant_id"?: string,"ubicacion_o_url"?: string | null,"zoom_meeting_id"?: string | null,"zoom_numeric_id"?: string | null,"zoom_passcode"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clases_cancelada_por_fkey"
      columns: ["cancelada_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clases_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clases_tenant_id_alumno_id_fkey"
      columns: ["tenant_id","alumno_id"]
isOneToOne: false
      referencedRelation: "alumnos"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "clases_tenant_id_docente_id_fkey"
      columns: ["tenant_id","docente_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "clases_tenant_id_plan_id_fkey"
      columns: ["tenant_id","plan_id"]
isOneToOne: false
      referencedRelation: "planes_alumno"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"clases_reprogramaciones": {
                  Row: {
                    "clase_id": string,"fin_anterior": string,"fin_nuevo": string,"id": string,"inicio_anterior": string,"inicio_nuevo": string,"realizado_en": string,"realizado_por": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clase_id": string,"fin_anterior": string,"fin_nuevo": string,"id"?: string,"inicio_anterior": string,"inicio_nuevo": string,"realizado_en"?: string,"realizado_por"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "clase_id"?: string,"fin_anterior"?: string,"fin_nuevo"?: string,"id"?: string,"inicio_anterior"?: string,"inicio_nuevo"?: string,"realizado_en"?: string,"realizado_por"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clases_reprogramaciones_realizado_por_fkey"
      columns: ["realizado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clases_reprogramaciones_tenant_id_clase_id_fkey"
      columns: ["tenant_id","clase_id"]
isOneToOne: false
      referencedRelation: "clases"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"disponibilidad_docente": {
                  Row: {
                    "dia_semana": number,"docente_id": string,"hora_fin": string,"hora_inicio": string,"id": string,"modalidades": (Database["public"]['Enums']["modalidad_clase"])[],"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dia_semana": number,"docente_id": string,"hora_fin": string,"hora_inicio": string,"id"?: string,"modalidades"?: (Database["public"]['Enums']["modalidad_clase"])[],"tenant_id": string
                  }
                  Update: {
                    "dia_semana"?: number,"docente_id"?: string,"hora_fin"?: string,"hora_inicio"?: string,"id"?: string,"modalidades"?: (Database["public"]['Enums']["modalidad_clase"])[],"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "disponibilidad_docente_tenant_id_docente_id_fkey"
      columns: ["tenant_id","docente_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"docentes_alumnos": {
                  Row: {
                    "alumno_id": string,"creado_en": string,"docente_id": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alumno_id": string,"creado_en"?: string,"docente_id": string,"tenant_id": string
                  }
                  Update: {
                    "alumno_id"?: string,"creado_en"?: string,"docente_id"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "docentes_alumnos_tenant_id_alumno_id_fkey"
      columns: ["tenant_id","alumno_id"]
isOneToOne: false
      referencedRelation: "alumnos"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "docentes_alumnos_tenant_id_docente_id_fkey"
      columns: ["tenant_id","docente_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"feriados": {
                  Row: {
                    "fecha": string,"nombre": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "fecha": string,"nombre": string,"tenant_id": string
                  }
                  Update: {
                    "fecha"?: string,"nombre"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "feriados_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"ledger_horas": {
                  Row: {
                    "alumno_id": string,"clase_id": string | null,"creado_en": string,"creado_por": string | null,"horas_delta": number,"id": string,"motivo": string | null,"plan_id": string | null,"tenant_id": string,"tipo_movimiento": Database["public"]['Enums']["tipo_movimiento"]
                  }
                  ComputedFields: never
                  Insert: {
                    "alumno_id": string,"clase_id"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"horas_delta": number,"id"?: string,"motivo"?: string | null,"plan_id"?: string | null,"tenant_id": string,"tipo_movimiento": Database["public"]['Enums']["tipo_movimiento"]
                  }
                  Update: {
                    "alumno_id"?: string,"clase_id"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"horas_delta"?: number,"id"?: string,"motivo"?: string | null,"plan_id"?: string | null,"tenant_id"?: string,"tipo_movimiento"?: Database["public"]['Enums']["tipo_movimiento"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "ledger_horas_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ledger_horas_tenant_id_alumno_id_fkey"
      columns: ["tenant_id","alumno_id"]
isOneToOne: false
      referencedRelation: "alumnos"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "ledger_horas_tenant_id_clase_id_fkey"
      columns: ["tenant_id","clase_id"]
isOneToOne: false
      referencedRelation: "clases"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "ledger_horas_tenant_id_plan_id_fkey"
      columns: ["tenant_id","plan_id"]
isOneToOne: false
      referencedRelation: "planes_alumno"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"perfiles": {
                  Row: {
                    "activo": boolean,"creado_en": string,"email": string,"id": string,"nombre_completo": string,"rol": Database["public"]['Enums']["rol_app"],"telefono": string | null,"tenant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"creado_en"?: string,"email": string,"id": string,"nombre_completo"?: string,"rol"?: Database["public"]['Enums']["rol_app"],"telefono"?: string | null,"tenant_id"?: string | null
                  }
                  Update: {
                    "activo"?: boolean,"creado_en"?: string,"email"?: string,"id"?: string,"nombre_completo"?: string,"rol"?: Database["public"]['Enums']["rol_app"],"telefono"?: string | null,"tenant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "perfiles_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"periodos_lectivos": {
                  Row: {
                    "fin": string,"id": string,"inicio": string,"nombre": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "fin": string,"id"?: string,"inicio": string,"nombre": string,"tenant_id": string
                  }
                  Update: {
                    "fin"?: string,"id"?: string,"inicio"?: string,"nombre"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "periodos_lectivos_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"planes_alumno": {
                  Row: {
                    "alumno_id": string,"creado_en": string,"creado_por": string | null,"estado": Database["public"]['Enums']["estado_plan"],"horas_incluidas": number,"id": string,"moneda": string,"periodo_id": string | null,"precio": number,"tenant_id": string,"tipo": Database["public"]['Enums']["tipo_plan"],"vence_en": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alumno_id": string,"creado_en"?: string,"creado_por"?: string | null,"estado"?: Database["public"]['Enums']["estado_plan"],"horas_incluidas": number,"id"?: string,"moneda"?: string,"periodo_id"?: string | null,"precio"?: number,"tenant_id": string,"tipo": Database["public"]['Enums']["tipo_plan"],"vence_en"?: string | null
                  }
                  Update: {
                    "alumno_id"?: string,"creado_en"?: string,"creado_por"?: string | null,"estado"?: Database["public"]['Enums']["estado_plan"],"horas_incluidas"?: number,"id"?: string,"moneda"?: string,"periodo_id"?: string | null,"precio"?: number,"tenant_id"?: string,"tipo"?: Database["public"]['Enums']["tipo_plan"],"vence_en"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "planes_alumno_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "planes_alumno_tenant_id_alumno_id_fkey"
      columns: ["tenant_id","alumno_id"]
isOneToOne: false
      referencedRelation: "alumnos"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "planes_alumno_tenant_id_periodo_id_fkey"
      columns: ["tenant_id","periodo_id"]
isOneToOne: false
      referencedRelation: "periodos_lectivos"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"recursos_apps": {
                  Row: {
                    "activo": boolean,"categoria": string | null,"creado_en": string,"descripcion": string | null,"id": string,"tenant_id": string,"tipo": Database["public"]['Enums']["tipo_recurso"],"titulo": string,"url_o_ruta": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"categoria"?: string | null,"creado_en"?: string,"descripcion"?: string | null,"id"?: string,"tenant_id": string,"tipo"?: Database["public"]['Enums']["tipo_recurso"],"titulo": string,"url_o_ruta": string
                  }
                  Update: {
                    "activo"?: boolean,"categoria"?: string | null,"creado_en"?: string,"descripcion"?: string | null,"id"?: string,"tenant_id"?: string,"tipo"?: Database["public"]['Enums']["tipo_recurso"],"titulo"?: string,"url_o_ruta"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recursos_apps_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenants": {
                  Row: {
                    "buffer_traslado_min_default": number,"creado_en": string,"direccion_sede": string,"id": string,"max_reprogramaciones": number,"minutos_cancelacion": number,"moneda_base": string,"nombre": string,"slug": string,"url_online_default": string | null,"zona_horaria": string
                  }
                  ComputedFields: never
                  Insert: {
                    "buffer_traslado_min_default"?: number,"creado_en"?: string,"direccion_sede"?: string,"id"?: string,"max_reprogramaciones"?: number,"minutos_cancelacion"?: number,"moneda_base"?: string,"nombre": string,"slug": string,"url_online_default"?: string | null,"zona_horaria"?: string
                  }
                  Update: {
                    "buffer_traslado_min_default"?: number,"creado_en"?: string,"direccion_sede"?: string,"id"?: string,"max_reprogramaciones"?: number,"minutos_cancelacion"?: number,"moneda_base"?: string,"nombre"?: string,"slug"?: string,"url_online_default"?: string | null,"zona_horaria"?: string
                  }
                  Relationships: [
                    
                  ]
                },"vinculos_tutor_alumno": {
                  Row: {
                    "alumno_id": string,"creado_en": string,"parentesco": string,"tenant_id": string,"tutor_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alumno_id": string,"creado_en"?: string,"parentesco"?: string,"tenant_id": string,"tutor_id": string
                  }
                  Update: {
                    "alumno_id"?: string,"creado_en"?: string,"parentesco"?: string,"tenant_id"?: string,"tutor_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vinculos_tutor_alumno_tenant_id_alumno_id_fkey"
      columns: ["tenant_id","alumno_id"]
isOneToOne: false
      referencedRelation: "alumnos"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "vinculos_tutor_alumno_tenant_id_tutor_id_fkey"
      columns: ["tenant_id","tutor_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                }
          }
          Views: {
            "vista_saldos_alumnos": {
                  Row: {
                    "alumno_id": string,"saldo_horas": number | null,"tenant_id": string,"ultimo_movimiento_en": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "ledger_horas_tenant_id_alumno_id_fkey"
      columns: ["tenant_id","alumno_id"]
isOneToOne: false
      referencedRelation: "alumnos"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                }
          }
          Functions: {
            "actualizar_domicilio_alumno":
{ Args: { "p_alumno_id": string,"p_direccion": string,"p_validada"?: boolean }; Returns: Json
                           },
"actualizar_enlace_clase":
{ Args: { "p_clase_id": string,"p_url": string }; Returns: Json
                           },
"agenda_disponibilidad_publica":
{ Args: { "p_desde"?: string,"p_hasta"?: string,"p_tenant_slug"?: string }; Returns: Json
                           },
"agendar_clase":
{ Args: { "p_alumno_id": string,"p_docente_id"?: string,"p_duracion_min": number,"p_inicio_at": string,"p_modalidad": Database["public"]['Enums']["modalidad_clase"],"p_plan_id"?: string,"p_ubicacion_o_url"?: string }; Returns: Json
                           },
"cancelar_clase":
{ Args: { "p_clase_id": string,"p_motivo"?: string }; Returns: Json
                           },
"cargar_plan_alumno":
{ Args: { "p_alumno_id": string,"p_horas": number,"p_motivo"?: string,"p_precio"?: number,"p_tipo": Database["public"]['Enums']["tipo_plan"],"p_vence_en"?: string }; Returns: Json
                           },
"completar_registro_alumno":
{ Args: { "p_carrera": string,"p_curso": string,"p_instituto": string,"p_nombre_completo"?: string }; Returns: Json
                           },
"guardar_disponibilidad_docente":
{ Args: { "p_bloques": Json,"p_docente_id"?: string,"p_url_online_default"?: string }; Returns: Json
                           },
"mi_perfil":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"portal_actualizar_estado_recurso":
{ Args: { "p_asignacion_id": string,"p_estado": Database["public"]['Enums']["estado_recurso"] }; Returns: Json
                           },
"portal_agendar_clase":
{ Args: { "p_alumno_id"?: string,"p_docente_id"?: string,"p_duracion_min": number,"p_inicio_at": string,"p_modalidad": Database["public"]['Enums']["modalidad_clase"] }; Returns: Json
                           },
"portal_asignaciones_recursos":
{ Args: Record<PropertyKey, never>; Returns: {
              "alumno_id": string,"alumno_nombre": string,"asignacion_id": string,"asignado_en": string,"categoria": string,"descripcion": string,"estado": Database["public"]['Enums']["estado_recurso"],"recurso_id": string,"titulo": string,"ultima_interaccion_en": string,"url_o_ruta": string
            }[]
                           },
"portal_contexto_agendamiento":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"portal_disponibilidad":
{ Args: { "p_desde"?: string,"p_hasta"?: string }; Returns: Json
                           },
"portal_guardar_enlace_zoom":
{ Args: { "p_clase_id": string,"p_google_calendar_event_id"?: string,"p_url": string,"p_zoom_meeting_id"?: string,"p_zoom_numeric_id"?: string,"p_zoom_passcode"?: string }; Returns: Json
                           },
"portal_proximas_clases":
{ Args: Record<PropertyKey, never>; Returns: {
              "alumno_id": string,"alumno_nombre": string,"clase_id": string,"docente_nombre": string,"duracion_horas": number,"estado": Database["public"]['Enums']["estado_clase"],"fin_at": string,"inicio_at": string,"minutos_corte": number,"modalidad": Database["public"]['Enums']["modalidad_clase"],"ubicacion_o_url": string,"zoom_meeting_id": string,"zoom_passcode": string
            }[]
                           },
"registrar_post_clase":
{ Args: { "p_clase_id": string,"p_estado": Database["public"]['Enums']["estado_clase"],"p_nota_interna"?: string,"p_observacion_visible"?: string,"p_tarea_asignada"?: string,"p_tema_visto": string }; Returns: Json
                           },
"revertir_cancelacion_tardia":
{ Args: { "p_clase_id": string,"p_motivo": string }; Returns: Json
                           }
          }
          Enums: {
            "estado_clase": "agendada"|"realizada"|"ausente"|"cancelada_en_termino"|"cancelada_fuera_termino"|"cancelada_docente"|"cancelada_feriado","estado_plan": "activo"|"pausado"|"vencido"|"finalizado","estado_recurso": "pendiente"|"en_curso"|"completado","modalidad_clase": "online"|"sede"|"domicilio","rol_app": "admin"|"docente"|"alumno"|"tutor"|"pendiente","tipo_movimiento": "CREDITO_PACK"|"CREDITO_ABONO"|"DEBITO_CLASE"|"DEBITO_CANCELACION_TARDIA"|"ARRASTRE_FERIADO"|"EXTENSION_AUTO_PACK"|"REVERSO_DOCENTE"|"AJUSTE_MANUAL"|"VENCIMIENTO_SEMESTRE","tipo_plan": "suelta"|"pack"|"abono_mensual","tipo_recurso": "mini_app"|"enlace"|"documento"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "estado_clase": ["agendada", "realizada", "ausente", "cancelada_en_termino", "cancelada_fuera_termino", "cancelada_docente", "cancelada_feriado"],"estado_plan": ["activo", "pausado", "vencido", "finalizado"],"estado_recurso": ["pendiente", "en_curso", "completado"],"modalidad_clase": ["online", "sede", "domicilio"],"rol_app": ["admin", "docente", "alumno", "tutor", "pendiente"],"tipo_movimiento": ["CREDITO_PACK", "CREDITO_ABONO", "DEBITO_CLASE", "DEBITO_CANCELACION_TARDIA", "ARRASTRE_FERIADO", "EXTENSION_AUTO_PACK", "REVERSO_DOCENTE", "AJUSTE_MANUAL", "VENCIMIENTO_SEMESTRE"],"tipo_plan": ["suelta", "pack", "abono_mensual"],"tipo_recurso": ["mini_app", "enlace", "documento"]
          }
        }
} as const
