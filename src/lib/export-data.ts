import type { AppData } from "./types";

type ExportRow = Record<string, string | number | boolean | null>;

function csvEscape(value: string | number | boolean | null) {
  if (value === null) {
    return "";
  }

  const rawValue = String(value);
  // Prevent spreadsheet formula injection when exported user text is opened in Excel/Sheets.
  const raw = /^[=+\-@\t\r]/.test(rawValue) ? `'${rawValue}` : rawValue;
  if (raw.includes(",") || raw.includes('"') || raw.includes("\n")) {
    return `"${raw.replaceAll('"', '""')}"`;
  }

  return raw;
}

function rowsToCsv(rows: ExportRow[]) {
  if (rows.length === 0) {
    return "";
  }

  const headers = Object.keys(rows[0]);
  const body = rows.map((row) =>
    headers.map((header) => csvEscape(row[header])).join(","),
  );

  return [headers.join(","), ...body].join("\n");
}

export function downloadBlob(fileName: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportJson(data: AppData) {
  downloadBlob(
    "fittrack-simples-dados.json",
    JSON.stringify(data, null, 2),
    "application/json;charset=utf-8",
  );
}

export function exportCsv(data: AppData) {
  const sections = [
    {
      name: "treinos",
      rows: data.workouts.map((workout) => ({
        id: workout.id,
        nome: workout.name,
        codigo: workout.split_code,
        ativo: workout.active,
      })),
    },
    {
      name: "treinos_realizados",
      rows: data.workoutLogs.map((log) => ({
        id: log.id,
        data: log.date,
        treino: log.workouts?.name ?? log.workout_id,
      })),
    },
    {
      name: "metas",
      rows: data.goals.map((goal) => ({
        id: goal.id,
        tipo: goal.type,
        titulo: goal.title,
        alvo: goal.target_value,
        unidade: goal.unit,
        periodo: goal.period,
        ativa: goal.active,
      })),
    },
    {
      name: "registros_diarios",
      rows: data.dailyLogs.map((log) => ({
        data: log.date,
        agua_ml: log.water_ml,
        cardio_minutos: log.cardio_minutes,
        calorias: log.calories,
        checklist_agua: log.checklist_water,
        checklist_cardio: log.checklist_cardio,
        checklist_calorias: log.checklist_calories,
      })),
    },
    {
      name: "medidas",
      rows: data.measurements.map((measurement) => ({
        data: measurement.date,
        peso_kg: measurement.weight_kg,
        gordura_percentual: measurement.body_fat_percent,
        imc: measurement.bmi,
      })),
    },
  ];

  const content = sections
    .map((section) => `# ${section.name}\n${rowsToCsv(section.rows)}`)
    .join("\n\n");

  downloadBlob("fittrack-simples-dados.csv", content, "text/csv;charset=utf-8");
}
