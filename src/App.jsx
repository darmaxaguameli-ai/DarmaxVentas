// src/App.jsx
import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { ClientProvider } from "./pages/Client/context/ClientContext";
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

// Auth / landing
import HomePage from "./pages/HomePage.jsx";
import Register from "./pages/Register";
import Login from "./pages/Login";
import LoginSuccess from "./pages/LoginSuccess.jsx";
import LogoutSuccess from "./pages/LogoutSuccess.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";

// Sistema de Ventas
import ProductGrid from "./pages/sistemasDeVentas/ProductGrid.jsx";
import VentaMostrador from "./pages/sistemasDeVentas/VentaMostrador.jsx";
import StartDayModal from "./pages/sistemasDeVentas/StartDayModal.jsx";
import RepartidorDashboard from "./pages/sistemasDeVentas/Repartidor/RepartidorDashboard.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminProtectedRoute from "./components/AdminProtectedRoute.jsx";
import GestionRouteGuard from "./components/GestionRouteGuard.jsx";
import { PERMISSIONS, allCrud } from "./constants/permissions.js";

// Gestión
import { GestionProvider } from "./pages/Gestion/context/GestionContext.jsx";
import GestionDashboard from "./pages/Gestion/GestionDashboard.jsx";
import Resumen from "./pages/Gestion/Resumen.jsx";
import Inventario from "./pages/Gestion/Inventario.jsx";
import Ingresos from "./pages/Gestion/Ingresos.jsx";
import Gastos from "./pages/Gestion/Gastos.jsx";
import Usuarios from "./pages/Gestion/Usuarios.jsx";
import Empleados from "./pages/Gestion/Empleados.jsx";
import RecursosHumanos from "./pages/Gestion/RecursosHumanos.jsx";
import EmpleadoDetalle from "./pages/Gestion/EmpleadoDetalle.jsx";
import Roles from "./pages/Gestion/Roles.jsx";
import Leads from "./pages/Gestion/Leads.jsx";
import Marketing from "./pages/Gestion/Marketing.jsx";
import Sistemas from "./pages/Gestion/Sistemas.jsx";
import Promociones from "./pages/Gestion/Promociones.jsx";
import Blog from "./pages/Gestion/Blog";
import Guides from "./pages/Gestion/Guides"; // Importar nuevo componente
import Legal from "./pages/Gestion/Legal";
import Instalacion from "./pages/Gestion/Instalacion.jsx";
import ShowcaseMap from "./pages/Gestion/ShowcaseMap.jsx";
import Contabilidad from "./pages/Gestion/Contabilidad.jsx";
import Vending from "./pages/Gestion/Vending.jsx";
import Compras from "./pages/Gestion/Compras.jsx";
import Fiscal from "./pages/Gestion/Fiscal.jsx";
import CRM from "./pages/Gestion/CRM.jsx";
import GestionDocumental from "./pages/Gestion/GestionDocumental.jsx";
import Configuracion from "./pages/Gestion/Configuracion.jsx";
import CotizadorDistribuidoresPage from "./pages/Gestion/CotizadorDistribuidoresPage.jsx";
import DarmaxQuote from "./pages/Gestion/DarmaxQuote.jsx";
import PublicQuoteView from "./pages/Gestion/PublicQuoteView.jsx";

// Cliente – flujo de pedidos
import OrderSelection from "./pages/Client/orders/OrderSelection.jsx";
import RefillJugStepOne from "./pages/Client/orders/RefillJugStepOne.jsx";
import RefillAssignStepTwo from "./pages/Client/orders/RefillAssignStepTwo.jsx";
import DeliveryMethodStepThree from "./pages/Client/orders/DeliveryMethodStepThree.jsx";
import OrderSummaryStepFour from "./pages/Client/orders/OrderSummaryStepFour.jsx";
import IdentifyClient from "./pages/Client/orders/IdentifyClient";
import PickupClientDataStep from "./pages/Client/orders/PickupClientDataStep.jsx";
import ClientDataConfirmation from "./pages/Client/orders/ClientDataConfirmation.jsx";
import BuyJugsStepOne from "./pages/Client/orders/BuyJugsStepOne.jsx";
import BuyJugsFillOptionStepTwo from "./pages/Client/orders/BuyJugsFillOptionStepTwo.jsx";
import BuyJugsAssignWaterStepThree from "./pages/Client/orders/BuyJugsAssignWaterStepThree.jsx";
import OrderConfirmation from "./pages/Client/orders/OrderConfirmation.jsx";
import ClientProfile from "./pages/Client/ClientProfile";
import MisPedidos from "./pages/Client/MisPedidos.jsx";
import PuntoDeVentaPage from "./pages/PuntoDeVenta/PuntoDeVentaPage.jsx";

import Maintenance from "./pages/Maintenance.jsx";
import RoleSelector from "./pages/RoleSelector.jsx";
import ForceChangePassword from "./pages/ForceChangePassword.jsx";
import ScrollToTop from "./components/common/ScrollToTop.jsx";

