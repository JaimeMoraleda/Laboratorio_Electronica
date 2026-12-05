
const createWorkstations = () => {
  const previousStatuses = {
    '1': 'Libre',
    '2': 'Libre',
    '3': 'Libre',
    '4': 'Averiado',
    '5': 'Libre',
    '6': 'Libre',
  };

  const workstations = [];

  // Mesa izquierda: 5 puestos en el lado interior.
  for (let i = 1; i <= 5; i++) {
    workstations.push({
      id: String(i),
      name: `Puesto ${i}`,
      laboratoryId: 'lab-1',
      tableId: 'mesa-izquierda',
      side: 'right',
      seatNumber: i,
      status: previousStatuses[String(i)] || 'Libre',
    });
  }

  // Mesa central: 5 puestos a cada lado.
  for (let i = 1; i <= 10; i++) {
    const id = i + 5;

    workstations.push({
      id: String(id),
      name: `Puesto ${id}`,
      laboratoryId: 'lab-1',
      tableId: 'mesa-central',
      side: i <= 5 ? 'left' : 'right',
      seatNumber: i <= 5 ? i : i - 5,
      status: previousStatuses[String(id)] || 'Libre',
    });
  }

  // Mesa derecha: 5 puestos en el lado interior.
  for (let i = 1; i <= 5; i++) {
    const id = i + 15;

    workstations.push({
      id: String(id),
      name: `Puesto ${id}`,
      laboratoryId: 'lab-1',
      tableId: 'mesa-derecha',
      side: 'left',
      seatNumber: i,
      status: previousStatuses[String(id)] || 'Libre',
    });
  }

  return workstations;
};

export const initialData = {
  shifts: [
    {
      id: '1',
      subject: 'Electrónica Digital',
      professor: 'Carlos García',
      group: 'Grupo A',
      day: 'Lunes',
      start: '09:00',
      end: '11:00',
    },
    {
      id: '2',
      subject: 'Sistemas Electrónicos',
      professor: 'María López',
      group: 'Grupo B',
      day: 'Martes',
      start: '11:00',
      end: '13:00',
    },
  ],

  reservations: [],
  loans: [],
  materialNeeds: [],

  laboratories: [
    {
      id: 'lab-1',
      name: 'Laboratorio de Electrónica',
      description: 'Laboratorio principal',
    },
  ],

  tables: [
    {
      id: 'mesa-izquierda',
      laboratoryId: 'lab-1',
      name: 'Mesa lateral izquierda',
      orientation: 'vertical',
      position: 'left',
      seatingSides: ['right'],
      capacity: 5,
    },
    {
      id: 'mesa-central',
      laboratoryId: 'lab-1',
      name: 'Mesa central',
      orientation: 'vertical',
      position: 'center',
      seatingSides: ['left', 'right'],
      capacity: 10,
    },
    {
      id: 'mesa-derecha',
      laboratoryId: 'lab-1',
      name: 'Mesa lateral derecha',
      orientation: 'vertical',
      position: 'right',
      seatingSides: ['left'],
      capacity: 5,
    },
  ],

  inventory: [
    {
      id: '1',
      name: 'Resistencias 220Ω',
      category: 'Componentes',
      quantity: 100,
      status: 'Disponible',
      location: 'Armario A1',
      minStock: 20,
    },
    {
      id: '2',
      name: 'Arduino UNO',
      category: 'Placas',
      quantity: 8,
      status: 'Disponible',
      location: 'Armario B1',
      minStock: 3,
    },
    {
      id: '3',
      name: 'Multímetro digital',
      category: 'Instrumentos',
      quantity: 5,
      status: 'Disponible',
      location: 'Armario C1',
      minStock: 2,
    },
  ],

  workstations: createWorkstations(),

  incidents: [],
};
