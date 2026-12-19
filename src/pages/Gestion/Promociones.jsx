import React, { useState, useEffect } from "react";
import { fetchPromotions, createPromotion, updatePromotion, deletePromotion, fetchProducts } from "../../api/apiClient";
import { formatDate } from "../../utils/formatters";
import Swal from "sweetalert2";
import DraggableBottomSheet from "../../components/common/DraggableBottomSheet";

const promotionTypes = [
  { value: "DISCOUNT_PERCENT", label: "Descuento %" },
  { value: "DISCOUNT_FIXED", label: "Descuento Fijo ($)" },
  { value: "GIVEAWAY", label: "Regalo / Producto Gratis" },
  { value: "COUPON", label: "Cupón" },
  { value: "POINTS_MULTIPLIER", label: "Multiplicador de Puntos" },
];

const clientCategories = ["PARTICULAR", "EMPRESA", "HOSPITAL", "ESCUELA", "OTRO"];

const PromotionModal = ({ isOpen, onClose, promotionToEdit, onSave, products }) => {
  const [promo, setPromo] = useState({
    name: "",
    description: "",
    type: "DISCOUNT_PERCENT",
    value: "",
    couponCode: "",
    targetCategories: [],
    minOrderAmount: 0,
    isActive: true,
    isPublic: false,
    startDate: "",
    endDate: "",
    giveawayProductId: "",
  });

  useEffect(() => {
    if (promotionToEdit) {
      setPromo({
        ...promotionToEdit,
        startDate: promotionToEdit.startDate ? promotionToEdit.startDate.split('T')[0] : "",
        endDate: promotionToEdit.endDate ? promotionToEdit.endDate.split('T')[0] : "",
        giveawayProductId: promotionToEdit.giveawayProductId || "",
      });
    } else {
      setPromo({
        name: "",
        description: "",
        type: "DISCOUNT_PERCENT",
        value: "",
        couponCode: "",
        targetCategories: [],
        minOrderAmount: 0,
        isActive: true,
        isPublic: false,
        startDate: "",
        endDate: "",
        giveawayProductId: "",
      });
    }
  }, [promotionToEdit, isOpen]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === "checkbox") {
      setPromo(prev => ({ ...prev, [name]: checked }));
    } else {
      setPromo(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleCategoryToggle = (cat) => {
    setPromo(prev => {
      const categories = [...prev.targetCategories];
      if (categories.includes(cat)) {
        return { ...prev, targetCategories: categories.filter(c => c !== cat) };
      } else {
        return { ...prev, targetCategories: [...categories, cat] };
      }
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...promo,
      value: parseFloat(promo.value) || 0,
      minOrderAmount: parseFloat(promo.minOrderAmount) || 0,
      startDate: promo.startDate ? new Date(promo.startDate) : null,
      endDate: promo.endDate ? new Date(promo.endDate) : null,
      giveawayProductId: promo.type === "GIVEAWAY" ? promo.giveawayProductId : null,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <DraggableBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      expandable={true}
      showHandleClose={true}
      maxWidth="max-w-lg"
      sheetClassName="bg-white dark:bg-gray-800"
    >
      <div className="p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] overflow-y-auto overscroll-contain flex-1 custom-scrollbar">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl sm:text-2xl font-bold text-dark dark:text-white">
            {promotionToEdit ? "Editar Promoción" : "Nueva Promoción"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nombre de la Promoción</label>
            <input name="name" type="text" value={promo.name} onChange={handleChange} required className="mt-1 block w-full input-style" placeholder="Ej: Especial Escuelas - 10%" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Descripción</label>
            <textarea name="description" value={promo.description} onChange={handleChange} className="mt-1 block w-full input-style" rows="2" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tipo</label>
              <select name="type" value={promo.type} onChange={handleChange} required className="mt-1 block w-full input-style">
                {promotionTypes.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            {promo.type !== "GIVEAWAY" ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Valor (Número)</label>
                <input name="value" type="number" step="0.01" value={promo.value} onChange={handleChange} required className="mt-1 block w-full input-style" />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Producto de Regalo</label>
                <select name="giveawayProductId" value={promo.giveawayProductId} onChange={handleChange} required className="mt-1 block w-full input-style">
                  <option value="">-- Selecciona --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {promo.type === "COUPON" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Código de Cupón</label>
              <input name="couponCode" type="text" value={promo.couponCode} onChange={handleChange} required className="mt-1 block w-full input-style uppercase" placeholder="Ej: VERANO2026" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Categorías Objetivo</label>
            <div className="flex flex-wrap gap-2">
              {clientCategories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryToggle(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    promo.targetCategories.includes(cat)
                      ? "bg-primary text-white"
                      : "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fecha Inicio</label>
              <input name="startDate" type="date" value={promo.startDate} onChange={handleChange} className="mt-1 block w-full input-style" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fecha Fin</label>
              <input name="endDate" type="date" value={promo.endDate} onChange={handleChange} className="mt-1 block w-full input-style" />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-6 pt-2">
            <div className="flex items-center gap-2">
              <input name="isActive" type="checkbox" checked={promo.isActive} onChange={handleChange} id="isActive" className="h-4 w-4 text-primary rounded" />
              <label htmlFor="isActive" className="text-sm font-medium text-gray-700 dark:text-gray-300">Promoción Activa</label>
            </div>
            <div className="flex items-center gap-2">
              <input name="isPublic" type="checkbox" checked={promo.isPublic} onChange={handleChange} id="isPublic" className="h-4 w-4 text-primary rounded" />
              <label htmlFor="isPublic" className="text-sm font-medium text-gray-700 dark:text-gray-300">Mostrar en Banner de Tienda</label>
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </DraggableBottomSheet>
  );
};

const Promociones = () => {
  const [promotions, setPromotions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [promoToEdit, setPromoToEdit] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [promosData, productsData] = await Promise.all([
        fetchPromotions(),
        fetchProducts()
      ]);
      setPromotions(promosData);
      setProducts(productsData);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (promo = null) => {
    setPromoToEdit(promo);
    setIsModalOpen(true);
  };

  const handleSave = async (promoData) => {
    try {
      if (promoData.id) {
        const updated = await updatePromotion(promoData.id, promoData);
        setPromotions(prev => prev.map(p => p.id === promoData.id ? { ...p, ...(updated || promoData) } : p));
        Swal.fire("¡Éxito!", "Promoción actualizada correctamente.", "success");
      } else {
        const created = await createPromotion(promoData);
        if (created?.id) {
          setPromotions(prev => [created, ...prev]);
        } else {
          const promosData = await fetchPromotions();
          setPromotions(promosData);
        }
        Swal.fire("¡Éxito!", "Promoción creada correctamente.", "success");
      }
    } catch (error) {
      Swal.fire("Error", "No se pudo guardar la promoción.", "error");
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "¿Estás seguro?",
      text: "¡No podrás revertir esto!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Sí, eliminar",
    });

    if (result.isConfirmed) {
      try {
        await deletePromotion(id);
        setPromotions(prev => prev.filter(p => p.id !== id));
        Swal.fire("Eliminado", "La promoción ha sido eliminada.", "success");
      } catch (error) {
        Swal.fire("Error", "No se pudo eliminar la promoción.", "error");
      }
    }
  };

  const getGiftProductName = (id) => {
    const p = products.find(p => p.id === id);
    return p ? p.name : "Producto no encontrado";
  };

  return (
    <div className="space-y-6 pb-16 animate-fade-in">
      {/* Bento Card: Encabezado Promociones */}
      <div className="p-5 sm:p-6 lg:p-7 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-xs border border-gray-100 dark:border-gray-700/80 mb-5 sm:mb-6 transition-all">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white">
              Promociones y Ofertas
            </h1>
            <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">
              Gestión de descuentos, cupones promocionales y banners de campaña
            </p>
          </div>
          <div className="flex items-center gap-2.5 w-full xl:w-auto">
            <button 
              onClick={() => handleOpenModal()} 
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold bg-primary hover:bg-primary-dark active:bg-primary-dark text-white shadow-md shadow-primary/25 transition-all active:scale-95"
            >
              <span className="material-symbols-outlined text-base">add</span>
              <span>Nueva Promoción</span>
            </button>
          </div>
        </div>
      </div>

      <PromotionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        promotionToEdit={promoToEdit}
        onSave={handleSave}
        products={products}
      />

      {/* Vista de Tarjetas en Celular */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="p-8 text-center bg-white dark:bg-gray-800 rounded-3xl shadow-xs text-gray-500 text-sm">Cargando...</div>
        ) : promotions.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-gray-800 rounded-3xl shadow-xs text-gray-500 text-sm">No hay promociones registradas.</div>
        ) : (
          promotions.map((promo) => (
            <div key={promo.id} className="p-4 bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-black text-dark dark:text-white text-sm leading-snug">{promo.name}</p>
                  {promo.couponCode && (
                    <span className="inline-block mt-1 text-xs text-primary font-black uppercase">
                      Código: {promo.couponCode}
                    </span>
                  )}
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-black shrink-0 ${promo.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                  {promo.isActive ? "ACTIVA" : "INACTIVA"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 px-2.5 py-0.5 rounded-full font-bold">
                  {promotionTypes.find(t => t.value === promo.type)?.label || promo.type}
                </span>
                <span className="font-black text-emerald-600">
                  {promo.type === "GIVEAWAY"
                    ? getGiftProductName(promo.giveawayProductId)
                    : promo.type === "DISCOUNT_PERCENT"
                      ? `${promo.value}%`
                      : `$${promo.value}`}
                </span>
                {promo.isPublic && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    <span className="material-symbols-outlined text-xs">visibility</span> Banner
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 dark:border-gray-700/70 gap-2">
                <span className="text-xs text-gray-400">
                  {promo.startDate ? formatDate(promo.startDate, { month: 'short', day: 'numeric' }) : '---'} al {promo.endDate ? formatDate(promo.endDate, { month: 'short', day: 'numeric' }) : '---'}
                </span>
                <div className="flex gap-2">
                  <button onClick={() => handleOpenModal(promo)} className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-primary dark:text-blue-300 text-xs font-bold active:scale-95 transition-transform">Editar</button>
                  <button onClick={() => handleDelete(promo.id)} className="px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-500 text-xs font-bold active:scale-95 transition-transform">Eliminar</button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Tabla en Escritorio */}
      <div className="hidden md:block bg-white dark:bg-gray-800 rounded-2xl shadow overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="th-style">Nombre / Código</th>
              <th className="th-style">Tipo</th>
              <th className="th-style">Valor / Regalo</th>
              <th className="th-style">Categorías</th>
              <th className="th-style">Vigencia</th>
              <th className="th-style text-center">Banner</th>
              <th className="th-style">Estado</th>
              <th className="th-style text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {loading ? (
              <tr><td colSpan="8" className="p-6 text-center text-gray-500">Cargando...</td></tr>
            ) : promotions.length === 0 ? (
              <tr><td colSpan="8" className="p-6 text-center text-gray-500">No hay promociones registradas.</td></tr>
            ) : (
              promotions.map((promo) => (
                <tr key={promo.id}>
                  <td className="td-style">
                    <div className="flex flex-col">
                      <span className="font-bold text-dark dark:text-white">{promo.name}</span>
                      {promo.couponCode && (
                        <span className="text-[10px] text-primary font-black uppercase tracking-tighter">
                          Código: {promo.couponCode}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="td-style text-xs">
                    <span className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-0.5 rounded-full">
                      {promotionTypes.find(t => t.value === promo.type)?.label || promo.type}
                    </span>
                  </td>
                  <td className="td-style">
                    {promo.type === "GIVEAWAY" ? (
                      <div className="flex items-center gap-1 text-emerald-600 font-bold">
                        <span className="material-symbols-outlined text-sm">redeem</span>
                        {getGiftProductName(promo.giveawayProductId)}
                      </div>
                    ) : (
                      <span className="font-mono">
                        {promo.type === "DISCOUNT_PERCENT" ? `${promo.value}%` : `$${promo.value}`}
                      </span>
                    )}
                  </td>
                  <td className="td-style">
                    <div className="flex flex-wrap gap-1">
                      {promo.targetCategories.map(cat => (
                        <span key={cat} className="text-[10px] bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-600">
                          {cat}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="td-style text-xs">
                    {promo.startDate ? formatDate(promo.startDate, { month: 'short', day: 'numeric' }) : '---'} al {promo.endDate ? formatDate(promo.endDate, { month: 'short', day: 'numeric' }) : '---'}
                  </td>
                  <td className="td-style text-center">
                    <span className={`material-symbols-outlined ${promo.isPublic ? 'text-primary font-bold' : 'text-gray-300 opacity-50'}`}>
                      {promo.isPublic ? 'visibility' : 'visibility_off'}
                    </span>
                  </td>
                  <td className="td-style">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${promo.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                      {promo.isActive ? "ACTIVA" : "INACTIVA"}
                    </span>
                  </td>
                  <td className="td-style text-right">
                    <div className="flex gap-3 justify-end">
                      <button onClick={() => handleOpenModal(promo)} className="text-primary hover:text-primary/80 font-medium">Editar</button>
                      <button onClick={() => handleDelete(promo.id)} className="text-red-500 hover:text-red-700 font-medium">Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Promociones;
