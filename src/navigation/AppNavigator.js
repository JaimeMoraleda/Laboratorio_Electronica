
import React from 'react';

import {
  ActivityIndicator,
  View,
  StyleSheet,
} from 'react-native';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useApp } from '../context/AppContext';

import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import ShiftsScreen from '../screens/ShiftsScreen';
import ReservationsScreen from '../screens/ReservationsScreen';
import InventoryScreen from '../screens/InventoryScreen';
import WorkstationsScreen from '../screens/WorkstationsScreen';
import IncidentsScreen from '../screens/IncidentsScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { currentUser, loaded } = useApp();

  if (!loaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#17365D" />
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {currentUser ? (
        <>
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{
              title: 'Laboratorio de Electrónica',
              headerStyle: { backgroundColor: '#17365D' },
              headerTintColor: '#FFFFFF',
            }}
          />

          <Stack.Screen
            name="Shifts"
            component={ShiftsScreen}
            options={{
              title: 'Gestión de turnos',
              headerStyle: { backgroundColor: '#17365D' },
              headerTintColor: '#FFFFFF',
            }}
          />

          <Stack.Screen
            name="Reservations"
            component={ReservationsScreen}
            options={{
              title: 'Reservas y acceso libre',
              headerStyle: { backgroundColor: '#17365D' },
              headerTintColor: '#FFFFFF',
            }}
          />

          <Stack.Screen
            name="Inventory"
            component={InventoryScreen}
            options={{
              title: 'Gestión de inventario',
              headerStyle: { backgroundColor: '#17365D' },
              headerTintColor: '#FFFFFF',
            }}
          />
          <Stack.Screen
            name="Workstations"
            component={WorkstationsScreen}
            options={{
              title: 'Puestos de trabajo',
              headerStyle: { backgroundColor: '#17365D' },
              headerTintColor: '#FFFFFF',
            }}
          />
          <Stack.Screen
            name="Incidents"
            component={IncidentsScreen}
            options={{
              title: 'Gestión de incidencias',
              headerStyle: { backgroundColor: '#17365D' },
              headerTintColor: '#FFFFFF',
            }}
          />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
