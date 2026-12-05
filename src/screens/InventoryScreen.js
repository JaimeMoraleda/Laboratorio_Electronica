
import React, { useMemo, useState } from 'react';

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

const EMPTY_FORM = {
  name: '',
  category: '',
  quantity: '',
  minStock: '',
  location: '',
  status: 'Disponible',
};

export default function InventoryScreen() {
  const { data, updateData, currentUser } = useApp();

  const inventory = data.inventory || [];
  const loans = data.loans || [];
  const shifts = data.shifts || [];
  const materialNeeds = data.materialNeeds || [];


  const isAdmin = currentUser?.role === 'Administrador';

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [showLoanForm, setShowLoanForm] = useState(false);
  const [loanItem, setLoanItem] = useState(null);
  const [loanUser, setLoanUser] = useState('');
  const [loanQuantity, setLoanQuantity] = useState('1');

  // Estado del formulario de necesidades de material por asignatura.
  const [selectedNeedSubject, setSelectedNeedSubject] = useState('');
  const [selectedNeedItemId, setSelectedNeedItemId] = useState('');
  const [needQuantity, setNeedQuantity] = useState('1');

  // Categorías disponibles.
  const categories = useMemo(() => {
    return [
      'Todas',
      ...new Set(
        inventory
          .map((item) => item.category)
          .filter(Boolean)
      ),
    ];
  }, [inventory]);

  // Asignaturas obtenidas de los turnos registrados.
  const subjects = useMemo(() => {
    return [
      ...new Set(
        shifts
          .map((shift) => String(shift.subject || '').trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b, 'es'));
  }, [shifts]);

  // Materiales filtrados por búsqueda y categoría.
  const filteredInventory = inventory.filter((item) => {
    const searchText = search.trim().toLowerCase();

    const name = String(item.name || '').toLowerCase();
    const location = String(item.location || '').toLowerCase();

    const matchesSearch =
      name.includes(searchText) ||
      location.includes(searchText);

    const matchesCategory =
      selectedCategory === 'Todas' ||
      item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Materiales que han alcanzado su stock mínimo.
  const lowStockItems = inventory.filter(
    (item) => Number(item.quantity) <= Number(item.minStock)
  );

  // Préstamos que todavía no se han devuelto.
  const pendingLoans = loans.filter(
    (loan) => !loan.returned
  );

  // Actualizar un campo del formulario de materiales.
  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Abrir formulario de material nuevo.
  const openNewForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setShowLoanForm(false);
  };

  // Abrir formulario para editar un material.
  const openEditForm = (item) => {
    setEditingId(item.id);

    setForm({
      name: item.name,
      category: item.category,
      quantity: String(item.quantity),
      minStock: String(item.minStock),
      location: item.location,
      status: item.status,
    });

    setShowForm(true);
    setShowLoanForm(false);
  };

  // Cerrar formulario de materiales.
  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  // Guardar un material nuevo o modificado.
  const saveItem = () => {
    const name = form.name.trim();
    const category = form.category.trim();
    const location = form.location.trim();

    const quantity = Number(form.quantity);
    const minStock = Number(form.minStock);

    if (!name || !category || !location) {
      Alert.alert(
        'Datos incompletos',
        'Rellena el nombre, la categoría y la ubicación.'
      );
      return;
    }

    if (
      form.quantity.trim() === '' ||
      form.minStock.trim() === '' ||
      !Number.isInteger(quantity) ||
      !Number.isInteger(minStock) ||
      quantity < 0 ||
      minStock < 0
    ) {
      Alert.alert(
        'Cantidades incorrectas',
        'La cantidad y el stock mínimo deben ser números enteros iguales o superiores a cero.'
      );
      return;
    }

    const duplicated = inventory.some(
      (item) =>
        String(item.name).trim().toLowerCase() === name.toLowerCase() &&
        item.id !== editingId
    );

    if (duplicated) {
      Alert.alert(
        'Material duplicado',
        'Ya existe un material con ese nombre.'
      );
      return;
    }

    const itemData = {
      id:
        editingId ||
        `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      category,
      quantity,
      minStock,
      location,
      status: form.status,
    };

    let updatedInventory;

    if (editingId) {
      updatedInventory = inventory.map((item) =>
        item.id === editingId ? itemData : item
      );
    } else {
      updatedInventory = [...inventory, itemData];
    }

    updateData('inventory', updatedInventory);

    cancelForm();

    Alert.alert(
      'Inventario actualizado',
      editingId
        ? 'El material se ha modificado correctamente.'
        : 'El material se ha añadido correctamente.'
    );
  };

  // Eliminar un material.
  const deleteItem = (item) => {
    const hasPendingLoans = loans.some(
      (loan) =>
        loan.inventoryItemId === item.id &&
        !loan.returned
    );

    if (hasPendingLoans) {
      Alert.alert(
        'No se puede eliminar',
        'Este material tiene préstamos pendientes. Registra primero todas las devoluciones.'
      );
      return;
    }

    Alert.alert(
      'Eliminar material',
      `¿Quieres eliminar "${item.name}" del inventario?`,
      [
        {
          text: 'Volver',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            updateData(
              'inventory',
              inventory.filter(
                (current) => current.id !== item.id
              )
            );
          },
        },
      ]
    );
  };

  // Cambiar el estado de un material.
  const toggleStatus = (item) => {
    const newStatus =
      item.status === 'Averiado'
        ? 'Disponible'
        : 'Averiado';

    updateData(
      'inventory',
      inventory.map((current) =>
        current.id === item.id
          ? { ...current, status: newStatus }
          : current
      )
    );
  };

  // Abrir el formulario de préstamo.
  const openLoanForm = (item) => {
    if (!isAdmin) {
      return;
    }

    if (item.status === 'Averiado' || item.quantity <= 0) {
      Alert.alert(
        'Material no disponible',
        'Este material no se puede prestar.'
      );
      return;
    }

    setLoanItem(item);
    setLoanUser('');
    setLoanQuantity('1');

    setShowForm(false);
    setShowLoanForm(true);
  };

  // Cerrar el formulario de préstamo.
  const cancelLoanForm = () => {
    setShowLoanForm(false);
    setLoanItem(null);
    setLoanUser('');
    setLoanQuantity('1');
  };

  // Registrar un préstamo.
  const createLoan = () => {
    if (!isAdmin || !loanItem) {
      return;
    }

    const borrower = loanUser.trim();
    const quantity = Number(loanQuantity);

    if (!borrower) {
      Alert.alert(
        'Dato incompleto',
        'Introduce el nombre de la persona que recibe el material.'
      );
      return;
    }

    if (
      loanQuantity.trim() === '' ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      Alert.alert(
        'Cantidad incorrecta',
        'Introduce una cantidad entera superior a cero.'
      );
      return;
    }

    const currentItem = inventory.find(
      (item) => item.id === loanItem.id
    );

    if (!currentItem) {
      Alert.alert(
        'Material no encontrado',
        'El material seleccionado ya no existe.'
      );
      return;
    }

    if (currentItem.status === 'Averiado') {
      Alert.alert(
        'Material no disponible',
        'No se puede prestar un material averiado.'
      );
      return;
    }

    if (quantity > currentItem.quantity) {
      Alert.alert(
        'Stock insuficiente',
        `Solo hay ${currentItem.quantity} unidades disponibles.`
      );
      return;
    }

    const newLoan = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      inventoryItemId: currentItem.id,
      itemName: currentItem.name,
      borrower,
      quantity,
      loanDate: new Date().toISOString(),
      returned: false,
      returnDate: null,
    };

    const updatedInventory = inventory.map((item) =>
      item.id === currentItem.id
        ? {
            ...item,
            quantity: item.quantity - quantity,
          }
        : item
    );

    const updatedLoans = [...loans, newLoan];

    updateData('inventory', updatedInventory);
    updateData('loans', updatedLoans);

    cancelLoanForm();

    Alert.alert(
      'Préstamo registrado',
      `Se han prestado ${quantity} unidades de ${currentItem.name} a ${borrower}.`
    );
  };

  // Registrar la devolución de un préstamo.
  const returnLoan = (loan) => {
    if (!isAdmin || loan.returned) {
      return;
    }

    Alert.alert(
      'Registrar devolución',
      `¿Confirmas la devolución de ${loan.quantity} unidades de ${loan.itemName} por parte de ${loan.borrower}?`,
      [
        {
          text: 'Volver',
          style: 'cancel',
        },
        {
          text: 'Confirmar devolución',
          onPress: () => {
            const currentLoan = loans.find(
              (item) => item.id === loan.id
            );

            if (!currentLoan || currentLoan.returned) {
              Alert.alert(
                'Devolución no válida',
                'Este préstamo ya ha sido devuelto.'
              );
              return;
            }

            const currentItem = inventory.find(
              (item) => item.id === currentLoan.inventoryItemId
            );

            if (!currentItem) {
              Alert.alert(
                'Material no encontrado',
                'No se puede actualizar el inventario porque el material ya no existe.'
              );
              return;
            }

            const updatedInventory = inventory.map((item) =>
              item.id === currentItem.id
                ? {
                    ...item,
                    quantity: item.quantity + currentLoan.quantity,
                  }
                : item
            );

            const updatedLoans = loans.map((item) =>
              item.id === currentLoan.id
                ? {
                    ...item,
                    returned: true,
                    returnDate: new Date().toISOString(),
                  }
                : item
            );

            updateData('inventory', updatedInventory);
            updateData('loans', updatedLoans);

            Alert.alert(
              'Devolución registrada',
              'Las unidades se han sumado de nuevo al inventario.'
            );
          },
        },
      ]
    );
  };

  // Registrar una necesidad de material para una asignatura.
  const addMaterialNeed = () => {
    if (!isAdmin) {
      return;
    }

    const subject = selectedNeedSubject.trim();
    const quantity = Number(needQuantity);
    const selectedItem = inventory.find(
      (item) => item.id === selectedNeedItemId
    );

    if (!subject || !selectedItem) {
      Alert.alert(
        'Datos incompletos',
        'Selecciona una asignatura y un material.'
      );
      return;
    }

    if (
      needQuantity.trim() === '' ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      Alert.alert(
        'Cantidad incorrecta',
        'La cantidad necesaria debe ser un número entero superior a cero.'
      );
      return;
    }

    const alreadyExists = materialNeeds.some(
      (need) =>
        need.subject === subject &&
        need.inventoryItemId === selectedItem.id
    );

    if (alreadyExists) {
      Alert.alert(
        'Necesidad ya registrada',
        'Esta asignatura ya tiene una necesidad registrada para ese material. Elimina la anterior si quieres sustituirla.'
      );
      return;
    }

    const newNeed = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      subject,
      inventoryItemId: selectedItem.id,
      itemName: selectedItem.name,
      quantity,
    };

    updateData('materialNeeds', [...materialNeeds, newNeed]);
    setNeedQuantity('1');

    Alert.alert(
      'Necesidad registrada',
      `Se han asociado ${quantity} unidades de ${selectedItem.name} a ${subject}.`
    );
  };

  // Eliminar una necesidad de material.
  const deleteMaterialNeed = (need) => {
    if (!isAdmin) {
      return;
    }

    Alert.alert(
      'Eliminar necesidad',
      `¿Quieres eliminar ${need.itemName} de las necesidades de ${need.subject}?`,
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
              'materialNeeds',
              materialNeeds.filter((item) => item.id !== need.id)
            );
          },
        },
      ]
    );
  };

  // Mostrar la fecha de forma legible.
  const formatDate = (date) => {
    if (!date) {
      return 'No registrada';
    }

    return new Date(date).toLocaleDateString('es-ES');
  };

  // Tarjeta de cada material.
  const renderItem = (item) => {
    const isLowStock =
      Number(item.quantity) <= Number(item.minStock);

    const canLoan =
      item.status !== 'Averiado' &&
      Number(item.quantity) > 0;

    return (
      <View key={item.id} style={styles.itemCard}>
        <View style={styles.itemHeader}>
          <View style={styles.itemTitleContainer}>
            <Text style={styles.itemName}>
              {item.name}
            </Text>

            <Text style={styles.itemCategory}>
              {item.category}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              item.status === 'Averiado'
                ? styles.brokenBadge
                : styles.availableBadge,
            ]}
          >
            <Text style={styles.statusText}>
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.itemDetails}>
          <Text style={styles.detailText}>
            Cantidad disponible: {item.quantity}
          </Text>

          <Text style={styles.detailText}>
            Stock mínimo: {item.minStock}
          </Text>

          <Text style={styles.detailText}>
            Ubicación: {item.location}
          </Text>
        </View>

        {isLowStock && (
          <View style={styles.warning}>
            <Text style={styles.warningText}>
              Stock bajo: es necesario reponer este material.
            </Text>
          </View>
        )}

        {isAdmin && (
          <View style={styles.actions}>
            <TouchableOpacity
              style={[
                styles.loanButton,
                !canLoan && styles.disabledButton,
              ]}
              onPress={() => openLoanForm(item)}
              disabled={!canLoan}
            >
              <Text style={styles.actionText}>
                Prestar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.editButton}
              onPress={() => openEditForm(item)}
            >
              <Text style={styles.actionText}>
                Editar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.statusButton}
              onPress={() => toggleStatus(item)}
            >
              <Text style={styles.actionText}>
                {item.status === 'Averiado'
                  ? 'Marcar disponible'
                  : 'Marcar averiado'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => deleteItem(item)}
            >
              <Text style={styles.actionText}>
                Eliminar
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
      {/* CABECERA */}

      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Inventario
        </Text>

        <Text style={styles.headerSubtitle}>
          Consulta y gestión de los materiales del laboratorio
        </Text>
      </View>

      {/* RESUMEN */}

      <View style={styles.summary}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>
            {inventory.length}
          </Text>

          <Text style={styles.summaryLabel}>
            Materiales
          </Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNumber, styles.warningNumber]}>
            {lowStockItems.length}
          </Text>

          <Text style={styles.summaryLabel}>
            Stock bajo
          </Text>
        </View>

        {isAdmin && (
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryNumber, styles.pendingNumber]}>
              {pendingLoans.length}
            </Text>

            <Text style={styles.summaryLabel}>
              Préstamos pendientes
            </Text>
          </View>
        )}
      </View>

      {/* AÑADIR MATERIAL */}

      {isAdmin && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={openNewForm}
        >
          <Text style={styles.addButtonText}>
            + Añadir material
          </Text>
        </TouchableOpacity>
      )}

      {/* FORMULARIO DE MATERIAL */}

      {showForm && isAdmin && (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            {editingId ? 'Editar material' : 'Nuevo material'}
          </Text>

          <Text style={styles.label}>Nombre</Text>

          <TextInput
            style={styles.input}
            value={form.name}
            onChangeText={(value) => updateForm('name', value)}
            placeholder="Ej. Resistencias 220Ω"
          />

          <Text style={styles.label}>Categoría</Text>

          <TextInput
            style={styles.input}
            value={form.category}
            onChangeText={(value) => updateForm('category', value)}
            placeholder="Ej. Componentes"
          />

          <Text style={styles.label}>Cantidad</Text>

          <TextInput
            style={styles.input}
            value={form.quantity}
            onChangeText={(value) => updateForm('quantity', value)}
            keyboardType="numeric"
            placeholder="Ej. 50"
          />

          <Text style={styles.label}>Stock mínimo</Text>

          <TextInput
            style={styles.input}
            value={form.minStock}
            onChangeText={(value) => updateForm('minStock', value)}
            keyboardType="numeric"
            placeholder="Ej. 10"
          />

          <Text style={styles.label}>Ubicación</Text>

          <TextInput
            style={styles.input}
            value={form.location}
            onChangeText={(value) => updateForm('location', value)}
            placeholder="Ej. Armario A1"
          />

          <Text style={styles.label}>Estado</Text>

          <View style={styles.statusOptions}>
            {['Disponible', 'Averiado'].map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.statusOption,
                  form.status === status && styles.selectedStatusOption,
                ]}
                onPress={() => updateForm('status', status)}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    form.status === status && styles.selectedStatusText,
                  ]}
                >
                  {status}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={saveItem}
          >
            <Text style={styles.actionText}>
              Guardar material
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={cancelForm}
          >
            <Text style={styles.cancelButtonText}>
              Cancelar
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* FORMULARIO DE PRÉSTAMO */}

      {showLoanForm && isAdmin && loanItem && (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            Registrar préstamo
          </Text>

          <Text style={styles.detailText}>
            Material: {loanItem.name}
          </Text>

          <Text style={styles.detailText}>
            Unidades disponibles:{' '}
            {inventory.find((item) => item.id === loanItem.id)?.quantity ?? 0}
          </Text>

          <Text style={styles.label}>
            Nombre de quien recibe el material
          </Text>

          <TextInput
            style={styles.input}
            value={loanUser}
            onChangeText={setLoanUser}
            placeholder="Nombre y apellidos"
          />

          <Text style={styles.label}>
            Cantidad que se presta
          </Text>

          <TextInput
            style={styles.input}
            value={loanQuantity}
            onChangeText={setLoanQuantity}
            keyboardType="numeric"
            placeholder="Ej. 2"
          />

          <TouchableOpacity
            style={styles.saveButton}
            onPress={createLoan}
          >
            <Text style={styles.actionText}>
              Confirmar préstamo
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={cancelLoanForm}
          >
            <Text style={styles.cancelButtonText}>
              Cancelar
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* HISTORIAL DE PRÉSTAMOS */}

      {isAdmin && (
        <View style={styles.listCard}>
          <Text style={styles.sectionTitle}>
            Préstamos y devoluciones
          </Text>

          {loans.length === 0 ? (
            <Text style={styles.emptyText}>
              Todavía no hay préstamos registrados.
            </Text>
          ) : (
            [...loans]
              .reverse()
              .map((loan) => (
                <View key={loan.id} style={styles.itemCard}>
                  <Text style={styles.itemName}>
                    {loan.itemName}
                  </Text>

                  <Text style={styles.detailText}>
                    Recibe: {loan.borrower}
                  </Text>

                  <Text style={styles.detailText}>
                    Cantidad: {loan.quantity}
                  </Text>

                  <Text style={styles.detailText}>
                    Fecha del préstamo: {formatDate(loan.loanDate)}
                  </Text>

                  <Text
                    style={[
                      styles.loanStatus,
                      loan.returned
                        ? styles.returnedStatus
                        : styles.pendingStatus,
                    ]}
                  >
                    {loan.returned
                      ? 'Devuelto'
                      : 'Pendiente de devolución'}
                  </Text>

                  {loan.returned && loan.returnDate && (
                    <Text style={styles.detailText}>
                      Fecha de devolución: {formatDate(loan.returnDate)}
                    </Text>
                  )}

                  {!loan.returned && (
                    <TouchableOpacity
                      style={styles.returnButton}
                      onPress={() => returnLoan(loan)}
                    >
                      <Text style={styles.actionText}>
                        Registrar devolución
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))
          )}
        </View>
      )}

      {/* NECESIDADES DE MATERIAL POR ASIGNATURA */}

      <View style={styles.listCard}>
        <Text style={styles.sectionTitle}>
          Necesidades de material por asignatura
        </Text>

        <Text style={styles.detailText}>
          Consulta qué materiales necesita cada asignatura y comprueba si hay
          suficiente stock disponible.
        </Text>

        {isAdmin && (
          <View style={styles.needForm}>
            <Text style={styles.label}>Asignatura</Text>

            {subjects.length === 0 ? (
              <Text style={styles.emptyText}>
                No hay asignaturas registradas. Añade primero un turno para
                poder asociar necesidades de material.
              </Text>
            ) : (
              <View style={styles.needOptions}>
                {subjects.map((subject) => (
                  <TouchableOpacity
                    key={subject}
                    style={[
                      styles.needOption,
                      selectedNeedSubject === subject &&
                        styles.selectedNeedOption,
                    ]}
                    onPress={() => setSelectedNeedSubject(subject)}
                  >
                    <Text
                      style={[
                        styles.needOptionText,
                        selectedNeedSubject === subject &&
                          styles.selectedNeedOptionText,
                      ]}
                    >
                      {subject}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={styles.label}>Material</Text>

            {inventory.length === 0 ? (
              <Text style={styles.emptyText}>
                Primero debes registrar materiales en el inventario.
              </Text>
            ) : (
              <View style={styles.needOptions}>
                {inventory.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.needOption,
                      selectedNeedItemId === item.id &&
                        styles.selectedNeedOption,
                    ]}
                    onPress={() => setSelectedNeedItemId(item.id)}
                  >
                    <Text
                      style={[
                        styles.needOptionText,
                        selectedNeedItemId === item.id &&
                          styles.selectedNeedOptionText,
                      ]}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={styles.label}>Cantidad necesaria</Text>

            <TextInput
              style={styles.input}
              value={needQuantity}
              onChangeText={setNeedQuantity}
              keyboardType="numeric"
              placeholder="Ej. 10"
            />

            <TouchableOpacity
              style={[
                styles.saveButton,
                (subjects.length === 0 || inventory.length === 0) &&
                  styles.disabledButton,
              ]}
              onPress={addMaterialNeed}
              disabled={subjects.length === 0 || inventory.length === 0}
            >
              <Text style={styles.actionText}>
                Añadir necesidad
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {materialNeeds.length === 0 ? (
          <Text style={styles.emptyText}>
            Todavía no hay necesidades de material registradas.
          </Text>
        ) : (
          [...materialNeeds]
            .sort((a, b) => a.subject.localeCompare(b.subject, 'es'))
            .map((need) => {
              const item = inventory.find(
                (current) => current.id === need.inventoryItemId
              );
              const availableQuantity = item ? Number(item.quantity) : 0;
              const enoughStock =
                item &&
                item.status !== 'Averiado' &&
                availableQuantity >= Number(need.quantity);

              return (
                <View key={need.id} style={styles.needCard}>
                  <Text style={styles.itemName}>
                    {need.subject}
                  </Text>

                  <Text style={styles.detailText}>
                    Material: {item?.name || need.itemName}
                  </Text>

                  <Text style={styles.detailText}>
                    Cantidad necesaria: {need.quantity}
                  </Text>

                  <Text style={styles.detailText}>
                    Stock disponible: {item ? availableQuantity : 'Material eliminado'}
                  </Text>

                  <View
                    style={[
                      styles.needStatus,
                      enoughStock
                        ? styles.needAvailable
                        : styles.needUnavailable,
                    ]}
                  >
                    <Text
                      style={[
                        styles.needStatusText,
                        enoughStock
                          ? styles.needAvailableText
                          : styles.needUnavailableText,
                      ]}
                    >
                      {enoughStock
                        ? 'Stock suficiente'
                        : item?.status === 'Averiado'
                          ? 'Material averiado'
                          : 'Stock insuficiente'}
                    </Text>
                  </View>

                  {isAdmin && (
                    <TouchableOpacity
                      style={styles.deleteNeedButton}
                      onPress={() => deleteMaterialNeed(need)}
                    >
                      <Text style={styles.actionText}>
                        Eliminar necesidad
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
        )}
      </View>

      {/* LISTADO DE MATERIALES */}

      <View style={styles.listCard}>
        <Text style={styles.sectionTitle}>
          Materiales registrados
        </Text>

        <TextInput
          style={styles.input}
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por nombre o ubicación..."
        />

        <Text style={styles.label}>
          Filtrar por categoría
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryButton,
                selectedCategory === category &&
                  styles.selectedCategoryButton,
              ]}
              onPress={() => setSelectedCategory(category)}
            >
              <Text
                style={[
                  styles.categoryButtonText,
                  selectedCategory === category &&
                    styles.selectedCategoryText,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {filteredInventory.length === 0 ? (
          <Text style={styles.emptyText}>
            No se han encontrado materiales.
          </Text>
        ) : (
          filteredInventory.map(renderItem)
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
    fontSize: 23,
    fontWeight: 'bold',
  },

  headerSubtitle: {
    color: '#D5E2F2',
    marginTop: 7,
    fontSize: 13,
  },

  summary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },

  summaryCard: {
    flex: 1,
    minWidth: 90,
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },

  summaryNumber: {
    color: '#17365D',
    fontSize: 27,
    fontWeight: 'bold',
  },

  warningNumber: {
    color: '#D97706',
  },

  pendingNumber: {
    color: '#0F766E',
  },

  summaryLabel: {
    color: '#64748B',
    marginTop: 5,
    fontSize: 12,
    textAlign: 'center',
  },

  addButton: {
    backgroundColor: '#E58B2A',
    padding: 15,
    borderRadius: 9,
    marginBottom: 17,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },

  formCard: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 12,
    marginBottom: 18,
  },

  listCard: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 12,
    marginBottom: 18,
  },

  sectionTitle: {
    color: '#17365D',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 14,
  },

  label: {
    color: '#334155',
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 6,
  },

  input: {
    borderWidth: 1,
    borderColor: '#D8E0EA',
    borderRadius: 8,
    padding: 12,
    color: '#263B55',
    marginBottom: 5,
  },

  statusOptions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 5,
  },

  statusOption: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D8E0EA',
    alignItems: 'center',
  },

  selectedStatusOption: {
    backgroundColor: '#17365D',
    borderColor: '#17365D',
  },

  statusOptionText: {
    color: '#334155',
    fontWeight: '600',
  },

  selectedStatusText: {
    color: '#FFFFFF',
  },

  saveButton: {
    backgroundColor: '#15803D',
    padding: 14,
    borderRadius: 8,
    marginTop: 18,
  },

  cancelButton: {
    padding: 12,
    alignItems: 'center',
    marginTop: 5,
  },

  cancelButtonText: {
    color: '#64748B',
    fontWeight: '600',
  },

  itemCard: {
    backgroundColor: '#F3F6FB',
    padding: 14,
    borderRadius: 9,
    marginTop: 13,
    borderLeftWidth: 4,
    borderLeftColor: '#E58B2A',
  },

  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },

  itemTitleContainer: {
    flex: 1,
  },

  itemName: {
    color: '#17365D',
    fontSize: 16,
    fontWeight: 'bold',
  },

  itemCategory: {
    color: '#64748B',
    marginTop: 4,
    fontSize: 13,
  },

  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },

  availableBadge: {
    backgroundColor: '#DCFCE7',
  },

  brokenBadge: {
    backgroundColor: '#FEE2E2',
  },

  statusText: {
    color: '#334155',
    fontSize: 11,
    fontWeight: 'bold',
  },

  itemDetails: {
    marginTop: 12,
  },

  detailText: {
    color: '#475569',
    fontSize: 13,
    marginTop: 4,
  },

  warning: {
    backgroundColor: '#FEF3C7',
    padding: 9,
    borderRadius: 6,
    marginTop: 11,
  },

  warningText: {
    color: '#92400E',
    fontSize: 12,
    fontWeight: '600',
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 13,
  },

  loanButton: {
    backgroundColor: '#0F766E',
    padding: 10,
    borderRadius: 6,
  },

  editButton: {
    backgroundColor: '#2563EB',
    padding: 10,
    borderRadius: 6,
  },

  statusButton: {
    backgroundColor: '#64748B',
    padding: 10,
    borderRadius: 6,
  },

  deleteButton: {
    backgroundColor: '#C0392B',
    padding: 10,
    borderRadius: 6,
  },

  disabledButton: {
    backgroundColor: '#AAB4C0',
  },

  actionText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 12,
  },

  returnButton: {
    backgroundColor: '#15803D',
    padding: 12,
    borderRadius: 7,
    marginTop: 12,
  },

  loanStatus: {
    fontWeight: 'bold',
    fontSize: 12,
    marginTop: 10,
  },

  pendingStatus: {
    color: '#D97706',
  },

  returnedStatus: {
    color: '#15803D',
  },

  categoryScroll: {
    marginTop: 8,
    marginBottom: 10,
  },

  categoryButton: {
    borderWidth: 1,
    borderColor: '#D8E0EA',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 20,
    marginRight: 8,
  },

  selectedCategoryButton: {
    backgroundColor: '#17365D',
    borderColor: '#17365D',
  },

  categoryButtonText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },

  selectedCategoryText: {
    color: '#FFFFFF',
  },

  needForm: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 9,
  },

  needOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 5,
  },

  needOption: {
    borderWidth: 1,
    borderColor: '#D8E0EA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 8,
  },

  selectedNeedOption: {
    backgroundColor: '#17365D',
    borderColor: '#17365D',
  },

  needOptionText: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '600',
  },

  selectedNeedOptionText: {
    color: '#FFFFFF',
  },

  needCard: {
    backgroundColor: '#F3F6FB',
    padding: 14,
    borderRadius: 9,
    marginTop: 13,
    borderLeftWidth: 4,
    borderLeftColor: '#2563EB',
  },

  needStatus: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 6,
    marginTop: 10,
  },

  needAvailable: {
    backgroundColor: '#DCFCE7',
  },

  needUnavailable: {
    backgroundColor: '#FEE2E2',
  },

  needStatusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  needAvailableText: {
    color: '#166534',
  },

  needUnavailableText: {
    color: '#991B1B',
  },

  deleteNeedButton: {
    backgroundColor: '#C0392B',
    padding: 10,
    borderRadius: 6,
    marginTop: 11,
    alignSelf: 'flex-start',
  },

  emptyText: {
    color: '#94A3B8',
    paddingVertical: 15,
    textAlign: 'center',
  },
});
