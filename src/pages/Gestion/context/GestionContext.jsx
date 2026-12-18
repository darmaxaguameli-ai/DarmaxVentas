import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useEffect,
} from "react";
import { useAuth } from "../../../context/AuthContext";
import { PERMISSIONS } from "../../../constants/permissions";
import Swal from 'sweetalert2';
import {
  // Product
  fetchProducts as apiFetchProducts,
  createProduct as apiCreateProduct,
  updateProduct as apiUpdateProduct,
  deleteProduct as apiDeleteProduct,
  // User (Personal / Colaboradores)
  fetchUsers as apiFetchUsers,
  fetchRoles as apiFetchRoles,
  createUser as apiCreateUser,
  updateUser as apiUpdateUser,
  deleteUser as apiDeleteUser,
  // Clients (CRM / Directorio)
  fetchClients as apiFetchClients,
  createClient as apiCreateClient,
  updateClient as apiUpdateClient,
  deleteClient as apiDeleteClient,
  // Income
  fetchIncomes as apiFetchIncomes,
  createIncome as apiCreateIncome,
  updateIncome as apiUpdateIncome,
  deleteIncome as apiDeleteIncome,
  // Expense
  fetchExpenses as apiFetchExpenses,
  createExpense as apiCreateExpense,
  updateExpense as apiUpdateExpense,
  deleteExpense as apiDeleteExpense,
  // Business Config
  fetchWaterTypes as apiFetchWaterTypes,
  createWaterType as apiCreateWaterType,
  updateWaterType as apiUpdateWaterType,
  deleteWaterType as apiDeleteWaterType,
  fetchServicePrices as apiFetchServicePrices,
  createServicePrice as apiCreateServicePrice,
  updateServicePrice as apiUpdateServicePrice,
  deleteServicePrice as apiDeleteServicePrice,
  fetchJugBrands as apiFetchJugBrands,
  createJugBrand as apiCreateJugBrand,
  updateJugBrand as apiUpdateJugBrand,
  deleteJugBrand as apiDeleteJugBrand,
  reorderJugBrands as apiReorderJugBrands,
  // Empleados
  fetchEmpleados as apiFetchEmpleados,
  createEmpleado as apiCreateEmpleado,
  updateEmpleado as apiUpdateEmpleado,
  deleteEmpleado as apiDeleteEmpleado,
  // Logistics (Franchise & Store)
  fetchFranchises as apiFetchFranchises,
  createFranchise as apiCreateFranchise,
  updateFranchise as apiUpdateFranchise,
  deleteFranchise as apiDeleteFranchise,
  fetchStores as apiFetchStores,
  createStore as apiCreateStore,
  updateStore as apiUpdateStore,
  deleteStore as apiDeleteStore,
  // Instalaciones y Modelos
  fetchInstallationModels as apiFetchInstallationModels,
  createInstallationModel as apiCreateInstallationModel,
  updateInstallationModel as apiUpdateInstallationModel,
  deleteInstallationModel as apiDeleteInstallationModel,
  // Materiales de Instalación (BD Separada)
  fetchInstallationMaterials as apiFetchInstallationMaterials,
  createInstallationMaterial as apiCreateInstallationMaterial,
  updateInstallationMaterial as apiUpdateInstallationMaterial,
  deleteInstallationMaterial as apiDeleteInstallationMaterial,
} from "../../../api/apiClient";

export const GestionContext = createContext(null);

export const useGestion = () => {
  const context = useContext(GestionContext);
  if (!context) {
    throw new Error("useGestion must be used within a GestionProvider");
  }
  return context;
};

const initialState = {
  inventory: [], // Productos de Venta (POS)
  installationMaterials: [], // Materiales de Instalación (BD Separada)
  users: [], // Personal y Colaboradores
  clients: [], // Clientes dedicados (CRM)
  roles: [], 
  income: [],
  expenses: [],
  waterTypes: [],
  servicePrices: [],
  jugBrands: [],
  empleados: [],
  franchises: [],
  stores: [],
  installationModels: [], // Nuevo
  loading: true,
  error: null,
};

