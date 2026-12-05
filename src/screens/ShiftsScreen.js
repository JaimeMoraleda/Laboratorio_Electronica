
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

const DAYS = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
];

const emptyForm = {
  subject: '',
  professor: '',
  group: '',
  day: 'Lunes',
  start: '09:00',
  end: '11:00',
};

const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export default function ShiftsScreen() {
  const { data, updateData, currentUser } = useApp();

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const isAdmin = currentUser?.role === 'Administrador';

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const saveShift = () => {
    const { subject, professor, group, day, start, end } = form;

    if (
      !subject.trim() ||
      !professor.trim() ||
      !group.trim() ||
      !start.trim() ||
      !end.trim()
    ) {
      Alert.alert('Datos incompletos', 'Rellena todos los campos.');
      return;
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!timePattern.test(start) || !timePattern.test(end)) {
      Alert.alert(
        'Horario incorrecto',
        'Introduce las horas en formato HH:MM, por ejemplo 09:00.'
      );
      return;
    }

    const startMinutes = timeToMinutes(start);
    const endMinutes = timeToMinutes(end);

    if (startMinutes >= endMinutes) {
      Alert.alert(
        'Horario incorrecto',
        'La hora de finalización debe ser posterior a la de inicio.'
      );
      return;
    }

    const hasOverlap = data.shifts.some((shift) => {
      if (shift.id === editingId || shift.day !== day) {
        return false;
      }

      const existingStart = timeToMinutes(shift.start);
      const existingEnd = timeToMinutes(shift.end);

      return (
        startMinutes < existingEnd &&
        endMinutes > existingStart
      );
    });

    if (hasOverlap) {
      Alert.alert(
        'Solapamiento detectado',
        'Ya existe un turno en ese día y horario. Elige otra franja.'
      );
      return;
    }

    if (editingId) {
      const updatedShifts = data.shifts.map((shift) =>
        shift.id === editingId
          ? {
              ...form,
              subject: subject.trim(),
              professor: professor.trim(),
              group: group.trim(),
              id: editingId,
            }
          : shift
      );

      updateData('shifts', updatedShifts);

      Alert.alert('Correcto', 'El turno se ha actualizado.');
    } else {
      const newShift = {
        ...form,
        subject: subject.trim(),
        professor: professor.trim(),
        group: group.trim(),
        id: Date.now().toString(),
      };

      updateData('shifts', [...data.shifts, newShift]);

      Alert.alert('Correcto', 'El turno se ha creado.');
    }

    resetForm();
  };

  const editShift = (shift) => {
    setForm({
      subject: shift.subject,
      professor: shift.professor,
      group: shift.group,
      day: shift.day,
      start: shift.start,
      end: shift.end,
    });

    setEditingId(shift.id);
  };

  const deleteShift = (id) => {
    Alert.alert(
      'Eliminar turno',
      '¿Estás seguro de que quieres eliminar este turno?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            updateData(
              'shifts',
              data.shifts.filter((shift) => shift.id !== id)
            );

            if (editingId === id) {
              resetForm();
            }
          },
        },
      ]
    );
  };

  const sortedShifts = [...data.shifts].sort((a, b) => {
    const dayDifference =
      DAYS.indexOf(a.day) - DAYS.indexOf(b.day);

    if (dayDifference !== 0) {
      return dayDifference;
    }

    return timeToMinutes(a.start) - timeToMinutes(b.start);
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Gestión de turnos
        </Text>

        <Text style={styles.headerSubtitle}>
          Horarios de profesores y asignaturas
        </Text>
      </View>

      <View style={styles.summary}>
        <Text style={styles.summaryNumber}>
          {data.shifts.length}
        </Text>

        <Text style={styles.summaryLabel}>
          Turnos registrados
        </Text>
      </View>

      {isAdmin && (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            {editingId ? 'Editar turno' : 'Crear nuevo turno'}
          </Text>

          <Text style={styles.label}>Asignatura</Text>

          <TextInput
            style={styles.input}
            placeholder="Ej. Electrónica Digital"
            value={form.subject}
            onChangeText={(value) => updateField('subject', value)}
          />

          <Text style={styles.label}>Profesor</Text>

          <TextInput
            style={styles.input}
            placeholder="Nombre del profesor"
            value={form.professor}
            onChangeText={(value) => updateField('professor', value)}
          />

          <Text style={styles.label}>Grupo</Text>

          <TextInput
            style={styles.input}
            placeholder="Ej. Grupo A"
            value={form.group}
            onChangeText={(value) => updateField('group', value)}
          />

          <Text style={styles.label}>Día de la semana</Text>

          <View style={styles.daysContainer}>
            {DAYS.map((day) => (
              <TouchableOpacity
                key={day}
                style={[
                  styles.dayButton,
                  form.day === day && styles.selectedDay,
                ]}
                onPress={() => updateField('day', day)}
              >
                <Text
                  style={[
                    styles.dayText,
                    form.day === day && styles.selectedDayText,
                  ]}
                >
                  {day.substring(0, 3)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Hora de inicio (HH:MM)</Text>

          <TextInput
            style={styles.input}
            placeholder="09:00"
            value={form.start}
            onChangeText={(value) => updateField('start', value)}
            maxLength={5}
            keyboardType="numbers-and-punctuation"
          />

          <Text style={styles.label}>Hora de finalización (HH:MM)</Text>

          <TextInput
            style={styles.input}
            placeholder="11:00"
            value={form.end}
            onChangeText={(value) => updateField('end', value)}
            maxLength={5}
            keyboardType="numbers-and-punctuation"
          />

          <TouchableOpacity
            style={styles.saveButton}
            onPress={saveShift}
          >
            <Text style={styles.saveButtonText}>
              {editingId ? 'Guardar cambios' : 'Crear turno'}
            </Text>
          </TouchableOpacity>

          {editingId && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={resetForm}
            >
              <Text style={styles.cancelButtonText}>
                Cancelar edición
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <Text style={styles.listTitle}>
        Horario semanal
      </Text>

      {DAYS.map((day) => {
        const dayShifts = sortedShifts.filter(
          (shift) => shift.day === day
        );

        return (
          <View key={day} style={styles.daySection}>
            <Text style={styles.dayHeading}>{day}</Text>

            {dayShifts.length === 0 ? (
              <Text style={styles.emptyText}>
                No hay turnos programados.
              </Text>
            ) : (
              dayShifts.map((shift) => (
                <View key={shift.id} style={styles.shiftCard}>
                  <View style={styles.shiftTime}>
                    <Text style={styles.timeText}>
                      {shift.start}
                    </Text>

                    <Text style={styles.timeSeparator}>-</Text>

                    <Text style={styles.timeText}>
                      {shift.end}
                    </Text>
                  </View>

                  <Text style={styles.subject}>
                    {shift.subject}
                  </Text>

                  <Text style={styles.detail}>
                    Profesor: {shift.professor}
                  </Text>

                  <Text style={styles.detail}>
                    Grupo: {shift.group}
                  </Text>

                  {isAdmin && (
                    <View style={styles.actions}>
                      <TouchableOpacity
                        style={styles.editButton}
                        onPress={() => editShift(shift)}
                      >
                        <Text style={styles.actionText}>
                          Editar
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => deleteShift(shift.id)}
                      >
                        <Text style={styles.actionText}>
                          Eliminar
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        );
      })}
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
    fontSize: 23,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#D5E2F2',
    marginTop: 6,
  },
  summary: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  summaryNumber: {
    color: '#E58B2A',
    fontSize: 30,
    fontWeight: 'bold',
  },
  summaryLabel: {
    color: '#64748B',
    marginTop: 3,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 12,
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 19,
    color: '#17365D',
    fontWeight: 'bold',
    marginBottom: 12,
  },
  label: {
    color: '#334155',
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D8E0EA',
    borderRadius: 8,
    padding: 12,
    color: '#263B55',
    backgroundColor: '#FFFFFF',
  },
  daysContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  dayButton: {
    flex: 1,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: '#D8E0EA',
    borderRadius: 7,
    alignItems: 'center',
  },
  selectedDay: {
    backgroundColor: '#17365D',
    borderColor: '#17365D',
  },
  dayText: {
    color: '#334155',
    fontWeight: '600',
  },
  selectedDayText: {
    color: '#FFFFFF',
  },
  saveButton: {
    backgroundColor: '#E58B2A',
    padding: 15,
    borderRadius: 9,
    marginTop: 22,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cancelButton: {
    padding: 12,
    marginTop: 7,
  },
  cancelButtonText: {
    textAlign: 'center',
    color: '#64748B',
  },
  listTitle: {
    color: '#17365D',
    fontWeight: 'bold',
    fontSize: 20,
    marginBottom: 15,
  },
  daySection: {
    marginBottom: 18,
  },
  dayHeading: {
    color: '#17365D',
    fontWeight: 'bold',
    fontSize: 17,
    marginBottom: 9,
  },
  emptyText: {
    color: '#94A3B8',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 9,
  },
  shiftCard: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 11,
    marginBottom: 9,
    borderLeftWidth: 4,
    borderLeftColor: '#E58B2A',
  },
  shiftTime: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  timeText: {
    color: '#E58B2A',
    fontWeight: 'bold',
  },
  timeSeparator: {
    color: '#64748B',
    marginHorizontal: 7,
  },
  subject: {
    color: '#17365D',
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 5,
  },
  detail: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 3,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 13,
  },
  editButton: {
    backgroundColor: '#17365D',
    padding: 10,
    borderRadius: 7,
    flex: 1,
  },
  deleteButton: {
    backgroundColor: '#C0392B',
    padding: 10,
    borderRadius: 7,
    flex: 1,
  },
  actionText: {
    textAlign: 'center',
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
