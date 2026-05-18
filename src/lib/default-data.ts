export const dayNames = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

export const shortDayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export const muscleOptions = [
  "Peito",
  "Tríceps",
  "Costas",
  "Bíceps",
  "Quadríceps",
  "Posterior",
  "Glúteos",
  "Panturrilha",
  "Ombros",
  "Abdômen",
];

export const goalTypeOptions = [
  { value: "frequency", label: "Frequência semanal", unit: "vezes" },
  { value: "water", label: "Água", unit: "ml" },
  { value: "cardio", label: "Cardio", unit: "min" },
  { value: "weight", label: "Peso corporal", unit: "kg" },
  { value: "body_fat", label: "Gordura corporal", unit: "%" },
  { value: "calories", label: "Calorias", unit: "kcal" },
] as const;

export const defaultAbcdPlan = [
  {
    code: "A",
    name: "Treino A - Peito e tríceps",
    description: "Ponto de partida editável para peito e tríceps.",
    dayOfWeek: 1,
    exercises: [
      {
        name: "Supino reto",
        muscle: "Peito",
        muscleGroup: "Peito",
        sets: 4,
        reps: "8-12",
      },
      {
        name: "Supino inclinado com halteres",
        muscle: "Peito",
        muscleGroup: "Peito",
        sets: 3,
        reps: "8-12",
      },
      {
        name: "Crucifixo na máquina",
        muscle: "Peito",
        muscleGroup: "Peito",
        sets: 3,
        reps: "10-15",
      },
      {
        name: "Tríceps pulley",
        muscle: "Tríceps",
        muscleGroup: "Braços",
        sets: 3,
        reps: "10-15",
      },
      {
        name: "Tríceps francês",
        muscle: "Tríceps",
        muscleGroup: "Braços",
        sets: 3,
        reps: "10-12",
      },
    ],
  },
  {
    code: "B",
    name: "Treino B - Costas e bíceps",
    description: "Ponto de partida editável para costas e bíceps.",
    dayOfWeek: 2,
    exercises: [
      {
        name: "Puxada frente",
        muscle: "Costas",
        muscleGroup: "Costas",
        sets: 4,
        reps: "8-12",
      },
      {
        name: "Remada baixa",
        muscle: "Costas",
        muscleGroup: "Costas",
        sets: 3,
        reps: "8-12",
      },
      {
        name: "Remada unilateral",
        muscle: "Costas",
        muscleGroup: "Costas",
        sets: 3,
        reps: "10-12",
      },
      {
        name: "Rosca direta",
        muscle: "Bíceps",
        muscleGroup: "Braços",
        sets: 3,
        reps: "8-12",
      },
      {
        name: "Rosca martelo",
        muscle: "Bíceps",
        muscleGroup: "Braços",
        sets: 3,
        reps: "10-12",
      },
    ],
  },
  {
    code: "C",
    name: "Treino C - Pernas",
    description: "Ponto de partida editável para membros inferiores.",
    dayOfWeek: 3,
    exercises: [
      {
        name: "Agachamento livre",
        muscle: "Quadríceps",
        muscleGroup: "Pernas",
        sets: 4,
        reps: "8-12",
      },
      {
        name: "Leg press",
        muscle: "Quadríceps",
        muscleGroup: "Pernas",
        sets: 4,
        reps: "10-12",
      },
      {
        name: "Cadeira extensora",
        muscle: "Quadríceps",
        muscleGroup: "Pernas",
        sets: 3,
        reps: "12-15",
      },
      {
        name: "Mesa flexora",
        muscle: "Posterior",
        muscleGroup: "Pernas",
        sets: 3,
        reps: "10-15",
      },
      {
        name: "Panturrilha em pé",
        muscle: "Panturrilha",
        muscleGroup: "Pernas",
        sets: 4,
        reps: "12-20",
      },
    ],
  },
  {
    code: "D",
    name: "Treino D - Ombros e abdômen",
    description: "Ponto de partida editável para ombros e abdômen.",
    dayOfWeek: 4,
    exercises: [
      {
        name: "Desenvolvimento com halteres",
        muscle: "Ombros",
        muscleGroup: "Ombros",
        sets: 4,
        reps: "8-12",
      },
      {
        name: "Elevação lateral",
        muscle: "Ombros",
        muscleGroup: "Ombros",
        sets: 3,
        reps: "12-15",
      },
      {
        name: "Face pull",
        muscle: "Ombros",
        muscleGroup: "Ombros",
        sets: 3,
        reps: "12-15",
      },
      {
        name: "Prancha",
        muscle: "Abdômen",
        muscleGroup: "Core",
        sets: 3,
        reps: "30-60s",
      },
      {
        name: "Abdominal na máquina",
        muscle: "Abdômen",
        muscleGroup: "Core",
        sets: 3,
        reps: "12-20",
      },
    ],
  },
];
