
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';

import { useApp } from '../context/AppContext';

export default function LoginScreen() {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Alumno');

  const { login } = useApp();

  const handleLogin = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Introduce tu nombre');
      return;
    }

    login(name.trim(), role);
  };

  const roles = ['Administrador', 'Profesor', 'Alumno'];

  return (
    <View style={styles.container}>
      <Text style={styles.icon}>⚡</Text>

      <Text style={styles.title}>
        Laboratorio de Electrónica
      </Text>

      <Text style={styles.subtitle}>
        Sistema de gestión del laboratorio
      </Text>

      <View style={styles.form}>
        <Text style={styles.label}>Nombre de usuario</Text>

        <TextInput
          style={styles.input}
          placeholder="Introduce tu nombre"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Selecciona tu rol</Text>

        {roles.map((item) => (
          <TouchableOpacity
            key={item}
            style={[
              styles.roleButton,
              role === item && styles.selectedRole,
            ]}
            onPress={() => setRole(item)}
          >
            <Text
              style={[
                styles.roleText,
                role === item && styles.selectedRoleText,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.loginButton}
          onPress={handleLogin}
        >
          <Text style={styles.loginText}>
            Entrar en la aplicación
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>
        Universidad Camilo José Cela
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FB',
    justifyContent: 'center',
    padding: 25,
  },
  icon: {
    fontSize: 55,
    textAlign: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#17365D',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#718096',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 30,
  },
  form: {
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 16,
    elevation: 3,
  },
  label: {
    fontWeight: '600',
    color: '#263B55',
    marginBottom: 9,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D8E0EA',
    borderRadius: 9,
    padding: 13,
    backgroundColor: '#FFFFFF',
  },
  roleButton: {
    borderWidth: 1,
    borderColor: '#D8E0EA',
    padding: 13,
    borderRadius: 9,
    marginBottom: 9,
  },
  selectedRole: {
    backgroundColor: '#17365D',
    borderColor: '#17365D',
  },
  roleText: {
    textAlign: 'center',
    color: '#263B55',
    fontWeight: '500',
  },
  selectedRoleText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  loginButton: {
    backgroundColor: '#E58B2A',
    padding: 15,
    borderRadius: 9,
    marginTop: 15,
  },
  loginText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  footer: {
    textAlign: 'center',
    color: '#718096',
    marginTop: 30,
    fontSize: 12,
  },
});
