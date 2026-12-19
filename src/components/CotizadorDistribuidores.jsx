import React, { useMemo, useState } from "react";
import { PRODUCTS_BY_PROVIDER, PROVIDERS } from "../catalog/catalogIndex";
import { PDFDownloadLink, PDFViewer } from "@react-pdf/renderer";
import CotizadorDistribuidoresPDF from "../pages/Gestion/components/pdf/CotizadorDistribuidoresPDF";
import Swal from "sweetalert2";
import { createSolicitud, fetchSolicitudByFolio, updateSolicitud, fetchSolicitudes, deleteSolicitud } from "@/api/apiClient";
import DraggableBottomSheet from "./common/DraggableBottomSheet";

const todayMX = () => {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = d.getFullYear();
  return `${dd}/${mm}/${yy}`;
};

// Seccion y money se mantienen para su uso general y dentro del PDF
function Seccion({ titulo, children }) {
  return (
    <div className="bg-white/85 border border-black/10 rounded-xl p-4 overflow-hidden">
      <div className="text-sm font-semibold mb-2">{titulo}</div>
      <div className="text-sm">{children}</div>
    </div>
  );
}

function money(n) {
  const num = Number(n || 0);
  return `$${num.toFixed(2)}`;
}

const SectionTitle = ({ children }) => (
    <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-3 border-b border-gray-100 dark:border-gray-700 pb-2">
        {children}
    </h3>
);

