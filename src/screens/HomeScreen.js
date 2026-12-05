
import React from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';

import { useApp } from '../context/AppContext';

export default function HomeScreen({ navigation }) {
  const { currentUser, logout, data } = useApp();

  const modules = [
    {
      title: 'Turnos de profesores',
      description: 'Consulta y gestión de clases y horarios',
      icon: '📅',
      screen: 'Shifts',
    },
    {
      title: 'Reservas y acceso libre',
      description: 'Consulta la disponibilidad del laboratorio',
      icon: '🗓️',
      screen: 'Reservations',
    },
    {
      title: 'Inventario',
      description: 'Gestión de componentes y materiales',
      icon: '🔧',
      screen: 'Inventory',
    },
    {
      title: 'Puestos de trabajo',
      description: 'Estado y disponibilidad de los puestos',
      icon: '💻',
      screen: 'Workstations',
    },
    {
      title: 'Incidencias',
      description: 'Consulta y gestión de averías',
      icon: '⚠️',
      screen: 'Incidents',
    },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>Bienvenido/a</Text>
          <Text style={styles.name}>
            {currentUser?.name}
          </Text>
          <Text style={styles.role}>
            {currentUser?.role}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={logout}
        >
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summary}>
        <Text style={styles.sectionTitle}>
          Resumen del laboratorio
        </Text>

        <View style={styles.stats}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {data.shifts.length}
            </Text>
            <Text style={styles.statLabel}>Turnos</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {data.inventory.length}
            </Text>
            <Text style={styles.statLabel}>Materiales</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {data.workstations.length}
            </Text>
            <Text style={styles.statLabel}>Puestos</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>
        Módulos de la aplicación
      </Text>

      {modules.map((module) => (
        <TouchableOpacity
          key={module.title}
          style={[
            styles.moduleCard,
            !module.screen && styles.disabledModule,
          ]}
          activeOpacity={0.75}
          onPress={() => {
            if (module.screen) {
              navigation.navigate(module.screen);
            }
          }}
        >
          <Text style={styles.moduleIcon}>
            {module.icon}
          </Text>

          <View style={styles.moduleInfo}>
            <Text style={styles.moduleTitle}>
              {module.title}
            </Text>

            <Text style={styles.moduleDescription}>
              {module.description}
            </Text>
          </View>
        </TouchableOpacity>
      ))}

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
    padding: 20,
  },
  header: {
    backgroundColor: '#17365D',
    padding: 22,
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  welcome: {
    color: '#D5E2F2',
    fontSize: 14,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: 'bold',
    marginTop: 4,
  },
  role: {
    color: '#F2B36D',
    marginTop: 5,
    fontWeight: '600',
  },
  logoutButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 8,
  },
  logoutText: {
    color: '#17365D',
    fontWeight: 'bold',
  },
  summary: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 19,
    color: '#17365D',
    fontWeight: 'bold',
    marginBottom: 15,
  },
  stats: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
  },
  statNumber: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#E58B2A',
  },
  statLabel: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 5,
  },
  moduleCard: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
  },
  disabledModule: {
    opacity: 0.65,
  },
  moduleIcon: {
    fontSize: 30,
    marginRight: 15,
  },
  moduleInfo: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#17365D',
  },
  moduleDescription: {
    fontSize: 12,
    color: '#718096',
    marginTop: 5,
  },
  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    marginVertical: 25,
    fontSize: 11,
  },
});
