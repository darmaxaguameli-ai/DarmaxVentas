// src/App.jsx
import { useEffect, lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { ClientProvider } from "./pages/Client/context/ClientContext";
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

// Core / arranque ligero
import HomePage from "./pages/HomePage.jsx";
import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminProtectedRoute from "./components/AdminProtectedRoute.jsx";
import GestionRouteGuard from "./components/GestionRouteGuard.jsx";
import { PERMISSIONS, allCrud } from "./constants/permissions.js";
import ScrollToTop from "./components/common/ScrollToTop.jsx";
import PWAInstallPrompt from "./components/common/PWAInstallPrompt.jsx";
import { GestionProvider } from "./pages/Gestion/context/GestionContext.jsx";

// Auth secundario (lazy)
const Register = lazy(() => import("./pages/Register"));
const LoginSuccess = lazy(() => import("./pages/LoginSuccess.jsx"));
const LogoutSuccess = lazy(() => import("./pages/LogoutSuccess.jsx"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.jsx"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail.jsx"));
const Maintenance = lazy(() => import("./pages/Maintenance.jsx"));
const RoleSelector = lazy(() => import("./pages/RoleSelector.jsx"));
const ForceChangePassword = lazy(() => import("./pages/ForceChangePassword.jsx"));

// Sistema de Ventas / POS / Repartidor (lazy)
const ProductGrid = lazy(() => import("./pages/sistemasDeVentas/ProductGrid.jsx"));
const VentaMostrador = lazy(() => import("./pages/sistemasDeVentas/VentaMostrador.jsx"));
const RepartidorDashboard = lazy(() => import("./pages/sistemasDeVentas/Repartidor/RepartidorDashboard.jsx"));
const PuntoDeVentaPage = lazy(() => import("./pages/PuntoDeVenta/PuntoDeVentaPage.jsx"));

// Gestión — cada módulo en su propio chunk (PDF, Mapas y Gráficas solo se cargan al abrirse)
const GestionDashboard = lazy(() => import("./pages/Gestion/GestionDashboard.jsx"));
const Resumen = lazy(() => import("./pages/Gestion/Resumen.jsx"));
const Inventario = lazy(() => import("./pages/Gestion/Inventario.jsx"));
const Ingresos = lazy(() => import("./pages/Gestion/Ingresos.jsx"));
const Gastos = lazy(() => import("./pages/Gestion/Gastos.jsx"));
const Usuarios = lazy(() => import("./pages/Gestion/Usuarios.jsx"));
const Empleados = lazy(() => import("./pages/Gestion/Empleados.jsx"));
const RecursosHumanos = lazy(() => import("./pages/Gestion/RecursosHumanos.jsx"));
const EmpleadoDetalle = lazy(() => import("./pages/Gestion/EmpleadoDetalle.jsx"));
const Roles = lazy(() => import("./pages/Gestion/Roles.jsx"));
const Leads = lazy(() => import("./pages/Gestion/Leads.jsx"));
const Marketing = lazy(() => import("./pages/Gestion/Marketing.jsx"));
const Sistemas = lazy(() => import("./pages/Gestion/Sistemas.jsx"));
const Promociones = lazy(() => import("./pages/Gestion/Promociones.jsx"));
const Blog = lazy(() => import("./pages/Gestion/Blog"));
const Guides = lazy(() => import("./pages/Gestion/Guides"));
const Legal = lazy(() => import("./pages/Gestion/Legal"));
const Instalacion = lazy(() => import("./pages/Gestion/Instalacion.jsx"));
const ShowcaseMap = lazy(() => import("./pages/Gestion/ShowcaseMap.jsx"));
const Contabilidad = lazy(() => import("./pages/Gestion/Contabilidad.jsx"));
const Vending = lazy(() => import("./pages/Gestion/Vending.jsx"));
const Compras = lazy(() => import("./pages/Gestion/Compras.jsx"));
const Fiscal = lazy(() => import("./pages/Gestion/Fiscal.jsx"));
const CRM = lazy(() => import("./pages/Gestion/CRM.jsx"));
const GestionDocumental = lazy(() => import("./pages/Gestion/GestionDocumental.jsx"));
const Configuracion = lazy(() => import("./pages/Gestion/Configuracion.jsx"));
const CotizadorDistribuidoresPage = lazy(() => import("./pages/Gestion/CotizadorDistribuidoresPage.jsx"));
const DarmaxQuote = lazy(() => import("./pages/Gestion/DarmaxQuote.jsx"));
const PublicQuoteView = lazy(() => import("./pages/Gestion/PublicQuoteView.jsx"));

// Cliente – flujo de pedidos (lazy)
const OrderSelection = lazy(() => import("./pages/Client/orders/OrderSelection.jsx"));
const RefillJugStepOne = lazy(() => import("./pages/Client/orders/RefillJugStepOne.jsx"));
const RefillAssignStepTwo = lazy(() => import("./pages/Client/orders/RefillAssignStepTwo.jsx"));
const DeliveryMethodStepThree = lazy(() => import("./pages/Client/orders/DeliveryMethodStepThree.jsx"));
const OrderSummaryStepFour = lazy(() => import("./pages/Client/orders/OrderSummaryStepFour.jsx"));
const IdentifyClient = lazy(() => import("./pages/Client/orders/IdentifyClient"));
const PickupClientDataStep = lazy(() => import("./pages/Client/orders/PickupClientDataStep.jsx"));
const ClientDataConfirmation = lazy(() => import("./pages/Client/orders/ClientDataConfirmation.jsx"));
const BuyJugsStepOne = lazy(() => import("./pages/Client/orders/BuyJugsStepOne.jsx"));
const BuyJugsFillOptionStepTwo = lazy(() => import("./pages/Client/orders/BuyJugsFillOptionStepTwo.jsx"));
const BuyJugsAssignWaterStepThree = lazy(() => import("./pages/Client/orders/BuyJugsAssignWaterStepThree.jsx"));
const OrderConfirmation = lazy(() => import("./pages/Client/orders/OrderConfirmation.jsx"));
const ClientProfile = lazy(() => import("./pages/Client/ClientProfile"));
const MisPedidos = lazy(() => import("./pages/Client/MisPedidos.jsx"));

const PageLoader = () => (
  <div className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-3 p-6">
    <div className="w-9 h-9 rounded-full border-3 border-primary/20 border-t-primary animate-spin" />
    <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Cargando...</span>
  </div>
);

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
      <PWAInstallPrompt />
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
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
      </Suspense>
    </ClientProvider>
  );
}

export default App;
