
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';

import { useApp } from '../context/AppContext';

const OPENING_HOUR = 8;
const CLOSING_HOUR = 20;

const DAYS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

const getToday = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);

  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

const getDayName = (dateString) => {
  const [year, month, day] = dateString.split('-').map(Number);

  return DAYS[new Date(year, month - 1, day).getDay()];
};

const getMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);

  return hours * 60 + minutes;
};

const getHours = () => {
  const hours = [];

  for (
    let hour = OPENING_HOUR;
    hour < CLOSING_HOUR;
    hour++
  ) {
    hours.push({
      start: `${String(hour).padStart(2, '0')}:00`,
      end: `${String(hour + 1).padStart(2, '0')}:00`,
    });
  }

  return hours;
};

export default function ReservationsScreen() {
  const { data, updateData, currentUser } = useApp();

  const [selectedDate, setSelectedDate] = useState(getToday());
  const [selectedSlot, setSelectedSlot] = useState(null);

  const isAdmin = currentUser?.role === 'Administrador';
  const isStudent = currentUser?.role === 'Alumno';

  const reservations = data.reservations || [];
  const shifts = data.shifts || [];
  const workstations = data.workstations || [];

 // Solo se pueden reservar puestos cuyo estado general sea Libre.
  const activeWorkstations = workstations.filter(
    (workstation) => workstation.status === 'Libre'
  );

  const capacity = activeWorkstations.length;

  // Día correspondiente a la fecha seleccionada.
  const dayName = isValidDate(selectedDate)
    ? getDayName(selectedDate)
    : null;

  // Comprueba si existe una clase durante esa franja.
  const hasClass = (slot) => {
    return shifts.some((shift) => {
      if (shift.day !== dayName) {
        return false;
      }

      return (
        getMinutes(slot.start) < getMinutes(shift.end) &&
        getMinutes(slot.end) > getMinutes(shift.start)
      );
    });
  };

  // Obtiene las reservas que coinciden total o parcialmente
  // con la franja horaria seleccionada.
  const getReservationsForSlot = (slot) => {
    return reservations.filter((reservation) => {
      if (reservation.date !== selectedDate) {
        return false;
      }

      return (
        getMinutes(slot.start) < getMinutes(reservation.end) &&
        getMinutes(slot.end) > getMinutes(reservation.start)
      );
    });
  };

  // Devuelve los puestos libres para esa fecha y franja.
  const getAvailableWorkstations = (slot) => {
    const slotReservations = getReservationsForSlot(slot);

    const reservedIds = slotReservations.map(
      (reservation) => String(reservation.workstationId)
    );

    return activeWorkstations.filter(
      (workstation) =>
        !reservedIds.includes(String(workstation.id))
    );
  };

  // Calcula todas las franjas disponibles.
  const availableSlots = getHours().map((slot) => {
    const classExists = hasClass(slot);

    const now = new Date();

    const currentMinutes =
      now.getHours() * 60 + now.getMinutes();

    const isPast =
      selectedDate === getToday() &&
      getMinutes(slot.start) <= currentMinutes;

    const slotReservations = getReservationsForSlot(slot);

    const freeWorkstations =
      classExists || isPast
        ? []
        : getAvailableWorkstations(slot);

    return {
      ...slot,
      classExists,
      isPast,
      reservations: slotReservations,
      freeWorkstations,
      available:
        !classExists &&
        !isPast &&
        freeWorkstations.length > 0,
    };
  });

  // Obtiene la franja seleccionada.
  const selectedSlotData = availableSlots.find(
    (slot) => slot.start === selectedSlot
  );

  // Crear una reserva.
  const makeReservation = () => {
    if (!isStudent) {
      Alert.alert(
        'Acceso restringido',
        'Solo los alumnos pueden crear reservas.'
      );

      return;
    }

    if (!isValidDate(selectedDate)) {
      Alert.alert(
        'Fecha incorrecta',
        'Introduce una fecha válida con formato AAAA-MM-DD.'
      );

      return;
    }

    if (selectedDate < getToday()) {
      Alert.alert(
        'Fecha incorrecta',
        'No puedes reservar fechas anteriores a hoy.'
      );

      return;
    }

    if (!selectedSlotData || !selectedSlotData.available) {
      Alert.alert(
        'Reserva no disponible',
        'Selecciona una franja horaria disponible.'
      );

      return;
    }

    // Impedir que el alumno tenga dos reservas que se solapen.
    const alreadyReserved = reservations.some((reservation) => {
      if (
        reservation.date !== selectedDate ||
        reservation.userName !== currentUser.name
      ) {
        return false;
      }

      return (
        getMinutes(selectedSlotData.start) < getMinutes(reservation.end) &&
        getMinutes(selectedSlotData.end) > getMinutes(reservation.start)
      );
    });

    if (alreadyReserved) {
      Alert.alert(
        'Reserva duplicada',
        'Ya tienes una reserva para esta fecha y franja horaria.'
      );

      return;
    }

    // Volver a comprobar los puestos disponibles.
    const workstation = getAvailableWorkstations(
      selectedSlotData
    )[0];

    if (!workstation) {
      Alert.alert(
        'Aforo completo',
        'No quedan puestos disponibles en esta franja.'
      );

      return;
    }

    const workstationStillAvailable = activeWorkstations.some(
      (item) => String(item.id) === String(workstation.id)
    );
    
    if (!workstationStillAvailable) {
      Alert.alert(
        'Puesto no disponible',
        'El puesto seleccionado ya no está disponible.'
      );

      return;
    }

    const newReservation = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      userName: currentUser.name,
      userRole: currentUser.role,
      date: selectedDate,
      day: dayName,
      start: selectedSlotData.start,
      end: selectedSlotData.end,
      workstationId: workstation.id,
      workstationName: workstation.name,
    };

    updateData('reservations', [
      ...reservations,
      newReservation,
    ]);

    setSelectedSlot(null);

    Alert.alert(
      'Reserva confirmada',
      `Has reservado ${workstation.name} el ${selectedDate}, de ${newReservation.start} a ${newReservation.end}.`
    );
  };

  // Cancelar una reserva.
  const cancelReservation = (reservation) => {
    const canCancel =
      isAdmin ||
      (
        isStudent &&
        reservation.userName === currentUser?.name
      );

    if (!canCancel) {
      Alert.alert(
        'Acceso restringido',
        'Solo puedes cancelar tus propias reservas.'
      );

      return;
    }

    Alert.alert(
      'Cancelar reserva',
      `¿Quieres cancelar la reserva de ${reservation.workstationName}?`,
      [
        {
          text: 'Volver',
          style: 'cancel',
        },
        {
          text: 'Cancelar reserva',
          style: 'destructive',

          onPress: () => {
            updateData(
              'reservations',
              reservations.filter(
                (item) => item.id !== reservation.id
              )
            );

            if (
              selectedDate === reservation.date &&
              selectedSlot === reservation.start
            ) {
              setSelectedSlot(null);
            }
          },
        },
      ]
    );
  };

  // Reservas visibles para el usuario.
  const visibleReservations = reservations
    .filter((reservation) => {
      return (
        isAdmin ||
        reservation.userName === currentUser?.name
      );
    })
    .sort((a, b) => {
      return (
        a.date.localeCompare(b.date) ||
        a.start.localeCompare(b.start)
      );
    });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* CABECERA */}

      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Acceso libre al laboratorio
        </Text>

        <Text style={styles.headerSubtitle}>
          Consulta la disponibilidad y reserva tu puesto
        </Text>
      </View>

      {/* AFORO */}

      <View style={styles.capacityCard}>
        <Text style={styles.capacityNumber}>
          {capacity}
        </Text>

        <Text style={styles.capacityLabel}>
          Puestos operativos disponibles para reservar
        </Text>
      </View>

      {/* SELECCIÓN DE FECHA */}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          1. Selecciona una fecha
        </Text>

        <Text style={styles.label}>
          Fecha (AAAA-MM-DD)
        </Text>

        <TextInput
          style={styles.input}
          value={selectedDate}
          onChangeText={(value) => {
            setSelectedDate(value);
            setSelectedSlot(null);
          }}
          placeholder="2026-12-03"
          maxLength={10}
        />

        {isValidDate(selectedDate) && (
          <Text style={styles.dateInfo}>
            {dayName}
          </Text>
        )}
      </View>

      {/* FRANJAS HORARIAS */}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          2. Franjas disponibles
        </Text>

        <Text style={styles.description}>
          Horario de apertura: 08:00 - 20:00.
          Cada reserva tiene una duración de una hora.
        </Text>

        {!isValidDate(selectedDate) ? (
          <Text style={styles.emptyText}>
            Introduce una fecha válida para consultar los horarios.
          </Text>
        ) : selectedDate < getToday() ? (
          <Text style={styles.emptyText}>
            Esta fecha ya ha pasado.
          </Text>
        ) : (
          <View style={styles.slotsContainer}>
            {availableSlots.map((slot) => {
              const isSelected =
                selectedSlot === slot.start;

              let status = 'Disponible';
              let statusColor = '#15803D';

              if (slot.isPast) {
                status = 'Hora pasada';
                statusColor = '#94A3B8';
              } else if (slot.classExists) {
                status = 'Hay clase';
                statusColor = '#DC2626';
              } else if (slot.freeWorkstations.length === 0) {
                status = 'Completo';
                statusColor = '#DC2626';
              }

              return (
                <TouchableOpacity
                  key={slot.start}
                  disabled={!slot.available || !isStudent}
                  onPress={() => setSelectedSlot(slot.start)}
                  style={[
                    styles.slot,
                    !slot.available && styles.unavailableSlot,
                    isSelected && styles.selectedSlot,
                  ]}
                >
                  <View style={styles.slotInfo}>
                    <Text
                      style={[
                        styles.slotTime,
                        isSelected && styles.selectedText,
                      ]}
                    >
                      {slot.start} - {slot.end}
                    </Text>

                    <Text
                      style={[
                        styles.slotStatus,
                        { color: statusColor },
                        isSelected && styles.selectedText,
                      ]}
                    >
                      {status}
                    </Text>

                    {!slot.classExists && !slot.isPast && (
                      <Text
                        style={[
                          styles.slotCapacity,
                          isSelected && styles.selectedText,
                        ]}
                      >
                        {slot.freeWorkstations.length} puestos libres
                      </Text>
                    )}
                  </View>

                  {isSelected && (
                    <Text style={styles.checkmark}>
                      ✓
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* BOTÓN DE RESERVA */}

        {isStudent && (
          <TouchableOpacity
            style={[
              styles.reserveButton,
              (!selectedSlotData ||
                !selectedSlotData.available) &&
                styles.disabledButton,
            ]}
            disabled={
              !selectedSlotData ||
              !selectedSlotData.available
            }
            onPress={makeReservation}
          >
            <Text style={styles.reserveButtonText}>
              Confirmar reserva
            </Text>
          </TouchableOpacity>
        )}

        {!isStudent && (
          <Text style={styles.infoText}>
            Solo los alumnos pueden realizar reservas.
          </Text>
        )}
      </View>

      {/* LISTADO DE RESERVAS */}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          {isAdmin
            ? 'Todas las reservas'
            : 'Mis reservas'}
        </Text>

        {visibleReservations.length === 0 ? (
          <Text style={styles.emptyText}>
            No hay reservas registradas.
          </Text>
        ) : (
          visibleReservations.map((reservation) => (
            <View
              key={reservation.id}
              style={styles.reservationCard}
            >
              <Text style={styles.reservationTitle}>
                {reservation.workstationName}
              </Text>

              <Text style={styles.reservationDetail}>
                Fecha: {reservation.date}
              </Text>

              <Text style={styles.reservationDetail}>
                Horario: {reservation.start} - {reservation.end}
              </Text>

              <Text style={styles.reservationDetail}>
                Alumno: {reservation.userName}
              </Text>

              {(isAdmin ||
                (
                  isStudent &&
                  reservation.userName === currentUser?.name
                )) && (
                <TouchableOpacity
                  style={styles.cancelReservationButton}
                  onPress={() => cancelReservation(reservation)}
                >
                  <Text style={styles.cancelReservationText}>
                    Cancelar reserva
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FB',
  },

  content: {
    padding: 18,
    paddingBottom: 35,
  },

  header: {
    backgroundColor: '#17365D',
    padding: 22,
    borderRadius: 14,
    marginBottom: 18,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },

  headerSubtitle: {
    color: '#D5E2F2',
    marginTop: 7,
    fontSize: 13,
  },

  capacityCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 18,
  },

  capacityNumber: {
    color: '#E58B2A',
    fontSize: 34,
    fontWeight: 'bold',
  },

  capacityLabel: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 5,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 12,
    marginBottom: 18,
  },

  sectionTitle: {
    color: '#17365D',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 13,
  },

  label: {
    color: '#334155',
    fontWeight: '600',
    marginBottom: 7,
  },

  input: {
    borderWidth: 1,
    borderColor: '#D8E0EA',
    borderRadius: 8,
    padding: 12,
    color: '#263B55',
  },

  dateInfo: {
    color: '#E58B2A',
    fontWeight: 'bold',
    marginTop: 10,
  },

  description: {
    color: '#64748B',
    fontSize: 13,
    marginBottom: 14,
    lineHeight: 20,
  },

  slotsContainer: {
    gap: 9,
  },

  slot: {
    borderWidth: 1,
    borderColor: '#D8E0EA',
    borderRadius: 9,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  unavailableSlot: {
    backgroundColor: '#F1F3F5',
    opacity: 0.8,
  },

  selectedSlot: {
    backgroundColor: '#17365D',
    borderColor: '#17365D',
  },

  slotInfo: {
    flex: 1,
  },

  slotTime: {
    color: '#17365D',
    fontWeight: 'bold',
    fontSize: 15,
  },

  slotStatus: {
    fontWeight: '600',
    marginTop: 5,
    fontSize: 12,
  },

  slotCapacity: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 3,
  },

  selectedText: {
    color: '#FFFFFF',
  },

  checkmark: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
    marginLeft: 10,
  },

  reserveButton: {
    backgroundColor: '#E58B2A',
    padding: 15,
    borderRadius: 9,
    marginTop: 20,
  },

  disabledButton: {
    backgroundColor: '#AAB4C0',
  },

  reserveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },

  infoText: {
    color: '#64748B',
    marginTop: 15,
    textAlign: 'center',
  },

  emptyText: {
    color: '#94A3B8',
    paddingVertical: 12,
  },

  reservationCard: {
    backgroundColor: '#F3F6FB',
    padding: 14,
    borderRadius: 9,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#E58B2A',
  },

  reservationTitle: {
    color: '#17365D',
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 7,
  },

  reservationDetail: {
    color: '#64748B',
    marginTop: 3,
    fontSize: 13,
  },

  cancelReservationButton: {
    backgroundColor: '#C0392B',
    padding: 11,
    borderRadius: 7,
    marginTop: 12,
  },

  cancelReservationText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