const gestionReducer = (state, action) => {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload, error: null };
    case "SET_ERROR":
      return { ...state, loading: false, error: action.payload };
    case "SET_INITIAL_DATA":
      return {
        ...state,
        inventory: action.payload.inventory || state.inventory,
        installationMaterials: action.payload.installationMaterials || state.installationMaterials,
        users: action.payload.users || state.users,
        clients: action.payload.clients || state.clients,
        roles: action.payload.roles || state.roles,
        income: action.payload.income || state.income,
        expenses: action.payload.expenses || state.expenses,
        waterTypes: action.payload.waterTypes || state.waterTypes,
        servicePrices: action.payload.servicePrices || state.servicePrices,
        jugBrands: action.payload.jugBrands || state.jugBrands,
        empleados: action.payload.empleados || state.empleados,
        franchises: action.payload.franchises || state.franchises,
        stores: action.payload.stores || state.stores,
        installationModels: action.payload.installationModels || state.installationModels, // Nuevo
        loading: false,
      };
    default:
      return state;
  }
};


export const GestionProvider = ({ children }) => {
  const [state, dispatch] = useReducer(gestionReducer, initialState);
  const { isAuthenticated, loading: authLoading, hasPermission } = useAuth();

  const fetchManagementData = useCallback(async () => {
    if (!isAuthenticated) return;

    dispatch({ type: "SET_LOADING", payload: true });

    // Helper tolerante a fallos: un 403 en un módulo ajeno NUNCA debe romper la carga del resto
    const safeFetch = (fn, allowed = true, fallback = []) => {
      if (!allowed) return Promise.resolve(fallback);
      return fn().catch((err) => {
        console.warn("[GestionContext] Omitiendo carga no autorizada o fallida:", err?.message || err);
        return fallback;
      });
    };

    const canFetchUsers = hasPermission([
      PERMISSIONS.RESUMEN.ACCESO,
      PERMISSIONS.ADMINISTRACION.DIRECTORIO,
      PERMISSIONS.ADMINISTRACION.RRHH,
      PERMISSIONS.SISTEMAS.ACCESO,
      PERMISSIONS.SISTEMAS.ROLES,
      PERMISSIONS.SISTEMAS.PROYECTOS,
      PERMISSIONS.SISTEMAS.PROYECTOS_JEFE,
      PERMISSIONS.SISTEMAS.PROYECTOS_COLABORADOR,
      PERMISSIONS.MARKETING.PLANNER,
      PERMISSIONS.MARKETING.PLANNER_JEFE,
      PERMISSIONS.MARKETING.PLANNER_COLABORADOR,
      PERMISSIONS.CONTENIDO.BLOG,
    ]);

    const canFetchFinances = hasPermission([
      PERMISSIONS.RESUMEN.ACCESO,
      PERMISSIONS.FINANZAS.TESORERIA,
      PERMISSIONS.FINANZAS.COMPRAS,
      PERMISSIONS.FINANZAS.CONTABILIDAD,
    ]);

    const canFetchInstallationModels = hasPermission([
      PERMISSIONS.INGENIERIA.INSTALACION,
      PERMISSIONS.INGENIERIA.INVENTARIO,
      PERMISSIONS.COTIZADORES.CLIENTES,
      PERMISSIONS.COTIZADORES.DISTRIBUCION,
    ]);

    try {
      const [
        inventory,
        installationMaterials,
        users,
        roles,
        income,
        expenses,
        waterTypes,
        servicePrices,
        jugBrands,
        empleados,
        franchises,
        stores,
        installationModels,
        clients,
      ] = await Promise.all([
        safeFetch(apiFetchProducts, true),
        safeFetch(apiFetchInstallationMaterials, true),
        safeFetch(apiFetchUsers, canFetchUsers),
        safeFetch(apiFetchRoles, true),
        safeFetch(apiFetchIncomes, canFetchFinances),
        safeFetch(apiFetchExpenses, canFetchFinances),
        safeFetch(apiFetchWaterTypes, true),
        safeFetch(apiFetchServicePrices, true),
        safeFetch(apiFetchJugBrands, true),
        safeFetch(apiFetchEmpleados, true),
        safeFetch(apiFetchFranchises, true),
        safeFetch(apiFetchStores, true),
        safeFetch(apiFetchInstallationModels, canFetchInstallationModels),
        safeFetch(apiFetchClients, true),
      ]);

      dispatch({
        type: "SET_INITIAL_DATA",
        payload: {
          inventory,
          installationMaterials,
          users,
          roles,
          income,
          expenses,
          waterTypes,
          servicePrices,
          jugBrands,
          empleados,
          franchises,
          stores,
          installationModels,
          clients,
        },
      });
    } catch (error) {
      dispatch({ type: "SET_ERROR", payload: error.message });
    }
  }, [isAuthenticated, hasPermission]);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchManagementData();
    }
  }, [authLoading, isAuthenticated, fetchManagementData]);

  const createCrudActions = (modelName, api, label) => ({
    [`add${label || modelName}`]: useCallback(async (data) => {
      try {
        const newRecord = await api[`create${modelName}`](data);
        await fetchManagementData();
        return newRecord;
      } catch (error) {
        Swal.fire('Error', `Error al añadir: ${error.message}`, 'error');
        throw error;
      }
    }, [fetchManagementData]),
    [`update${label || modelName}`]: useCallback(async (id, data) => {
      try {
        const updatedRecord = await api[`update${modelName}`](id, data);
        await fetchManagementData();
        return updatedRecord;
      } catch (error) {
        Swal.fire('Error', `Error al actualizar: ${error.message}`, 'error');
        throw error;
      }
    }, [fetchManagementData]),
    [`delete${label || modelName}`]: useCallback(async (id) => {
      try {
        await api[`delete${modelName}`](id);
        await fetchManagementData();
      } catch (error) {
        Swal.fire('Error', `Error al eliminar: ${error.message}`, 'error');
        throw error;
      }
    }, [fetchManagementData]),
  });

  const productActions = createCrudActions('Product', { createProduct: apiCreateProduct, updateProduct: apiUpdateProduct, deleteProduct: apiDeleteProduct });
  
  // Acciones para CLIENTES (Ahora conectados directamente a la API de Cliente)
  const clientActions = createCrudActions('Client', { createClient: apiCreateClient, updateClient: apiUpdateClient, deleteClient: apiDeleteClient }, 'Client');
  
  const waterTypeActions = createCrudActions('WaterType', { createWaterType: apiCreateWaterType, updateWaterType: apiUpdateWaterType, deleteWaterType: apiDeleteWaterType });
  const servicePriceActions = createCrudActions('ServicePrice', { createServicePrice: apiCreateServicePrice, updateServicePrice: apiUpdateServicePrice, deleteServicePrice: apiDeleteServicePrice });
  const jugBrandActions = {
    ...createCrudActions('JugBrand', { createJugBrand: apiCreateJugBrand, updateJugBrand: apiUpdateJugBrand, deleteJugBrand: apiDeleteJugBrand }),
    reorderJugBrands: useCallback(async (orderedIds) => {
      try {
        const result = await apiReorderJugBrands(orderedIds);
        await fetchManagementData();
        return result;
      } catch (error) {
        Swal.fire('Error', `Error al reordenar: ${error.message}`, 'error');
        throw error;
      }
    }, [fetchManagementData])
  };
  const expenseActions = createCrudActions('Expense', { createExpense: apiCreateExpense, updateExpense: apiUpdateExpense, deleteExpense: apiDeleteExpense });
  const incomeActions = createCrudActions('Income', { createIncome: apiCreateIncome, updateIncome: apiUpdateIncome, deleteIncome: apiDeleteIncome });
  
  const empleadoActions = {
    ...createCrudActions('Empleado', { 
        createEmpleado: apiCreateEmpleado, 
        updateEmpleado: apiUpdateEmpleado, 
        deleteEmpleado: apiDeleteEmpleado 
    }),
    addEmpleado: useCallback(async (data) => {
        try {
            let userId = data.userId;
            if (data._createAccount) {
                const userPayload = {
                    name: data.nombreCompleto,
                    email: data._createAccount.email,
                    password: data._createAccount.password,
                    roleIds: data._createAccount.roleIds,
                    sexo: data._createAccount.sexo,
                    storeId: data._createAccount.storeId, // ✅ Vincular sucursal
                    type: 'COLABORADOR', // ✅ Asegurar que el backend sepa que es colaborador
                    phone: data.telefono,
                    street: data.street,
                    neighborhood: data.neighborhood,
                    city: data.city,
                    postalCode: data.postalCode
                };
                const newUser = await apiCreateUser(userPayload);
                userId = newUser.id;
            }
            const { _createAccount, ...empleadoPayload } = data;
            const finalPayload = { ...empleadoPayload, userId };
            const newEmpleado = await apiCreateEmpleado(finalPayload);
            await fetchManagementData();
            Swal.fire('Éxito', 'Personal registrado correctamente.', 'success');
            return newEmpleado;
        } catch (error) {
            console.error("Error en alta de personal:", error);
            Swal.fire('Error', `No se pudo completar el registro: ${error.response?.data?.error || error.message}`, 'error');
            throw error;
        }
    }, [fetchManagementData]),
    updateEmpleado: useCallback(async (id, data) => {
        try {
            // Actualizar cuenta de usuario si está vinculada
            if (data.userId && data.roleIds) {
                const userPayload = {
                    name: data.nombreCompleto,
                    email: data.emailPersonal,
                    sexo: data.sexo,
                    roleIds: data.roleIds,
                    storeId: data.storeId || null,
                    phone: data.telefono,
                    street: data.street,
                    neighborhood: data.neighborhood,
                    city: data.city,
                    postalCode: data.postalCode
                };
                if (data.newPassword) {
                    userPayload.password = data.newPassword;
                }
                await apiUpdateUser(data.userId, userPayload);
            } else if (!data.userId && data._createAccount) {
                // Si antes no tenía cuenta y ahora le habilitaron el acceso
                const userPayload = {
                    name: data.nombreCompleto,
                    email: data._createAccount.email,
                    password: data._createAccount.password,
                    roleIds: data._createAccount.roleIds,
                    sexo: data._createAccount.sexo,
                    storeId: data._createAccount.storeId,
                    type: 'COLABORADOR',
                    phone: data.telefono,
                    street: data.street,
                    neighborhood: data.neighborhood,
                    city: data.city,
                    postalCode: data.postalCode
                };
                const newUser = await apiCreateUser(userPayload);
                data.userId = newUser.id;
            }

            const { _createAccount, newPassword, ...empleadoPayload } = data;
            const updatedRecord = await apiUpdateEmpleado(id, empleadoPayload);
            await fetchManagementData();
            Swal.fire('Éxito', 'Expediente actualizado exitosamente.', 'success');
            return updatedRecord;
        } catch (error) {
            console.error("Error al actualizar empleado:", error);
            Swal.fire('Error', `Error al actualizar: ${error.message}`, 'error');
            throw error;
        }
    }, [fetchManagementData])
  };

  const franchiseActions = createCrudActions('Franchise', { createFranchise: apiCreateFranchise, updateFranchise: apiUpdateFranchise, deleteFranchise: apiDeleteFranchise });
  const storeActions = createCrudActions('Store', { createStore: apiCreateStore, updateStore: apiUpdateStore, deleteStore: apiDeleteStore });
  const installationModelActions = createCrudActions('InstallationModel', { createInstallationModel: apiCreateInstallationModel, updateInstallationModel: apiUpdateInstallationModel, deleteInstallationModel: apiDeleteInstallationModel });
  const installationMaterialActions = createCrudActions('InstallationMaterial', { createInstallationMaterial: apiCreateInstallationMaterial, updateInstallationMaterial: apiUpdateInstallationMaterial, deleteInstallationMaterial: apiDeleteInstallationMaterial });

  const value = {
    state,
    fetchManagementData,
    ...productActions,
    ...installationMaterialActions, // addInstallationMaterial, updateInstallationMaterial, deleteInstallationMaterial
    ...clientActions, // Esto proporciona addClient, updateClient, deleteClient
    ...waterTypeActions,
    ...servicePriceActions,
    ...jugBrandActions,
    ...expenseActions,
    ...incomeActions,
    ...empleadoActions,
    ...franchiseActions,
    ...storeActions,
    ...installationModelActions,
  };

  return (
    <GestionContext.Provider value={value}>
      {children}
    </GestionContext.Provider>
  );
};