function App() {
  const isMaintenanceMode = import.meta.env.VITE_MAINTENANCE_MODE === 'true'; // ACTIVAR DESDE .env

  // --- Push Notification Setup ---
  const registerPush = () => {
    // Solo se ejecuta en plataformas nativas (iOS/Android)
    if (Capacitor.getPlatform() === 'web') {
      return;
    }

    // 1. Solicitar permiso para recibir notificaciones
    PushNotifications.requestPermissions().then(result => {
      if (result.receive === 'granted') {
        // Si el permiso es concedido, registrarse para recibir notificaciones
        PushNotifications.register();
      } else {
        // El usuario no concedió el permiso
        console.warn('Permiso de notificaciones no concedido.');
      }
    });

    // 2. Evento que se dispara al registrarse exitosamente
    PushNotifications.addListener('registration', (token) => {
      console.info('Token de registro Push:', token.value);
      //
      // --- TAREA CRÍTICA ---
      // Aquí debes enviar este `token.value` a tu servidor backend y
      // asociarlo con el usuario que ha iniciado sesión.
      // Ejemplo:
      // apiClient.post('/api/user/save-fcm-token', { token: token.value });
      //
    });

    // 3. Evento que se dispara si hay un error en el registro
    PushNotifications.addListener('registrationError', (error) => {
      console.error('Error en el registro de notificaciones:', JSON.stringify(error));
    });

    // 4. Evento que se dispara cuando se recibe una notificación y la app está en primer plano
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('Notificación Push recibida:', notification);
        // Usamos el toaster que ya tienes para mostrar una alerta amigable
        toast.info(notification.title, {
            description: notification.body,
            duration: 6000,
        });
    });

    // 5. Evento que se dispara cuando el usuario TOCA la notificación
    PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
        console.log('Acción de notificación Push realizada:', notification);
        // Ejemplo de cómo podrías redirigir al usuario a una página específica
        // const url = notification.notification.data.url;
        // if (url) {
        //   navigate(url);
        // }
      },
    );
  }
  // --- Fin de Push Notification Setup ---

  // Ejecutar el registro de notificaciones cuando el componente se monta
  useEffect(() => {
    registerPush();
  }, []);

  return (
    <ClientProvider>
      <Toaster richColors position="top-center" />
      <ScrollToTop />
      <Routes>
        {/* Público / Auth */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/login-success" element={<ProtectedRoute><LoginSuccess /></ProtectedRoute>} />
        <Route path="/role-selector" element={<ProtectedRoute><RoleSelector /></ProtectedRoute>} />
        <Route path="/change-password-force" element={<ProtectedRoute><ForceChangePassword /></ProtectedRoute>} />
        <Route path="/logout-success" element={<LogoutSuccess />} />
        <Route path="/registro" element={<Register />} />
        <Route path="/mapa-instalaciones" element={<ShowcaseMap />} />
        <Route path="/cotizacion/ver/:id" element={<PublicQuoteView />} />

        {/* Cliente Profile & Pedidos */}
        <Route path="/profile" element={<ProtectedRoute><ClientProfile /></ProtectedRoute>} />
        <Route path="/mis-pedidos" element={<ProtectedRoute><MisPedidos /></ProtectedRoute>} />

        {/* Punto de Venta */}
        <Route path="/punto-de-venta" element={<PuntoDeVentaPage />} />

        {/* Sistema de Ventas */}
        <Route path="/ventas/productos" element={<ProductGrid />} />
        <Route path="/ventas/mostrador" element={<ProtectedRoute permission={PERMISSIONS.ENTORNOS.POS}><VentaMostrador /></ProtectedRoute>} />
        <Route path="/repartidor/dashboard" element={<ProtectedRoute permission={PERMISSIONS.ENTORNOS.REPARTIDOR}><RepartidorDashboard /></ProtectedRoute>} />

        {/* Gestión */}
        <Route
          path="/gestion"
          element={
            <GestionProvider>
              <AdminProtectedRoute>
                <GestionDashboard />
              </AdminProtectedRoute>
            </GestionProvider>
          }
        >
          <Route index element={<Resumen />} />
          <Route path="inventario" element={<GestionRouteGuard permission={allCrud('ingenieria.inventario')}><Inventario /></GestionRouteGuard>} />
          <Route path="ingresos" element={<GestionRouteGuard permission={allCrud('finanzas.tesoreria')}><Ingresos /></GestionRouteGuard>} />
          <Route path="gastos" element={<GestionRouteGuard permission={[...allCrud('finanzas.compras'), ...allCrud('finanzas.tesoreria')]}><Gastos /></GestionRouteGuard>} />
          <Route path="usuarios" element={<GestionRouteGuard permission={[...allCrud('administracion.directorio'), ...allCrud('administracion.rrhh')]}><Usuarios /></GestionRouteGuard>} />
          <Route path="empleados" element={<GestionRouteGuard permission={allCrud('administracion.rrhh')}><Empleados /></GestionRouteGuard>} />
          <Route path="recursos-humanos" element={<GestionRouteGuard permission={allCrud('administracion.rrhh')}><RecursosHumanos /></GestionRouteGuard>} />
          <Route path="recursos-humanos/:id" element={<GestionRouteGuard permission={allCrud('administracion.rrhh')}><EmpleadoDetalle /></GestionRouteGuard>} />
          <Route path="roles" element={<GestionRouteGuard permission={allCrud('sistemas.roles')}><Roles /></GestionRouteGuard>} />
          <Route path="prospeccion" element={<GestionRouteGuard permission={allCrud('finanzas.prospeccion')}><Leads /></GestionRouteGuard>} />
          <Route path="mantenimientos" element={<GestionRouteGuard permission={allCrud('finanzas.prospeccion')}><Leads defaultTab="MANTENIMIENTO" /></GestionRouteGuard>} />
          <Route path="marketing" element={<GestionRouteGuard permission={[...allCrud('marketing.planner'), PERMISSIONS.MARKETING.PLANNER_JEFE, PERMISSIONS.MARKETING.PLANNER_COLABORADOR]}><Marketing /></GestionRouteGuard>} />
          <Route path="sistemas" element={<GestionRouteGuard permission={[...allCrud('sistemas.proyectos'), PERMISSIONS.SISTEMAS.PROYECTOS_JEFE, PERMISSIONS.SISTEMAS.PROYECTOS_COLABORADOR]}><Sistemas /></GestionRouteGuard>} />
          <Route path="promociones" element={<GestionRouteGuard permission={allCrud('marketing.promociones')}><Promociones /></GestionRouteGuard>} />
          <Route path="blog" element={<GestionRouteGuard permission={allCrud('contenido.blog')}><Blog /></GestionRouteGuard>} />
          <Route path="guias" element={<GestionRouteGuard permission={allCrud('contenido.guias')}><Guides /></GestionRouteGuard>} />
          <Route path="legal" element={<GestionRouteGuard permission={allCrud('legal.area')}><Legal /></GestionRouteGuard>} />
          <Route path="instalacion" element={<GestionRouteGuard permission={allCrud('ingenieria.instalacion')}><Instalacion /></GestionRouteGuard>} />
          <Route path="mapa-instalaciones" element={<GestionRouteGuard permission={allCrud('ingenieria.mapa')}><ShowcaseMap /></GestionRouteGuard>} />
          <Route path="contabilidad" element={<GestionRouteGuard permission={allCrud('finanzas.contabilidad')}><Contabilidad /></GestionRouteGuard>} />
          <Route path="vending" element={<GestionRouteGuard permission={allCrud('operaciones.vending')}><Vending /></GestionRouteGuard>} />
          <Route path="compras" element={<GestionRouteGuard permission={allCrud('finanzas.compras')}><Compras /></GestionRouteGuard>} />
          <Route path="fiscal" element={<GestionRouteGuard permission={allCrud('finanzas.fiscal')}><Fiscal /></GestionRouteGuard>} />
          <Route path="crm" element={<GestionRouteGuard permission={allCrud('finanzas.crm')}><CRM /></GestionRouteGuard>} />
          <Route path="documentos" element={<GestionRouteGuard permission={allCrud('legal.documentos')}><GestionDocumental /></GestionRouteGuard>} />
          <Route path="configuracion" element={<GestionRouteGuard permission={[...allCrud('administracion.configuracion'), PERMISSIONS.ADMINISTRACION.CONFIGURACION_FONDO, ...allCrud('administracion.articulosventa')]}><Configuracion /></GestionRouteGuard>} />
          <Route path="cotizador" element={<GestionRouteGuard permission={allCrud('cotizadores.clientes')}><DarmaxQuote /></GestionRouteGuard>} />
          <Route path="cotizador-distribuidores" element={<GestionRouteGuard permission={allCrud('cotizadores.distribucion')}><CotizadorDistribuidoresPage /></GestionRouteGuard>} />
        </Route>

        {/* Cliente – flujo de pedidos */}
        <Route path="/pedidos" element={<OrderSelection />} />
        <Route path="/pedidos/rellenar" element={<RefillJugStepOne />} />
        <Route path="/pedidos/rellenar/asignar" element={<RefillAssignStepTwo />} />
        <Route path="/pedidos/rellenar/entrega" element={<DeliveryMethodStepThree />} />
        <Route path="/pedidos/rellenar/resumen" element={<OrderSummaryStepFour />} />
        <Route path="/pedidos/identificar" element={<IdentifyClient />} />
        <Route path="/pedidos/rellenar/datos-cliente" element={<PickupClientDataStep />} />
        <Route path="/pedidos/rellenar/datos-confirmados" element={<ClientDataConfirmation />}/>
        <Route path="/pedidos/comprar" element={<BuyJugsStepOne />} />
        <Route path="/pedidos/comprar/opcion-llenado" element={<BuyJugsFillOptionStepTwo />} />
        <Route path="/pedidos/comprar/asignar-agua" element={<BuyJugsAssignWaterStepThree />} />
        <Route path="/pedidos/confirmado" element={<OrderConfirmation />} />

        {/* Mantenimiento */}
        <Route path="/mantenimiento" element={<Maintenance />} />
      </Routes>
    </ClientProvider>
  );
}

export default App;
