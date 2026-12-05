
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import { initialData } from '../data/initialData';
import { loadData, saveData } from '../services/storage';

const AppContext = createContext();

const migrateData = (savedData) => {
  if (!savedData) {
    return initialData;
  }

  // Combinar los datos antiguos con las nuevas secciones.
  const migratedData = {
    ...initialData,
    ...savedData,
  };

  // Recuperar los puestos existentes.
  const savedWorkstations = Array.isArray(savedData.workstations)
    ? savedData.workstations
    : [];

  // Crear un mapa para localizar los puestos por su identificador.
  const savedWorkstationsMap = new Map(
    savedWorkstations.map((workstation) => [
      String(workstation.id),
      workstation,
    ])
  );

  // Completar los veinte puestos iniciales conservando
  // los datos y estados de los seis puestos anteriores.
  const defaultWorkstations = initialData.workstations.map(
    (defaultWorkstation) => {
      const previousWorkstation = savedWorkstationsMap.get(
        String(defaultWorkstation.id)
      );

      return {
        ...defaultWorkstation,
        ...(previousWorkstation || {}),
        laboratoryId:
          previousWorkstation?.laboratoryId ||
          defaultWorkstation.laboratoryId,
        tableId:
          previousWorkstation?.tableId ||
          defaultWorkstation.tableId,
        side:
          previousWorkstation?.side ||
          defaultWorkstation.side,
        seatNumber:
          previousWorkstation?.seatNumber ??
          defaultWorkstation.seatNumber,
      };
    }
  );

  // Conservar también los puestos adicionales que ya existieran.
  const defaultIds = new Set(
    defaultWorkstations.map((workstation) => String(workstation.id))
  );

  const additionalWorkstations = savedWorkstations.filter(
    (workstation) => !defaultIds.has(String(workstation.id))
  );

  migratedData.workstations = [
    ...defaultWorkstations,
    ...additionalWorkstations,
  ];

  // Asegurar que las nuevas secciones existen.
  migratedData.laboratories = Array.isArray(savedData.laboratories)
    ? savedData.laboratories
    : initialData.laboratories;

  migratedData.tables = Array.isArray(savedData.tables)
    ? savedData.tables
    : initialData.tables;

  migratedData.loans = Array.isArray(savedData.loans)
    ? savedData.loans
    : [];

  migratedData.materialNeeds = Array.isArray(savedData.materialNeeds)
    ? savedData.materialNeeds
    : [];

  migratedData.incidents = Array.isArray(savedData.incidents)
    ? savedData.incidents
    : [];

  return migratedData;
};

export const AppProvider = ({ children }) => {
  const [data, setData] = useState(initialData);
  const [currentUser, setCurrentUser] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const initialize = async () => {
      try {
        const savedData = await loadData();

        const migratedData = migrateData(savedData);

        setData(migratedData);
      } catch (error) {
        console.error('Error al cargar los datos:', error);
        setData(initialData);
      } finally {
        setLoaded(true);
      }
    };

    initialize();
  }, []);

  useEffect(() => {
    if (loaded) {
      saveData(data);
    }
  }, [data, loaded]);

  const login = (name, role) => {
    setCurrentUser({ name, role });
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const updateData = (section, newItems) => {
    setData((previousData) => ({
      ...previousData,
      [section]: newItems,
    }));
  };

  return (
    <AppContext.Provider
      value={{
        data,
        currentUser,
        loaded,
        login,
        logout,
        updateData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  return useContext(AppContext);
};
