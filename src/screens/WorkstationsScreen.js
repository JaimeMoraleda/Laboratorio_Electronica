
import React, { useMemo, useState } from 'react';

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';

import { useApp } from '../context/AppContext';

const STATUS_COLORS = {
  Libre: '#16A34A',
  Ocupado: '#E58B2A',
  Averiado: '#DC2626',
};

export default function WorkstationsScreen() {
  const { data, updateData, currentUser } = useApp();

  const [selectedId, setSelectedId] = useState(null);

  const [incidentDescription, setIncidentDescription] = useState('');
  const [showIncidentForm, setShowIncidentForm] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingTableId, setEditingTableId] = useState(null);

  const [tableName, setTableName] = useState('');
  const [tableCapacity, setTableCapacity] = useState('5');
  const [tablePosition, setTablePosition] = useState('center');
  const [seatingMode, setSeatingMode] = useState('one');

  const workstations = data.workstations || [];
  const tables = data.tables || [];
  const laboratories = data.laboratories || [];
  const reservations = data.reservations || [];
  const incidents = data.incidents || [];

  const isAdmin = currentUser?.role === 'Administrador';
  const laboratory = laboratories[0];

  const selectedWorkstation = workstations.find(
    (item) => String(item.id) === String(selectedId)
  );

  const counts = useMemo(
    () => ({
      total: workstations.length,
      free: workstations.filter((item) => item.status === 'Libre').length,
      occupied: workstations.filter((item) => item.status === 'Ocupado').length,
      broken: workstations.filter((item) => item.status === 'Averiado').length,
    }),
    [workstations]
  );

  const getTableWorkstations = (tableId) => {
    return workstations
      .filter((item) => String(item.tableId) === String(tableId))
      .sort((a, b) => (a.seatNumber || 0) - (b.seatNumber || 0));
  };

  // Cambiar el estado de un puesto.
  // No permite liberar un puesto que tenga una incidencia sin resolver.
  const changeStatus = (newStatus) => {
    if (!selectedWorkstation || !isAdmin) {
      return;
    }

    const unresolvedIncident = incidents.find(
      (incident) =>
        String(incident.workstationId) === String(selectedWorkstation.id) &&
        incident.status !== 'Reparada'
    );

    if (unresolvedIncident && newStatus !== 'Averiado') {
      Alert.alert(
        'Incidencia sin resolver',
        'No puedes cambiar el estado de este puesto mientras tenga una incidencia pendiente o en revisión. Registra primero su reparación desde el módulo de Incidencias.'
      );
      return;
    }

    const updatedWorkstations = workstations.map((item) =>
      String(item.id) === String(selectedWorkstation.id)
        ? { ...item, status: newStatus }
        : item
    );

    updateData('workstations', updatedWorkstations);
  };

  // Registrar una incidencia desde el puesto seleccionado.
  const reportIncident = () => {
    if (!selectedWorkstation) {
      return;
    }

    const cleanDescription = incidentDescription.trim();

    if (!cleanDescription) {
      Alert.alert(
        'Descripción obligatoria',
        'Explica brevemente qué problema tiene el puesto.'
      );
      return;
    }

    const existingIncident = incidents.find(
      (incident) =>
        String(incident.workstationId) === String(selectedWorkstation.id) &&
        incident.status !== 'Reparada'
    );

    if (existingIncident) {
      Alert.alert(
        'Incidencia ya registrada',
        'Este puesto ya tiene una incidencia pendiente de resolución.'
      );
      return;
    }

    const newIncident = {
      id: `incidencia-${Date.now()}`,
      workstationId: selectedWorkstation.id,
      workstationName: selectedWorkstation.name,
      laboratoryId: selectedWorkstation.laboratoryId,
      description: cleanDescription,
      reportedBy: currentUser?.name || 'Usuario',
      reportedByRole: currentUser?.role || 'Usuario',
      date: new Date().toISOString(),
      status: 'Pendiente',
      repairDescription: '',
      repairedBy: '',
      repairDate: null,
    };

    const updatedIncidents = [...incidents, newIncident];

    const updatedWorkstations = workstations.map((item) =>
      String(item.id) === String(selectedWorkstation.id)
        ? { ...item, status: 'Averiado' }
        : item
    );

    updateData('incidents', updatedIncidents);
    updateData('workstations', updatedWorkstations);

    setIncidentDescription('');
    setShowIncidentForm(false);

    Alert.alert(
      'Incidencia registrada',
      'La avería se ha comunicado correctamente. El puesto ha quedado marcado como averiado.'
    );
  };

  // Abrir formulario para crear una mesa.
  const openNewTableForm = () => {
    setEditingTableId(null);
    setTableName('');
    setTableCapacity('5');
    setTablePosition('center');
    setSeatingMode('one');
    setShowForm(true);
  };

  // Abrir formulario para editar una mesa.
  const openEditTableForm = (table) => {
    const seats = getTableWorkstations(table.id);
    const hasTwoSides = table.seatingSides?.length === 2;

    setEditingTableId(table.id);
    setTableName(table.name);
    setTableCapacity(String(seats.length || table.capacity || 1));
    setTablePosition(table.position || 'center');
    setSeatingMode(hasTwoSides ? 'both' : 'one');
    setShowForm(true);
  };

  // Distribución de los puestos alrededor de una mesa.
  const getSeatConfiguration = (capacity, position, mode) => {
    const result = [];

    if (mode === 'both') {
      const leftCount = Math.ceil(capacity / 2);
      const rightCount = capacity - leftCount;

      for (let i = 1; i <= leftCount; i++) {
        result.push({
          side: 'left',
          seatNumber: i,
        });
      }

      for (let i = 1; i <= rightCount; i++) {
        result.push({
          side: 'right',
          seatNumber: i,
        });
      }
    } else {
      const side = position === 'left' ? 'right' : 'left';

      for (let i = 1; i <= capacity; i++) {
        result.push({
          side,
          seatNumber: i,
        });
      }
    }

    return result;
  };

  // Guardar una mesa nueva o los cambios de una mesa existente.
  const saveTable = () => {
    if (!isAdmin) {
      return;
    }

    const cleanName = tableName.trim();
    const capacity = Number.parseInt(tableCapacity, 10);

    if (!cleanName) {
      Alert.alert(
        'Falta el nombre',
        'Introduce un nombre para la mesa.'
      );
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 50) {
      Alert.alert(
        'Capacidad no válida',
        'La capacidad debe ser un número entre 1 y 50.'
      );
      return;
    }

    const duplicatedName = tables.some(
      (table) =>
        table.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        String(table.id) !== String(editingTableId)
    );

    if (duplicatedName) {
      Alert.alert(
        'Nombre duplicado',
        'Ya existe una mesa con ese nombre.'
      );
      return;
    }

    const existingTable = tables.find(
      (table) => String(table.id) === String(editingTableId)
    );

    const existingSeats = existingTable
      ? getTableWorkstations(existingTable.id)
      : [];

    // Si se reduce la capacidad, comprobar que los puestos eliminados
    // estén libres y no tengan reservas asociadas.
    if (capacity < existingSeats.length) {
      const seatsToRemove = [...existingSeats]
        .sort((a, b) => (b.seatNumber || 0) - (a.seatNumber || 0))
        .slice(0, existingSeats.length - capacity);

      const unsafeSeats = seatsToRemove.filter((seat) => {
        const hasReservation = reservations.some(
          (reservation) =>
            String(reservation.workstationId) === String(seat.id)
        );

        return seat.status !== 'Libre' || hasReservation;
      });

      if (unsafeSeats.length > 0) {
        Alert.alert(
          'No se puede reducir la capacidad',
          'Algunos puestos que habría que eliminar están ocupados, averiados o tienen reservas asociadas. Libéralos o gestiona sus reservas antes de reducir la mesa.'
        );
        return;
      }
    }

    const tableId = editingTableId || `mesa-${Date.now()}`;

    const table = {
      id: tableId,
      laboratoryId: existingTable?.laboratoryId || laboratory?.id || 'lab-1',
      name: cleanName,
      orientation: 'vertical',
      position: tablePosition,
      seatingSides:
        seatingMode === 'both'
          ? ['left', 'right']
          : [tablePosition === 'left' ? 'right' : 'left'],
      capacity,
    };

    const configuration = getSeatConfiguration(
      capacity,
      tablePosition,
      seatingMode
    );

    const updatedTableWorkstations = configuration.map((seat, index) => {
      const previousSeat = existingSeats[index];
      const workstationId =
        previousSeat?.id || `puesto-${Date.now()}-${index}`;

      return {
        ...(previousSeat || {}),
        id: workstationId,
        name: previousSeat?.name || `Puesto ${index + 1}`,
        laboratoryId: table.laboratoryId,
        tableId,
        side: seat.side,
        seatNumber: seat.seatNumber,
        status: previousSeat?.status || 'Libre',
      };
    });

    const otherWorkstations = workstations.filter(
      (item) => String(item.tableId) !== String(tableId)
    );

    const updatedWorkstations = [
      ...otherWorkstations,
      ...updatedTableWorkstations,
    ];

    const updatedTables = existingTable
      ? tables.map((item) =>
          String(item.id) === String(tableId) ? table : item
        )
      : [...tables, table];

    updateData('tables', updatedTables);
    updateData('workstations', updatedWorkstations);

    setSelectedId(null);
    setShowIncidentForm(false);
    setIncidentDescription('');
    setShowForm(false);
    setEditingTableId(null);

    Alert.alert(
      'Mesa guardada',
      existingTable
        ? 'La configuración de la mesa se ha actualizado.'
        : 'La nueva mesa se ha añadido al laboratorio.'
    );
  };

  // Eliminar una mesa si ninguno de sus puestos está ocupado,
  // averiado o tiene reservas asociadas.
  const deleteTable = (table) => {
    if (!isAdmin) {
      return;
    }

    const seats = getTableWorkstations(table.id);

    const hasUnavailableSeats = seats.some(
      (seat) => seat.status !== 'Libre'
    );

    const hasReservations = seats.some((seat) =>
      reservations.some(
        (reservation) =>
          String(reservation.workstationId) === String(seat.id)
      )
    );

    if (hasUnavailableSeats || hasReservations) {
      Alert.alert(
        'No se puede eliminar',
        'Esta mesa tiene puestos ocupados, averiados o con reservas asociadas. No se puede eliminar hasta resolver esas situaciones.'
      );
      return;
    }

    Alert.alert(
      'Eliminar mesa',
      `¿Quieres eliminar "${table.name}" y todos sus puestos?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            const updatedTables = tables.filter(
              (item) => String(item.id) !== String(table.id)
            );

            const updatedWorkstations = workstations.filter(
              (item) => String(item.tableId) !== String(table.id)
            );

            updateData('tables', updatedTables);
            updateData('workstations', updatedWorkstations);

            if (
              selectedWorkstation &&
              String(selectedWorkstation.tableId) === String(table.id)
            ) {
              setSelectedId(null);
              setShowIncidentForm(false);
              setIncidentDescription('');
            }
          },
        },
      ]
    );
  };

  // Representar un puesto individual.
  const renderSeat = (workstation) => {
    const isSelected =
      String(selectedId) === String(workstation.id);

    const seatColor =
      STATUS_COLORS[workstation.status] || '#64748B';

    return (
      <TouchableOpacity
        key={workstation.id}
        style={[
          styles.seat,
          { backgroundColor: seatColor },
          isSelected && styles.selectedSeat,
        ]}
        onPress={() => {
          setSelectedId(workstation.id);
          setShowIncidentForm(false);
          setIncidentDescription('');
        }}
        activeOpacity={0.75}
      >
        <Text style={styles.seatNumber}>
          {workstation.seatNumber || workstation.id}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderSeatColumn = (seats) => (
    <View style={styles.seatColumn}>
      {seats.map(renderSeat)}
    </View>
  );

  // Representar una mesa y sus puestos.
  const renderTable = (table) => {
    const seats = getTableWorkstations(table.id);

    const leftSeats = seats.filter(
      (item) => item.side === 'left'
    );

    const rightSeats = seats.filter(
      (item) => item.side === 'right'
    );

    const hasTwoSides = table.seatingSides?.length === 2;

    return (
      <View key={table.id} style={styles.tableColumn}>
        <Text style={styles.tableTitle}>
          {table.name}
        </Text>

        <View style={styles.tableActions}>
          {isAdmin && (
            <>
              <TouchableOpacity
                style={styles.smallAction}
                onPress={() => openEditTableForm(table)}
              >
                <Text style={styles.smallActionText}>
                  Editar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.smallAction, styles.deleteAction]}
                onPress={() => deleteTable(table)}
              >
                <Text style={styles.smallActionText}>
                  Eliminar
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <View style={styles.tableArrangement}>
          {hasTwoSides ? (
            <>
              {renderSeatColumn(leftSeats)}

              <View style={styles.tableSurface}>
                <Text style={styles.tableLabel}>MESA</Text>
              </View>

              {renderSeatColumn(rightSeats)}
            </>
          ) : (
            <>
              {table.position === 'right' && renderSeatColumn(leftSeats)}

              <View style={styles.tableSurface}>
                <Text style={styles.tableLabel}>MESA</Text>
              </View>

              {table.position !== 'right' &&
                renderSeatColumn(
                  rightSeats.length > 0 ? rightSeats : leftSeats
                )}
            </>
          )}
        </View>

        <Text style={styles.capacityText}>
          {seats.length} puestos
        </Text>
      </View>
    );
  };

  const renderPositionOption = (value, label) => (
    <TouchableOpacity
      key={value}
      style={[
        styles.optionButton,
        tablePosition === value && styles.optionSelected,
      ]}
      onPress={() => setTablePosition(value)}
    >
      <Text
        style={[
          styles.optionText,
          tablePosition === value && styles.optionSelectedText,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* CABECERA */}
      <View style={styles.header}>
        <Text style={styles.title}>
          Puestos de trabajo
        </Text>

        <Text style={styles.subtitle}>
          {laboratory?.name || 'Laboratorio'}
        </Text>

        <Text style={styles.description}>
          Selecciona un puesto en el plano para consultar su estado.
        </Text>
      </View>

      {/* RESUMEN DE PUESTOS */}
      <View style={styles.summary}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>{counts.total}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNumber, { color: '#16A34A' }]}>
            {counts.free}
          </Text>
          <Text style={styles.summaryLabel}>Libres</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNumber, { color: '#E58B2A' }]}>
            {counts.occupied}
          </Text>
          <Text style={styles.summaryLabel}>Ocupados</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNumber, { color: '#DC2626' }]}>
            {counts.broken}
          </Text>
          <Text style={styles.summaryLabel}>Averiados</Text>
        </View>
      </View>

      {/* LEYENDA */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Estados</Text>

        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: '#16A34A' }]} />
          <Text style={styles.legendText}>Libre</Text>

          <View style={[styles.legendDot, { backgroundColor: '#E58B2A' }]} />
          <Text style={styles.legendText}>Ocupado</Text>

          <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
          <Text style={styles.legendText}>Averiado</Text>
        </View>
      </View>

      {/* PLANO DEL LABORATORIO */}
      <View style={styles.planHeader}>
        <Text style={styles.planTitle}>
          Plano del laboratorio
        </Text>

        {isAdmin && (
          <TouchableOpacity
            style={styles.addButton}
            onPress={openNewTableForm}
          >
            <Text style={styles.addButtonText}>
              + Añadir mesa
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* FORMULARIO DE MESAS */}
      {showForm && isAdmin && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>
            {editingTableId ? 'Editar mesa' : 'Nueva mesa'}
          </Text>

          <Text style={styles.inputLabel}>
            Nombre de la mesa
          </Text>

          <TextInput
            style={styles.input}
            value={tableName}
            onChangeText={setTableName}
            placeholder="Ej. Mesa de electrónica"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.inputLabel}>
            Número de puestos
          </Text>

          <TextInput
            style={styles.input}
            value={tableCapacity}
            onChangeText={setTableCapacity}
            keyboardType="number-pad"
            placeholder="Ej. 5"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.inputLabel}>
            Posición de la mesa
          </Text>

          <View style={styles.optionsRow}>
            {renderPositionOption('left', 'Izquierda')}
            {renderPositionOption('center', 'Centro')}
            {renderPositionOption('right', 'Derecha')}
          </View>

          <Text style={styles.inputLabel}>
            Distribución de los puestos
          </Text>

          <View style={styles.optionsRow}>
            <TouchableOpacity
              style={[
                styles.optionButton,
                seatingMode === 'one' && styles.optionSelected,
              ]}
              onPress={() => setSeatingMode('one')}
            >
              <Text
                style={[
                  styles.optionText,
                  seatingMode === 'one' && styles.optionSelectedText,
                ]}
              >
                Un lado
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton,
                seatingMode === 'both' && styles.optionSelected,
              ]}
              onPress={() => setSeatingMode('both')}
            >
              <Text
                style={[
                  styles.optionText,
                  seatingMode === 'both' && styles.optionSelectedText,
                ]}
              >
                Ambos lados
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formButtons}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                setShowForm(false);
                setEditingTableId(null);
              }}
            >
              <Text style={styles.cancelButtonText}>
                Cancelar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={saveTable}
            >
              <Text style={styles.saveButtonText}>
                Guardar mesa
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* PLANO */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        contentContainerStyle={styles.planScroll}
      >
        <View style={styles.room}>
          <Text style={styles.wallLabel}>
            PARED IZQUIERDA
          </Text>

          <View style={styles.tablesRow}>
            {tables.map(renderTable)}
          </View>

          <Text style={styles.wallLabel}>
            PARED DERECHA
          </Text>
        </View>
      </ScrollView>

      {tables.length === 0 && (
        <Text style={styles.emptyText}>
          Todavía no hay mesas configuradas.
        </Text>
      )}

      {/* DETALLE DEL PUESTO SELECCIONADO */}
      {selectedWorkstation && (
        <View style={styles.detailCard}>
          <Text style={styles.detailTitle}>
            Puesto seleccionado
          </Text>

          <Text style={styles.detailName}>
            {selectedWorkstation.name}
          </Text>

          <Text style={styles.detailText}>
            Mesa:{' '}
            {tables.find(
              (table) =>
                String(table.id) === String(selectedWorkstation.tableId)
            )?.name || 'Sin asignar'}
          </Text>

          {/* ESTADO ACTUAL */}
          <View style={styles.statusLine}>
            <View
              style={[
                styles.legendDot,
                {
                  backgroundColor:
                    STATUS_COLORS[selectedWorkstation.status] || '#64748B',
                },
              ]}
            />

            <Text style={styles.detailStatus}>
              Estado: {selectedWorkstation.status}
            </Text>
          </View>

          {/* FORMULARIO DE INCIDENCIAS */}
          <View style={styles.incidentSection}>
            <Text style={styles.actionTitle}>
              ¿Has detectado algún problema?
            </Text>

            {!showIncidentForm ? (
              <TouchableOpacity
                style={styles.reportButton}
                onPress={() => setShowIncidentForm(true)}
              >
                <Text style={styles.reportButtonText}>
                  ⚠️ Notificar avería
                </Text>
              </TouchableOpacity>
            ) : (
              <>
                <TextInput
                  style={[styles.input, styles.incidentInput]}
                  value={incidentDescription}
                  onChangeText={setIncidentDescription}
                  placeholder="Describe el problema detectado..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />

                <View style={styles.formButtons}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => {
                      setShowIncidentForm(false);
                      setIncidentDescription('');
                    }}
                  >
                    <Text style={styles.cancelButtonText}>
                      Cancelar
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.reportButton}
                    onPress={reportIncident}
                  >
                    <Text style={styles.reportButtonText}>
                      Enviar incidencia
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>

          {/* CAMBIO DE ESTADO: SOLO ADMINISTRADOR */}
          {isAdmin ? (
            <>
              <Text style={styles.actionTitle}>
                Cambiar estado del puesto
              </Text>

              <View style={styles.statusButtons}>
                {['Libre', 'Ocupado', 'Averiado'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusButton,
                      { backgroundColor: STATUS_COLORS[status] },
                      selectedWorkstation.status === status &&
                        styles.activeStatusButton,
                    ]}
                    onPress={() => changeStatus(status)}
                  >
                    <Text style={styles.statusButtonText}>
                      {status}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            <Text style={styles.readOnlyText}>
              Solo el administrador puede modificar el estado.
            </Text>
          )}
        </View>
      )}

      <Text style={styles.footer}>
        Sistema de gestión del Laboratorio de Electrónica
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FB',
  },

  header: {
    backgroundColor: '#17365D',
    padding: 22,
    margin: 15,
    borderRadius: 14,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#F2B36D',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 7,
  },

  description: {
    color: '#D5E2F2',
    fontSize: 13,
    marginTop: 8,
  },

  summary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    gap: 8,
  },

  summaryCard: {
    width: '23%',
    minWidth: 70,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    elevation: 2,
  },

  summaryNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#17365D',
  },

  summaryLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },

  legend: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    marginBottom: 8,
    padding: 14,
    borderRadius: 10,
  },

  legendTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#17365D',
    marginBottom: 10,
  },

  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },

  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },

  legendText: {
    fontSize: 12,
    color: '#475569',
    marginRight: 8,
  },

  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 15,
    marginTop: 10,
    marginBottom: 12,
    gap: 8,
  },

  planTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#17365D',
  },

  addButton: {
    backgroundColor: '#17365D',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },

  formCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 15,
    marginBottom: 15,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },

  formTitle: {
    color: '#17365D',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  inputLabel: {
    color: '#334155',
    fontWeight: 'bold',
    fontSize: 13,
    marginTop: 10,
    marginBottom: 6,
  },

  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#17365D',
  },

  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  optionButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  optionSelected: {
    backgroundColor: '#17365D',
    borderColor: '#17365D',
  },

  optionText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: 'bold',
  },

  optionSelectedText: {
    color: '#FFFFFF',
  },

  formButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },

  cancelButton: {
    backgroundColor: '#E2E8F0',
    padding: 12,
    borderRadius: 8,
  },

  cancelButtonText: {
    color: '#334155',
    fontWeight: 'bold',
  },

  saveButton: {
    backgroundColor: '#16A34A',
    padding: 12,
    borderRadius: 8,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  planScroll: {
    paddingHorizontal: 15,
    paddingBottom: 10,
  },

  room: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    minWidth: 350,
  },

  wallLabel: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: 'bold',
    marginVertical: 5,
  },

  tablesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
    minHeight: 270,
  },

  tableColumn: {
    width: 145,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tableTitle: {
    color: '#17365D',
    fontWeight: 'bold',
    fontSize: 11,
    textAlign: 'center',
    minHeight: 28,
  },

  tableActions: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 6,
  },

  smallAction: {
    backgroundColor: '#17365D',
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 5,
  },

  deleteAction: {
    backgroundColor: '#DC2626',
  },

  smallActionText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: 'bold',
  },

  tableArrangement: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },

  tableSurface: {
    width: 30,
    flex: 1,
    minHeight: 220,
    backgroundColor: '#B8C6D9',
    borderWidth: 1,
    borderColor: '#8295AE',
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tableLabel: {
    color: '#17365D',
    fontWeight: 'bold',
    fontSize: 9,
    transform: [{ rotate: '90deg' }],
  },

  seatColumn: {
    justifyContent: 'space-evenly',
    alignItems: 'center',
    gap: 5,
  },

  seat: {
    width: 27,
    height: 27,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },

  selectedSeat: {
    borderWidth: 3,
    borderColor: '#17365D',
    transform: [{ scale: 1.12 }],
  },

  seatNumber: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },

  capacityText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 8,
  },

  emptyText: {
    color: '#64748B',
    textAlign: 'center',
    margin: 20,
  },

  detailCard: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    padding: 18,
    borderRadius: 12,
    elevation: 2,
  },

  detailTitle: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: 'bold',
  },

  detailName: {
    fontSize: 22,
    color: '#17365D',
    fontWeight: 'bold',
    marginTop: 7,
  },

  detailText: {
    color: '#64748B',
    marginTop: 8,
  },

  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },

  detailStatus: {
    color: '#17365D',
    fontWeight: 'bold',
  },

  actionTitle: {
    color: '#17365D',
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },

  statusButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  statusButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },

  activeStatusButton: {
    borderWidth: 3,
    borderColor: '#17365D',
  },

  statusButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },

  readOnlyText: {
    color: '#64748B',
    marginTop: 15,
    fontSize: 12,
  },

  incidentSection: {
    marginTop: 18,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },

  incidentInput: {
    minHeight: 90,
    marginTop: 8,
    marginBottom: 10,
  },

  reportButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },

  reportButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },

  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    marginVertical: 25,
    fontSize: 11,
  },
});
