import { pool } from "../config/pgSql.js";
import axios from "axios"


export class Functions {

  static async validateUser(user) {
    let query = `
      select e.codigo, p.nombre from empleado e
      inner join personafisica p on e.enteasociado_id = p.id
      where e.codigo = '${user}'
      and e.activestatus = 0`
    let result = await pool.query(query)
    if (result.rowCount < 1)
      return `{ "status": "error", "message": "Numero de legajo no registrado o inactivo" }`
    let legajo = result.rows[0].codigo
    let nombre = result.rows[0].nombre
    return `{ "status": "success", "data": { "legajo": "${legajo}", "nombre": "${nombre}" } }`
  }

  static async vacations(user) {
      let year = new Date().getFullYear()
      let query = `
        select
          SECTOEMP.NOMBRE AS SECTOR,
          EMPLE.CODIGO AS LEGAJO,PERSONA.NOMBRE AS EMPLE,
          SUBSTRING(EMPLE.FECHAANTIGUEDAD,7,2)||'/'||SUBSTRING(EMPLE.FECHAANTIGUEDAD,5,2)||'/'||SUBSTRING(EMPLE.FECHAANTIGUEDAD,1,4) FECHAANTIGUEDAD,
          CASE 
            WHEN SUBSTRING(EMPLE.FECHAANTIGUEDAD,1,4) = substring('${year}',1,4) THEN
              CASE 
                WHEN SUBSTRING(EMPLE.FECHAANTIGUEDAD,5,2) < '07' THEN 14
              ELSE 
                CASE 
                  WHEN SUBSTRING(EMPLE.FECHAANTIGUEDAD,7,2) < '07' THEN 13-CAST(SUBSTRING(EMPLE.FECHAANTIGUEDAD,5,2) AS NUMERIC)
                ELSE
                  12-CAST(SUBSTRING(EMPLE.FECHAANTIGUEDAD,5,2) AS NUMERIC)
                END
              END
          ELSE
            CASE 
              WHEN (substring('${year}',1,4)::int)-CAST(SUBSTRING(EMPLE.FECHAANTIGUEDAD,1,4) AS NUMERIC) < 5 THEN 14
              WHEN ((substring('${year}',1,4)::int)-CAST(SUBSTRING(EMPLE.FECHAANTIGUEDAD,1,4) AS NUMERIC)) > 4 AND ((substring('${year}',1,4)::int)-CAST(SUBSTRING(EMPLE.FECHAANTIGUEDAD,1,4) AS NUMERIC)) < 10 THEN 21
              WHEN ((substring('${year}',1,4)::int)-CAST(SUBSTRING(EMPLE.FECHAANTIGUEDAD,1,4) AS NUMERIC)) > 9 AND ((substring('${year}',1,4)::int)-CAST(SUBSTRING(EMPLE.FECHAANTIGUEDAD,1,4) AS NUMERIC)) < 20 THEN 28
            ELSE
              35
            END
          END AS DIASVACACIONES
        FROM V_EMPLEADO EMPLE
        INNER JOIN V_PERSONA PERSONA ON PERSONA.ID = EMPLE.ENTEASOCIADO_ID
        LEFT OUTER JOIN V_SECTOR SECTOEMP ON SECTOEMP.ID = EMPLE.SECTOR_ID
        LEFT OUTER JOIN V_CENTROCOSTOS CCOSTOS ON CCOSTOS.ID = EMPLE.CENTROCOSTOS_ID
        LEFT OUTER JOIN V_GERENCIA GEREN ON GEREN.ID = EMPLE.GERENCIA_ID
        WHERE EMPLE.ACTIVESTATUS  = 0 
          and EMPLE.codigo = '${user}'
      `
      let result = await pool.query(query)
      if (result.rowCount < 1)
        return `{ "status": "error", "message": "Data not found" }`
      return `{ "status": "success", "data": ${JSON.stringify(result.rows[0])} }`
  }

  static async getApiUsage(adminApiKey, period = "day") {
    if (!adminApiKey) {
      throw new Error("API key requerida.");
    }
  
    const now = new Date();
    const start = new Date(
      period === "month"
        ? new Date(now.getFullYear(), now.getMonth(), 1)
        : new Date(now.getFullYear(), now.getMonth(), now.getDate())
    ).getTime() / 1000;
  
    const end = Math.floor(now.getTime() / 1000);
  
    try {
      const response = await axios.get("https://api.openai.com/v1/organization/costs", {
        params: {
          start_time: Math.floor(start),
          end_time: end,
          bucket_width: "1d"
        },
        headers: {
          Authorization: `Bearer ${adminApiKey}`,
          "Content-Type": "application/json"
        }
      });
  
      const total = response.data.data
        .flatMap(bucket => bucket.results)
        .reduce((sum, r) => sum + (r.amount?.value || 0), 0);
  
      return total
    } catch (error) {
      console.error("Error al obtener el consumo:", error.response?.data || error.message);
      throw error;
    }
  }

  static async getHolidays() {

  }

  static async getActualDate() {
    const hoy = new Date();
    const dia = hoy.getDate();
    const mes = hoy.getMonth() + 1;
    const anio = hoy.getFullYear();
    const fecha = `${dia.toString().padStart(2, '0')}/${mes.toString().padStart(2, '0')}/${anio}`;
    const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const nombreDia = diasSemana[hoy.getDay()];
    return `{ "status": "success", "data": { "actualDate": "${fecha}", "day": "${nombreDia}" } }`
  }
  
}
