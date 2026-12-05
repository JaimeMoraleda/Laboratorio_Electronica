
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
  Pendiente: '#E58B2A',
  'En revisión': '#2563EB',
  Reparada: '#16A34A',
};

export default function IncidentsScreen() {
  const { data, updateData, currentUser } = useApp();

  const [repairNotes, setRepairNotes] = useState({});

  const incidents = data.incidents || [];
  const workstations = data.workstations || [];

  const isAdmin = currentUser?.role === 'Administrador';

  const counts = useMemo(() => ({
    total: incidents.length,
    pending: incidents.filter(
      (item) => item.status === 'Pendiente'
    ).length,
    reviewing: incidents.filter(
      (item) => item.status === 'En revisión'
    ).length,
    repaired: incidents.filter(
      (item) => item.status === 'Reparada'
    ).length,
  }), [incidents]);

  const sortedIncidents = [...incidents].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  const formatDate = (date) => {
    if (!date) return 'No disponible';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'No disponible';
    }

    return parsedDate.toLocaleString('es-ES', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  };

  const startReview = (incident) => {
    if (!isAdmin) return;

    const updatedIncidents = incidents.map((item) =>
      String(item.id) === String(incident.id)
        ? { ...item, status: 'En revisión' }
        : item
    );

    updateData('incidents', updatedIncidents);
  };

  const completeRepair = (incident) => {
    if (!isAdmin) return;

    const cleanNotes = (repairNotes[incident.id] || '').trim();

    if (!cleanNotes) {
      Alert.alert(
        'Informe obligatorio',
        'Describe qué reparación se ha realizado antes de cerrar la incidencia.'
      );
      return;
    }

    const workstationExists = workstations.some(
      (item) =>
        String(item.id) === String(incident.workstationId)
    );

    if (!workstationExists) {
      Alert.alert(
        'Puesto no encontrado',
        'No se ha encontrado el puesto asociado a esta incidencia. No se puede completar la reparación.'
      );
      return;
    }

    const updatedIncidents = incidents.map((item) =>
      String(item.id) === String(incident.id)
        ? {
            ...item,
            status: 'Reparada',
            repairDescription: cleanNotes,
            repairedBy: currentUser?.name || 'Administrador',
            repairDate: new Date().toISOString(),
          }
        : item
    );

    const updatedWorkstations = workstations.map((item) =>
      String(item.id) === String(incident.workstationId)
        ? { ...item, status: 'Libre' }
        : item
    );

    updateData('incidents', updatedIncidents);
    updateData('workstations', updatedWorkstations);

    setRepairNotes((previous) => ({
      ...previous,
      [incident.id]: '',
    }));

    Alert.alert(
      'Reparación registrada',
      'La incidencia se ha cerrado y el puesto vuelve a estar disponible.'
    );
  };

  const renderIncident = (incident) => {
    const statusColor =
      STATUS_COLORS[incident.status] || '#64748B';

    return (
      <View key={incident.id} style={styles.incidentCard}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderInfo}>
            <Text style={styles.workstationName}>
              {incident.workstationName || 'Puesto sin nombre'}
            </Text>

            <Text style={styles.incidentDate}>
              Registrada: {formatDate(incident.date)}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusColor },
            ]}
          >
            <Text style={styles.statusBadgeText}>
              {incident.status}
            </Text>
          </View>
        </View>

        <View style={styles.separator} />

        <Text style={styles.fieldLabel}>
          Descripción de la avería
        </Text>

        <Text style={styles.description}>
          {incident.description}
        </Text>

        <Text style={styles.reporter}>
          Comunicada por: {incident.reportedBy || 'Usuario'}
          {incident.reportedByRole
            ? ` (${incident.reportedByRole})`
            : ''}
        </Text>

        {incident.status === 'Reparada' && (
          <View style={styles.repairBox}>
            <Text style={styles.repairTitle}>
              Informe de reparación
            </Text>

            <Text style={styles.description}>
              {incident.repairDescription || 'Sin descripción'}
            </Text>

            <Text style={styles.reporter}>
              Reparada por: {incident.repairedBy || 'No indicado'}
            </Text>

            <Text style={styles.reporter}>
              Fecha de reparación: {formatDate(incident.repairDate)}
            </Text>
          </View>
        )}

        {isAdmin && incident.status === 'Pendiente' && (
          <TouchableOpacity
            style={styles.reviewButton}
            onPress={() => startReview(incident)}
          >
            <Text style={styles.actionButtonText}>
              Iniciar revisión
            </Text>
          </TouchableOpacity>
        )}

        {isAdmin && incident.status === 'En revisión' && (
          <View style={styles.repairForm}>
            <Text style={styles.fieldLabel}>
              Informe de reparación
            </Text>

            <TextInput
              style={styles.repairInput}
              value={repairNotes[incident.id] || ''}
              onChangeText={(value) =>
                setRepairNotes((previous) => ({
                  ...previous,
                  [incident.id]: value,
                }))
              }
              placeholder="Describe la reparación realizada..."
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={styles.completeButton}
              onPress={() => completeRepair(incident)}
            >
              <Text style={styles.actionButtonText}>
                Registrar reparación
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.title}>
          Gestión de incidencias
        </Text>

        <Text style={styles.subtitle}>
          Registro y seguimiento de averías del laboratorio
        </Text>
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>
            {counts.total}
          </Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNumber, { color: '#E58B2A' }]}>
            {counts.pending}
          </Text>
          <Text style={styles.summaryLabel}>Pendientes</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNumber, { color: '#2563EB' }]}>
            {counts.reviewing}
          </Text>
          <Text style={styles.summaryLabel}>En revisión</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNumber, { color: '#16A34A' }]}>
            {counts.repaired}
          </Text>
          <Text style={styles.summaryLabel}>Reparadas</Text>
        </View>
      </View>

      {!isAdmin && (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            Puedes consultar las incidencias del laboratorio.
            Solo el administrador puede gestionar las reparaciones.
          </Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>
        Listado de incidencias
      </Text>

      {sortedIncidents.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>✓</Text>
          <Text style={styles.emptyTitle}>
            No hay incidencias registradas
          </Text>
          <Text style={styles.emptyText}>
            Cuando un usuario comunique una avería, aparecerá aquí.
          </Text>
        </View>
      ) : (
        sortedIncidents.map(renderIncident)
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
  content: {
    paddingBottom: 20,
  },
  header: {
    backgroundColor: '#17365D',
    padding: 22,
    margin: 15,
    borderRadius: 14,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  subtitle: {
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
    padding: 10,
    alignItems: 'center',
    elevation: 2,
  },
  summaryNumber: {
    color: '#17365D',
    fontSize: 22,
    fontWeight: 'bold',
  },
  summaryLabel: {
    color: '#64748B',
    fontSize: 10,
    marginTop: 5,
    textAlign: 'center',
  },
  infoBox: {
    backgroundColor: '#DBEAFE',
    marginHorizontal: 15,
    marginTop: 15,
    padding: 13,
    borderRadius: 9,
  },
  infoText: {
    color: '#1E40AF',
    fontSize: 12,
  },
  sectionTitle: {
    color: '#17365D',
    fontSize: 19,
    fontWeight: 'bold',
    marginHorizontal: 15,
    marginTop: 25,
    marginBottom: 12,
  },
  incidentCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 15,
    marginBottom: 13,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardHeaderInfo: {
    flex: 1,
  },
  workstationName: {
    color: '#17365D',
    fontSize: 17,
    fontWeight: 'bold',
  },
  incidentDate: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 5,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },
  statusBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  separator: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 13,
  },
  fieldLabel: {
    color: '#17365D',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  description: {
    color: '#475569',
    fontSize: 13,
    lineHeight: 19,
  },
  reporter: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 9,
  },
  reviewButton: {
    backgroundColor: '#2563EB',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  repairForm: {
    marginTop: 17,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  repairInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 12,
    minHeight: 90,
    color: '#17365D',
  },
  completeButton: {
    backgroundColor: '#16A34A',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  repairBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 12,
    marginTop: 15,
  },
  repairTitle: {
    color: '#166534',
    fontWeight: 'bold',
    fontSize: 13,
    marginBottom: 7,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 15,
    padding: 25,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyIcon: {
    color: '#16A34A',
    fontSize: 35,
    fontWeight: 'bold',
  },
  emptyTitle: {
    color: '#17365D',
    fontWeight: 'bold',
    fontSize: 15,
    marginTop: 10,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 7,
  },
  footer: {
    color: '#94A3B8',
    textAlign: 'center',
    fontSize: 11,
    marginTop: 20,
  },
});