const InputGroup = ({ label, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
        <input
            {...props}
            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
        />
    </div>
);

const ProviderPriceList = ({ products, providerId, onAddToQuote }) => {
    if (!products || products.length === 0) {
        return (
            <div className="text-center py-4">
                <p className="text-gray-400 dark:text-gray-500 text-sm">No hay productos definidos para este proveedor.</p>
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 max-h-80 sm:max-h-96 overflow-y-auto overscroll-contain">
            {/* Vista Móvil: Tarjetas táctiles sin recorte horizontal */}
            <div className="sm:hidden divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-900">
                {products.map((product) => {
                    const providerDetails = product.proveedores?.[providerId];
                    if (!providerDetails) return null;

                    return (
                        <div key={product.id} className="p-3 flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-gray-900 dark:text-white leading-snug break-words">
                                    {product.internoNombre}
                                </p>
                                {providerDetails.nombre && (
                                    <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                                        {providerDetails.nombre}
                                    </p>
                                )}
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                    {(providerDetails.sku || providerDetails.clave) && (
                                        <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">
                                            {providerDetails.sku || providerDetails.clave}
                                        </span>
                                    )}
                                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                                        {money(providerDetails.precio)}
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => onAddToQuote(product.id)}
                                className="shrink-0 px-3 py-2 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-white font-black text-xs active:scale-95 transition-all"
                            >
                                + Agregar
                            </button>
                        </div>
                    );
                })}
            </div>

            {/* Vista Escritorio: Tabla con scroll horizontal seguro */}
            <div className="hidden sm:block overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                        <tr>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Producto</th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">SKU/Clave</th>
                            <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Precio</th>
                            <th scope="col" className="relative px-4 py-3">
                                <span className="sr-only">Agregar</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                        {products.map((product) => {
                            const providerDetails = product.proveedores?.[providerId];
                            if (!providerDetails) return null;

                            return (
                                <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                                    <td className="px-4 py-3">
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">{product.internoNombre}</div>
                                        <div className="text-xs text-gray-500">{providerDetails.nombre || ''}</div>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{providerDetails.sku || providerDetails.clave}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium text-gray-900 dark:text-white">{money(providerDetails.precio)}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                                        <button
                                            type="button"
                                            onClick={() => onAddToQuote(product.id)}
                                            className="text-primary hover:text-primary-dark font-bold text-xs"
                                        >
                                            + AGREGAR
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const FolioListModal = ({ folios, isLoading, onClose, onLoad, onDelete }) => {
    return (
        <DraggableBottomSheet
            isOpen={true}
            onClose={onClose}
            expandable={true}
            maxWidth="max-w-4xl"
            sheetClassName="bg-white dark:bg-gray-800"
        >
                <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 shrink-0">
                    <h3 className="text-lg font-bold">Folios Guardados</h3>
                    <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                        <span className="material-symbols-outlined">close</span>
                    </button>
                </div>
                <div className="overflow-y-auto overscroll-contain custom-scrollbar flex-1 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
                    {isLoading ? (
                        <div className="p-8 text-center">Cargando folios...</div>
                    ) : !folios || folios.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No se encontraron folios guardados.</div>
                    ) : (
                        <>
                            {/* Vista Móvil de Folios */}
                            <div className="sm:hidden p-3 space-y-2.5">
                                {folios.map(folio => (
                                    <div key={folio.id} className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-700 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono font-black text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                                                    #{String(folio.folio).padStart(4, '0')}
                                                </span>
                                                <span className="text-[11px] text-gray-500">
                                                    {folio.fecha ? new Date(folio.fecha).toLocaleDateString('es-MX') : ''}
                                                </span>
                                            </div>
                                            <p className="text-xs font-bold text-gray-900 dark:text-white truncate mt-1">
                                                {folio.billingInfo?.nombre || 'N/A'}
                                            </p>
                                            <p className="text-[11px] text-gray-500 truncate">{folio.providerLabel}</p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button type="button" onClick={() => onLoad(folio.folio)} className="px-3 py-2 rounded-xl bg-primary text-white text-xs font-bold active:scale-95">Cargar</button>
                                            <button type="button" onClick={() => onDelete(folio.id)} className="p-2 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 active:scale-95" aria-label="Borrar">
                                                <span className="material-symbols-outlined text-base">delete</span>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Vista Escritorio de Folios */}
                            <div className="hidden sm:block overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                    <thead className="bg-gray-50 dark:bg-gray-900 sticky top-0">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Folio</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cliente</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Proveedor</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                        {folios.map(folio => (
                                            <tr key={folio.id}>
                                                <td className="px-6 py-4 whitespace-nowrap font-mono font-bold">#{String(folio.folio).padStart(4, '0')}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">{folio.billingInfo?.nombre || 'N/A'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">{folio.providerLabel}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">{folio.fecha ? new Date(folio.fecha).toLocaleDateString('es-MX') : ''}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                    <button type="button" onClick={() => onLoad(folio.folio)} className="btn-secondary py-1 px-3 text-xs">Cargar</button>
                                                    <button type="button" onClick={() => onDelete(folio.id)} className="btn-danger py-1 px-3 text-xs">Borrar</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
        </DraggableBottomSheet>
    );
};

export default function CotizadorDistribuidores() {
  const [mode, setMode] = useState("pedido"); // cotizacion | pedido
  const [providerFilter, setProviderFilter] = useState(PROVIDERS[0]?.id || "jimaja");
  const [searchTerm, setSearchTerm] = useState("");
  const [folioList, setFolioList] = useState([]);
  const [isFolioListVisible, setIsFolioListVisible] = useState(false);
  const [loadingFolios, setLoadingFolios] = useState(false);

  const handleNewSolicitud = () => {
    setSavedSolicitud(null);
    setItemsCotizacion([]);
    setBillingInfo({
      nombre: "SOLUCIONES ESTRATEGICAS MAXDAR",
      rfc: "SEM240517KF2",
      cp: "57170",
      regimenFiscal: "Régimen Simplificado de Confianza",
    });
    setNotes(defaultNotes);
    setFecha(todayMX());
    setSearchFolio("");
    setProviderFilter(PROVIDERS[0]?.id || "jimaja");
    Swal.fire("Limpiado", "Puedes crear una nueva solicitud.", "info");
  };

  const handleOpenFolioList = async () => {
      setIsFolioListVisible(true);
      setLoadingFolios(true);
      try {
          const data = await fetchSolicitudes();
          setFolioList(data);
      } catch (error) {
          Swal.fire("Error", "No se pudieron cargar los folios guardados.", "error");
      } finally {
          setLoadingFolios(false);
      }
  };

  const handleDeleteSolicitud = async (id) => {
      const result = await Swal.fire({
          title: '¿Estás seguro?',
          text: "¡No podrás revertir esto!",
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#3085d6',
          cancelButtonColor: '#d33',
          confirmButtonText: 'Sí, ¡bórralo!',
          cancelButtonText: 'Cancelar'
      });

      if (result.isConfirmed) {
          try {
              await deleteSolicitud(id);
              Swal.fire('¡Borrado!', 'La solicitud ha sido borrada.', 'success');
              setFolioList(prev => prev.filter(f => f.id !== id));
          } catch (error) {
              Swal.fire('Error', 'No se pudo borrar la solicitud.', 'error');
          }
      }
  };
  
  const handleLoadSolicitud = (folioNum) => {
    setSearchFolio(String(folioNum));
    setIsFolioListVisible(false);
    handleFetchSolicitud(folioNum);
  };

  const handleProviderChange = (e) => {
    setProviderFilter(e.target.value);
    setItemsCotizacion([]); // Limpiar para evitar inconsistencias
  };

  const PRODUCTS = PRODUCTS_BY_PROVIDER[providerFilter] ?? [];

  const filteredProducts = useMemo(() => {
    if (!searchTerm) {
      return PRODUCTS;
    }
    const searchTermLower = searchTerm.toLowerCase();
    return PRODUCTS.filter(p => {
        const providerDetails = p.proveedores?.[providerFilter];

        const internalNameMatch = p.internoNombre?.toLowerCase().includes(searchTermLower);
        const providerNameMatch = providerDetails?.nombre?.toLowerCase().includes(searchTermLower);
        const skuMatch = providerDetails?.sku?.toLowerCase().includes(searchTermLower);
        const claveMatch = providerDetails?.clave?.toLowerCase().includes(searchTermLower);

        return Boolean(internalNameMatch || providerNameMatch || skuMatch || claveMatch);
    });
  }, [PRODUCTS, providerFilter, searchTerm]);

  const providerLabel = useMemo(() => {
    return PROVIDERS.find((p) => p.id === providerFilter)?.label ?? providerFilter;
  }, [providerFilter]);

  // Nuevo estado para los ítems de la cotización
  const [itemsCotizacion, setItemsCotizacion] = useState([]); // [{ id: uniqueId, productId: '...', qty: 1 }]

  const [fecha, setFecha] = useState(todayMX());
  const defaultNotes = "Favor de enviar la facturación al siguiente correo: facturacion@darmaxagua.mx c.c.p. a administracion@darmaxagua.mx";
  const [notes, setNotes] = useState(defaultNotes);

  const [savedSolicitud, setSavedSolicitud] = useState(null); // Almacena la solicitud guardada con folio
  const [isSaving, setIsSaving] = useState(false);
  const [searchFolio, setSearchFolio] = useState("");

  const [billingInfo, setBillingInfo] = useState({
    nombre: "SOLUCIONES ESTRATEGICAS MAXDAR",
    rfc: "SEM240517KF2",
    cp: "57170",
    regimenFiscal: "Régimen Simplificado de Confianza",
  });

  const updateCotizacionItem = (id, field, value) => {
    setItemsCotizacion((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };
  
  const handleAddToQuote = (productId) => {
    const existingItem = itemsCotizacion.find(item => item.productId === productId);
    if (existingItem) {
        updateCotizacionItem(existingItem.id, 'qty', existingItem.qty + 1);
    } else {
        setItemsCotizacion(prev => [...prev, { id: Date.now(), productId: productId, qty: 1 }]);
    }
  };

  const removeCotizacionItem = (id) => {
    setItemsCotizacion((prev) => prev.filter((item) => item.id !== id));
  };

  // Mapear itemsCotizacion a su versión expandida con detalles del producto y proveedor
  const expandedItemsCotizacion = useMemo(() => {
    const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
    return itemsCotizacion
      .map((item) => {
        const product = byId[item.productId]; // Puede ser undefined si productId está vacío o es inválido

        if (!product || !item.productId) {
          return null; // No debería pasar con el nuevo flujo
        }

        const prov = product.proveedores?.[providerFilter];
        return {
          ...item,
          productDetails: product, // Detalles internos del producto
          proveedorDetails: {
            // Detalles específicos del proveedor
            nombre: prov?.nombre ?? "-",
            clave: prov?.clave ?? prov?.sku ?? "-",
            precio: prov?.precio ?? 0,
          },
        };
      }).filter(Boolean);
  }, [itemsCotizacion, PRODUCTS, providerFilter]);

  // Esta será la lista final de ítems para el PDF
  const finalItemsForPdf = useMemo(() => {
    return expandedItemsCotizacion.map((item) => ({
      productId: item.productId,
      internoNombre: item.productDetails?.internoNombre ?? "-",
      unidad: item.productDetails?.unidad ?? "-",
      qty: item.qty,
      proveedorNombre: item.proveedorDetails.nombre,
      clave: item.proveedorDetails.clave,
      precio: item.proveedorDetails.precio,
    }));
  }, [expandedItemsCotizacion]);

  const handleBillingInfoChange = (field) => (e) => {
    setBillingInfo((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleFetchSolicitud = async (folioOverride) => {
    const folioToFetch = folioOverride !== undefined && typeof folioOverride !== 'object'
      ? folioOverride
      : searchFolio;

    if (!folioToFetch) {
      Swal.fire("Error", "Por favor, ingrese un número de folio.", "error");
      return;
    }
    try {
      const solicitud = await fetchSolicitudByFolio(folioToFetch);
      if (!solicitud) {
        Swal.fire("Error", `No se encontró ninguna solicitud con el folio ${folioToFetch}.`, "error");
        return;
      }

      const rawLabel = solicitud.providerLabel || "";
      const provider = PROVIDERS.find(p => p.label === rawLabel || p.id === rawLabel.toLowerCase());
      const providerId = provider ? provider.id : (PROVIDERS[0]?.id || "jimaja");
      const currentProviderProducts = PRODUCTS_BY_PROVIDER[providerId] ?? [];

      setFecha(solicitud.fecha ? new Date(solicitud.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' }) : todayMX());
      setBillingInfo(solicitud.billingInfo || {
        nombre: "SOLUCIONES ESTRATEGICAS MAXDAR",
        rfc: "SEM240517KF2",
        cp: "57170",
        regimenFiscal: "Régimen Simplificado de Confianza",
      });
      setNotes(solicitud.notes ?? "");
      setProviderFilter(providerId);
      
      const rawItems = Array.isArray(solicitud.items) ? solicitud.items : [];
      const newItems = rawItems.map(item => {
        const product = currentProviderProducts.find(p => p.internoNombre === item.internoNombre);
        return {
            id: Date.now() + Math.random(),
            productId: product ? product.id : null,
            qty: item.qty || 1,
        };
      }).filter(item => item.productId);

      setItemsCotizacion(newItems);

      setSavedSolicitud(solicitud);
      Swal.fire("Cargado", `Solicitud con Folio ${String(solicitud.folio).padStart(4, '0')} cargada.`, "success");
    } catch (error) {
      console.error("Error fetching solicitud by folio:", error);
      Swal.fire("Error", "No se pudo encontrar la solicitud con ese folio.", "error");
    }
  };

  const handleSaveSolicitud = async () => {
    if (!billingInfo.nombre || !billingInfo.rfc) {
      Swal.fire("Error", "El nombre de la empresa y el RFC son obligatorios para guardar la solicitud.", "error");
      return;
    }
    if (finalItemsForPdf.length === 0) {
      Swal.fire("Error", "Debe agregar al menos un producto a la solicitud para guardar.", "error");
      return;
    }

    setIsSaving(true);
    try {
      const solicitudToSave = {
        fecha: new Date(), // Usar fecha del servidor
        billingInfo: billingInfo,
        items: finalItemsForPdf.map(({ internoNombre, unidad, qty, proveedorNombre, clave, precio }) => ({
            internoNombre, unidad, qty, proveedorNombre, clave, precio
        })),
        mode: mode,
        providerLabel: providerLabel,
        notes: notes,
      };

      if (savedSolicitud?.id) {
        // Update existing solicitud
        const response = await updateSolicitud(savedSolicitud.id, solicitudToSave);
        setSavedSolicitud(response);
        Swal.fire("¡Actualizado!", `Solicitud actualizada con Folio: ${String(response.folio).padStart(4, '0')}`, "success");
      } else {
        // Create new solicitud
        const response = await createSolicitud(solicitudToSave);
        setSavedSolicitud(response);
        Swal.fire("¡Guardado!", `Solicitud guardada con Folio: ${String(response.folio).padStart(4, '0')}`, "success");
      }
    } catch (error) {
      console.error("Error saving solicitud:", error);
      Swal.fire("Error", `No se pudo ${savedSolicitud?.id ? 'actualizar' : 'guardar'} la solicitud.`, "error");
    } finally {
      setIsSaving(false);
    }
  };

  // Datos a pasar al PDF
  const pdfData = useMemo(() => ({
    fecha,
    billingInfo,
    items: finalItemsForPdf,
    mode,
    providerLabel,
    notes,
    folio: savedSolicitud?.folio || null, // Folio de la solicitud guardada
  }), [fecha, billingInfo, finalItemsForPdf, mode, providerLabel, notes, savedSolicitud]);

  const doc = useMemo(() => <CotizadorDistribuidoresPDF data={pdfData} />, [pdfData]);

  return (
    <div className="flex flex-col lg:h-full lg:overflow-hidden">
      {isFolioListVisible && (
          <FolioListModal
              folios={folioList}
              isLoading={loadingFolios}
              onClose={() => setIsFolioListVisible(false)}
              onLoad={handleLoadSolicitud}
              onDelete={handleDeleteSolicitud}
          />
      )}
      {/* Cabecera compacta en móvil (hace scroll natural con la página) y fija en escritorio */}
      <div className="p-3.5 sm:p-5 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-xs border border-gray-100 dark:border-gray-700/80 mb-4 sm:mb-5 shrink-0 transition-all">
        <div className="flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-3 sm:gap-4">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white leading-tight truncate">
                Cotizador Distribuidores
              </h1>
              <p className="hidden sm:block text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                Genera y administra cotizaciones y solicitudes de materiales para proveedores
              </p>
            </div>
            {savedSolicitud && (
              <span className="sm:hidden shrink-0 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                #{String(savedSolicitud.folio).padStart(4, '0')}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 -mx-1 px-1 sm:mx-0 sm:px-0 sm:pb-0 sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={handleNewSolicitud}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold bg-gray-100/80 dark:bg-gray-700/60 text-gray-700 dark:text-gray-200 border border-gray-200/80 dark:border-gray-700 shadow-2xs hover:bg-gray-200/70 dark:hover:bg-gray-700 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-base sm:text-lg">add_circle</span>
              <span>Nuevo</span>
            </button>
            <button
              type="button"
              onClick={handleOpenFolioList}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold bg-gray-100/80 dark:bg-gray-700/60 text-gray-700 dark:text-gray-200 border border-gray-200/80 dark:border-gray-700 shadow-2xs hover:bg-gray-200/70 dark:hover:bg-gray-700 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-base sm:text-lg">list_alt</span>
              <span>Folios</span>
            </button>
            <button
              type="button"
              onClick={handleSaveSolicitud}
              disabled={isSaving}
              className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold transition-all active:scale-95 shadow-2xs border ${
                savedSolicitud
                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                  : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60 border-gray-200/80 dark:border-gray-700"
              }`}
            >
              {isSaving ? (
                <span>...</span>
              ) : savedSolicitud ? (
                <>
                  <span className="material-symbols-outlined text-base sm:text-lg text-emerald-600 dark:text-emerald-400">check</span>
                  <span className="truncate">Folio {String(savedSolicitud.folio).padStart(4, '0')}</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-base sm:text-lg">save</span>
                  <span>Guardar</span>
                </>
              )}
            </button>
            <PDFDownloadLink
              document={doc}
              fileName={`Solicitud-Materiales-${billingInfo.nombre || "cliente"}-${savedSolicitud?.folio ? String(savedSolicitud.folio).padStart(4, '0') : "Borrador"}.pdf`}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-dark active:bg-primary-dark text-white px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-xl sm:rounded-2xl font-bold shadow-md shadow-primary/25 transition-all active:scale-95 text-xs sm:text-sm text-center select-none"
            >
              {({ loading }) => (
                <div className="flex items-center gap-1.5 text-white">
                  <span className="material-symbols-outlined text-base sm:text-lg">download</span>
                  <span className="font-bold">{loading ? "..." : "PDF"}</span>
                </div>
              )}
            </PDFDownloadLink>
          </div>
        </div>
      </div>

        <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 lg:flex-1 lg:min-h-0 lg:overflow-hidden">
            {/* Formulario (En móvil ocupa el scroll natural completo; en escritorio scroll independiente) */}
            <div className="w-full lg:w-1/2 lg:overflow-y-auto custom-scrollbar lg:pr-2 pb-6 lg:pb-20">
                <div className="space-y-4 sm:space-y-6">
                    {/* Tarjeta: Buscar Folio */}
                    <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 space-y-3 sm:space-y-4">
                        <SectionTitle>Buscar Folio</SectionTitle>
                        <div className="flex items-end gap-2.5 sm:gap-3">
                            <div className="flex-1">
                                <InputGroup 
                                    label="Número de Folio" 
                                    value={searchFolio} 
                                    onChange={(e) => setSearchFolio(e.target.value)} 
                                    placeholder="Ej. 123"
                                    type="number"
                                />
                            </div>
                            <button
                                id="btn-search-folio"
                                type="button"
                                onClick={() => handleFetchSolicitud()}
                                className="bg-blue-500 text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm hover:bg-blue-600 active:scale-95 transition-all shrink-0"
                            >
                                Buscar
                            </button>
                        </div>
                    </div>

                    {/* Solicitud de Productos y Datos Generales */}
                    <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 space-y-4">
                        <SectionTitle>Solicitud de Productos</SectionTitle>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <InputGroup
                                label="Fecha"
                                value={fecha}
                                onChange={(e) => setFecha(e.target.value)}
                            />
                        </div>

                        {/* Datos para Facturación */}
                        <SectionTitle>Datos para Facturación</SectionTitle>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"> {/* gap-3 para reducir el espacio */}
                            <InputGroup
                                label="Empresa"
                                value={billingInfo.nombre}
                                onChange={handleBillingInfoChange("nombre")}
                            />
                            <InputGroup
                                label="RFC"
                                value={billingInfo.rfc}
                                onChange={handleBillingInfoChange("rfc")}
                            />
                            <InputGroup
                                label="C.P."
                                value={billingInfo.cp}
                                onChange={handleBillingInfoChange("cp")}
                            />
                            <InputGroup
                                label="Régimen Fiscal"
                                value={billingInfo.regimenFiscal}
                                onChange={handleBillingInfoChange("regimenFiscal")}
                            />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                        <SectionTitle>Detalle de Productos</SectionTitle>

                        {/* Selector de Proveedor */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Proveedor</label>
                            <select
                                value={providerFilter}
                                onChange={handleProviderChange}
                                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                            >
                                {PROVIDERS.map((p) => (
                                    <option key={p.id} value={p.id}>{p.label}</option>
                                ))}
                            </select>
                        </div>

                        {/* Buscador de productos */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Buscar Producto</label>
                            <input
                                type="text"
                                placeholder="Buscar por nombre, clave, SKU..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                            />
                        </div>
                        
                        {/* Lista de Precios del Proveedor */}
                        <div className="mb-6 space-y-3">
                            <h4 className="text-md font-semibold text-gray-800 dark:text-white">Lista de Precios - {providerLabel}</h4>
                            <ProviderPriceList products={filteredProducts} providerId={providerFilter} onAddToQuote={handleAddToQuote} />
                        </div>

                        {/* Productos en la cotización */}
                        <div>
                            <h4 className="text-md font-semibold text-gray-800 dark:text-white mb-3">Productos en la Solicitud</h4>
                            <div className="space-y-4">
                                {expandedItemsCotizacion.length === 0 ? (
                                    <div className="text-center py-4 rounded-lg bg-gray-50 dark:bg-gray-900/50">
                                        <p className="text-gray-400 dark:text-gray-500 text-sm">Agrega productos desde la lista de precios.</p>
                                    </div>
                                ) : (
                                    expandedItemsCotizacion.map((item) => (
                                        <div key={item.id} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-200/60 dark:border-gray-700/60">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-bold text-gray-900 dark:text-white leading-snug">{item.productDetails?.internoNombre}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                                    {item.proveedorDetails?.nombre} (Clave: {item.proveedorDetails?.clave})
                                                </p>
                                            </div>
                                            <div className="flex items-end justify-between sm:justify-end gap-2.5">
                                                <div className="w-24 sm:w-20 flex-shrink-0">
                                                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Cant.</label>
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-center text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                                                        value={item.qty}
                                                        onChange={(e) => updateCotizacionItem(item.id, "qty", parseInt(e.target.value, 10) || 1)}
                                                    />
                                                </div>
                                                {mode === "cotizacion" && item.proveedorDetails.precio > 0 && (
                                                    <div className="w-24 flex-shrink-0 text-right pb-2">
                                                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Importe</label>
                                                        <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                                                            {money(item.qty * item.proveedorDetails.precio)}
                                                        </div>
                                                    </div>
                                                )}
                                                <button
                                                    type="button"
                                                    className="flex-shrink-0 flex items-center justify-center h-10 w-10 rounded-lg border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 active:scale-95 transition-all"
                                                    onClick={() => removeCotizacionItem(item.id)}
                                                    title="Quitar producto"
                                                >
                                                    <span className="material-symbols-outlined text-base">delete</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 border border-gray-200 dark:border-gray-700">
                        <SectionTitle>Notas</SectionTitle>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full h-24 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                            placeholder="Escribe tus notas aquí..."
                        />
                    </div>
                </div>
            </div>

            {/* Vista Previa PDF (Derecha - Sticky en Desktop, oculta en móvil) */}
            <div className="hidden lg:flex flex-col w-1/2 h-full bg-gray-100 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-inner">
                <div className="p-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                        <span className="material-symbols-outlined text-sm">visibility</span> Vista Previa
                    </span>
                    <span className="text-[10px] font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-gray-500">Carta</span>
                </div>
                <div className="flex-1 bg-gray-500/10 p-4">
                    {finalItemsForPdf.length === 0 ? (
                        <div className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">Agrega productos para generar la previsualización del PDF.</div>
                    ) : (
                        <PDFViewer width="100%" height="100%" className="rounded-lg shadow-xl" showToolbar={false}>
                            {doc}
                        </PDFViewer>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
}
