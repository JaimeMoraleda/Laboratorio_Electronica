
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@laboratorio_electronica_data';

export const loadData = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);

    if (data !== null) {
      return JSON.parse(data);
    }

    return null;
  } catch (error) {
    console.error('Error al cargar los datos:', error);
    return null;
  }
};

export const saveData = async (data) => {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(data)
    );
  } catch (error) {
    console.error('Error al guardar los datos:', error);
  }
};
