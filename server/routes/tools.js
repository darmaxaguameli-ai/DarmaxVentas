const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const { verifyToken, requirePermission } = require('../middleware/auth');
const { PERMISSIONS, allCrud } = require('../constants/permissions');
const { ensureModelMaterialSchema } = require('../utils/dbSync');

const QUOTES_CLIENT_READ = [...allCrud('cotizadores.clientes'), ...allCrud('cotizadores.distribucion')];
const QUOTES_CLIENT_CREATE = [PERMISSIONS.COTIZADORES.CLIENTES_CREAR, PERMISSIONS.COTIZADORES.DISTRIBUCION_CREAR];
const QUOTES_CLIENT_EDIT = [PERMISSIONS.COTIZADORES.CLIENTES_EDITAR, PERMISSIONS.COTIZADORES.DISTRIBUCION_EDITAR];
const QUOTES_CLIENT_DELETE = [PERMISSIONS.COTIZADORES.CLIENTES_ELIMINAR, PERMISSIONS.COTIZADORES.DISTRIBUCION_ELIMINAR];

const QUOTES_DIST_READ = [...allCrud('cotizadores.distribucion'), ...allCrud('cotizadores.clientes')];
const QUOTES_DIST_CREATE = [PERMISSIONS.COTIZADORES.DISTRIBUCION_CREAR, PERMISSIONS.COTIZADORES.CLIENTES_CREAR];
const QUOTES_DIST_EDIT = [PERMISSIONS.COTIZADORES.DISTRIBUCION_EDITAR, PERMISSIONS.COTIZADORES.CLIENTES_EDITAR];
const QUOTES_DIST_DELETE = [PERMISSIONS.COTIZADORES.DISTRIBUCION_ELIMINAR, PERMISSIONS.COTIZADORES.CLIENTES_ELIMINAR];

const LEGAL_READ = [...allCrud('legal.area'), ...allCrud('legal.documentos'), ...allCrud('ingenieria.mapa')];
const LEGAL_CREATE = [PERMISSIONS.LEGAL.AREA_LEGAL_CREAR, PERMISSIONS.LEGAL.DOCUMENTOS_CREAR];
const LEGAL_EDIT = [PERMISSIONS.LEGAL.AREA_LEGAL_EDITAR, PERMISSIONS.LEGAL.DOCUMENTOS_EDITAR];
const LEGAL_DELETE = [PERMISSIONS.LEGAL.AREA_LEGAL_ELIMINAR, PERMISSIONS.LEGAL.DOCUMENTOS_ELIMINAR];

const INSTALL_MODELS_READ = [
  ...allCrud('ingenieria.instalacion'),
  ...allCrud('ingenieria.inventario'),
  ...allCrud('cotizadores.clientes'),
  ...allCrud('cotizadores.distribucion'),
];
const INSTALL_MODELS_CREATE = [PERMISSIONS.INGENIERIA.INSTALACION_CREAR];
const INSTALL_MODELS_EDIT = [PERMISSIONS.INGENIERIA.INSTALACION_EDITAR];
const INSTALL_MODELS_DELETE = [PERMISSIONS.INGENIERIA.INSTALACION_ELIMINAR];

const SHOWCASE_CREATE = [PERMISSIONS.INGENIERIA.MAPA_CREAR];
const SHOWCASE_EDIT = [PERMISSIONS.INGENIERIA.MAPA_EDITAR];
const SHOWCASE_DELETE = [PERMISSIONS.INGENIERIA.MAPA_ELIMINAR];
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Configuración de Multer para subir contratos (Carpeta PRIVADA)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../../storage/contratos');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'contrato-' + uniqueSuffix + ext);
    }
});

const upload = multer({ 
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // Límite 10MB
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf' || file.mimetype.includes('word') || file.mimetype.includes('officedocument')) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten archivos PDF o Word.'));
        }
    }
});

// --- COTIZACIONES ---
router.get('/cotizaciones', verifyToken, requirePermission(QUOTES_CLIENT_READ), async (req, res) => {
    try {
        const quotes = await prisma.cotizacion.findMany({ orderBy: { folio: 'desc' } });
        res.json(quotes);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching quotes' });
    }
});

router.post('/cotizaciones', verifyToken, requirePermission(QUOTES_CLIENT_CREATE), async (req, res) => {
    try {
        const data = req.body;
        const quote = await prisma.cotizacion.create({
            data: {
                fecha: data.fecha ? new Date(data.fecha) : new Date(),
                diasValidez: parseInt(data.diasValidez) || 5,
                nombreAsesor: data.nombreAsesor,
                nombreCliente: data.cliente.nombre,
                telefono: data.cliente.telefono,
                correo: data.cliente.correo,
                cp: data.cliente.cp,
                modeloNombre: data.costos.modeloNombre,
                modeloPrecio: parseFloat(data.costos.modelo) || 0,
                fleteTinacos: parseFloat(data.costos.fleteTinacos) || 0,
                viaticos: parseFloat(data.costos.viaticos) || 0,
                extras: data.extrasSeleccionados || [],
                promoTexto: data.promo.texto,
                promoCosto: parseFloat(data.promo.costo) || null,
                promoImagen: data.promo.imagenUrl,
                firma: data.firma
            }
        });
        res.json(quote);
    } catch (error) {
        res.status(500).json({ error: 'Error al crear la cotización' });
    }
});

router.put('/cotizaciones/:id', verifyToken, requirePermission(QUOTES_CLIENT_EDIT), async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;
        const quote = await prisma.cotizacion.update({
            where: { id },
            data: {
                fecha: data.fecha ? new Date(data.fecha) : undefined,
                diasValidez: parseInt(data.diasValidez) || undefined,
                nombreAsesor: data.nombreAsesor,
                nombreCliente: data.cliente?.nombre,
                telefono: data.cliente?.telefono,
                correo: data.cliente?.correo,
                cp: data.cliente?.cp,
                modeloNombre: data.costos?.modeloNombre,
                modeloPrecio: data.costos?.modelo !== undefined ? parseFloat(data.costos.modelo) : undefined,
                fleteTinacos: data.costos?.fleteTinacos !== undefined ? parseFloat(data.costos.fleteTinacos) : undefined,
                viaticos: data.costos?.viaticos !== undefined ? parseFloat(data.costos.viaticos) : undefined,
                extras: data.extrasSeleccionados || undefined,
                promoTexto: data.promo?.texto,
                promoCosto: data.promo?.costo !== undefined ? (data.promo.costo === "" ? null : parseFloat(data.promo.costo)) : undefined,
                promoImagen: data.promo?.imagenUrl,
                firma: data.firma
            }
        });
        res.json(quote);
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar la cotización' });
    }
});

router.delete('/cotizaciones/:id', verifyToken, requirePermission(QUOTES_CLIENT_DELETE), async (req, res) => {
    try {
        await prisma.cotizacion.delete({ where: { id: req.params.id } });
        res.json({ message: 'Cotización eliminada' });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar la cotización' });
    }
});

router.get('/cotizaciones/:id', verifyToken, requirePermission(QUOTES_CLIENT_READ), async (req, res) => {
    try {
        const quote = await prisma.cotizacion.findUnique({ where: { id: req.params.id } });
        if (!quote) return res.status(404).json({ error: 'Cotización no encontrada' });
        res.json(quote);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching quote' });
    }
});

router.get('/cotizaciones/folio/:folio', verifyToken, requirePermission(QUOTES_CLIENT_READ), async (req, res) => {
    try {
        const quote = await prisma.cotizacion.findFirst({ where: { folio: parseInt(req.params.folio) } });
        if (!quote) return res.status(404).json({ error: 'Cotización no encontrada' });
        res.json(quote);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching quote by folio' });
    }
});

router.get('/cotizaciones/cliente/:nombre', verifyToken, requirePermission(QUOTES_CLIENT_READ), async (req, res) => {
    try {
        const quotes = await prisma.cotizacion.findMany({ 
            where: { nombreCliente: { contains: req.params.nombre, mode: 'insensitive' } },
            orderBy: { fecha: 'desc' }
        });
        res.json(quotes);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching quotes by client' });
    }
});

// GET public quote (NO verifyToken because it's public)
router.get('/cotizaciones/public/:id', async (req, res) => {
  try {
    const quote = await prisma.cotizacion.findUnique({ where: { id: req.params.id } });
    if (!quote) return res.status(404).json({ error: 'Cotización no encontrada.' });
    res.json(quote);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching public quote' });
  }
});

// --- SOLICITUDES ---
router.get('/solicitudes', verifyToken, requirePermission(QUOTES_DIST_READ), async (req, res) => {
    try {
        const solicitudes = await prisma.solicitudProducto.findMany({ orderBy: { folio: 'desc' } });
        res.json(solicitudes);
    } catch (error) {
        console.error('Error fetching solicitudes:', error);
        res.status(500).json({ error: 'Error fetching requests' });
    }
});

router.post('/solicitudes', verifyToken, requirePermission(QUOTES_DIST_CREATE), async (req, res) => {
    try {
        const { fecha, billingInfo, items, mode, providerLabel, notes } = req.body || {};
        const solicitud = await prisma.solicitudProducto.create({
            data: {
                fecha: fecha ? new Date(fecha) : new Date(),
                billingInfo: billingInfo || {},
                items: Array.isArray(items) ? items : [],
                mode: mode || 'pedido',
                providerLabel: providerLabel || '',
                notes: notes ?? null,
            }
        });
        res.json(solicitud);
    } catch (error) {
        console.error('Error al crear solicitud:', error);
        res.status(500).json({ error: 'Error al crear solicitud' });
    }
});

router.get('/solicitudes/folio/:folio', verifyToken, requirePermission(QUOTES_DIST_READ), async (req, res) => {
    try {
        const folioNum = parseInt(req.params.folio, 10);
        if (Number.isNaN(folioNum)) {
            return res.status(400).json({ error: 'Folio inválido' });
        }
        const solicitud = await prisma.solicitudProducto.findUnique({ where: { folio: folioNum } });
        if (!solicitud) {
            return res.status(404).json({ error: 'Solicitud no encontrada' });
        }
        res.json(solicitud);
    } catch (error) {
        console.error('Error al obtener solicitud por folio:', error);
        res.status(500).json({ error: 'Error al obtener solicitud por folio' });
    }
});

router.get('/solicitudes/:id', verifyToken, requirePermission(QUOTES_DIST_READ), async (req, res) => {
    try {
        const solicitud = await prisma.solicitudProducto.findUnique({ where: { id: req.params.id } });
        if (!solicitud) {
            return res.status(404).json({ error: 'Solicitud no encontrada' });
        }
        res.json(solicitud);
    } catch (error) {
        console.error('Error al obtener solicitud:', error);
        res.status(500).json({ error: 'Error al obtener solicitud' });
    }
});

router.put('/solicitudes/:id', verifyToken, requirePermission(QUOTES_DIST_EDIT), async (req, res) => {
    try {
        const { fecha, billingInfo, items, mode, providerLabel, notes } = req.body || {};
        const solicitud = await prisma.solicitudProducto.update({
            where: { id: req.params.id },
            data: {
                ...(fecha ? { fecha: new Date(fecha) } : {}),
                ...(billingInfo !== undefined ? { billingInfo } : {}),
                ...(items !== undefined ? { items } : {}),
                ...(mode !== undefined ? { mode } : {}),
                ...(providerLabel !== undefined ? { providerLabel } : {}),
                ...(notes !== undefined ? { notes } : {}),
            }
        });
        res.json(solicitud);
    } catch (error) {
        console.error('Error al actualizar solicitud:', error);
        res.status(500).json({ error: 'Error al actualizar solicitud' });
    }
});

router.delete('/solicitudes/:id', verifyToken, requirePermission(QUOTES_DIST_DELETE), async (req, res) => {
    try {
        await prisma.solicitudProducto.delete({ where: { id: req.params.id } });
        res.json({ message: 'Solicitud eliminada' });
    } catch (error) {
        console.error('Error al eliminar solicitud:', error);
        res.status(500).json({ error: 'Error al eliminar solicitud' });
    }
});

// --- LEGAL ---
router.get('/legal', verifyToken, requirePermission(LEGAL_READ), async (req, res) => {
    try {
        const documents = await prisma.legalDocument.findMany({ orderBy: { createdAt: 'desc' } });
        res.json(documents);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching legal documents' });
    }
});

router.post('/legal/upload', verifyToken, requirePermission(LEGAL_CREATE), upload.single('archivo'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No se subió ningún archivo.' });
    const fileUrl = `storage/contratos/${req.file.filename}`;
    res.json({ url: fileUrl });
});

router.post('/legal', verifyToken, requirePermission(LEGAL_CREATE), async (req, res) => {
    try {
        const { nombre, descripcion, archivoUrl } = req.body;
        const document = await prisma.legalDocument.create({
            data: { nombre, descripcion, archivoUrl }
        });
        res.json(document);
    } catch (error) {
        res.status(500).json({ error: 'Error creating legal document' });
    }
});

router.put('/legal/:id', verifyToken, requirePermission(LEGAL_EDIT), async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, descripcion, archivoUrl } = req.body;
        const document = await prisma.legalDocument.update({
            where: { id },
            data: { nombre, descripcion, archivoUrl }
        });
        res.json(document);
    } catch (error) {
        res.status(500).json({ error: 'Error updating legal document' });
    }
});

router.delete('/legal/:id', verifyToken, requirePermission(LEGAL_DELETE), async (req, res) => {
    try {
        await prisma.legalDocument.delete({ where: { id: req.params.id } });
        res.json({ message: 'Documento legal eliminado' });
    } catch (error) {
        res.status(500).json({ error: 'Error deleting legal document' });
    }
});

router.get('/legal/archivo/:id', verifyToken, requirePermission(LEGAL_READ), async (req, res) => {
    try {
        const { id } = req.params;
        const doc = await prisma.legalDocument.findUnique({ where: { id } });
        if (!doc) return res.status(404).json({ error: 'Documento no encontrado.' });

        const filePath = path.join(__dirname, '../../', doc.archivoUrl);
        if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'El archivo físico no existe.' });

        res.sendFile(filePath);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener el archivo.' });
    }
});

// --- INSTALLATION MODELS ---
// Helper: clasifica cada material recibido en materialId (InstallationMaterial) o productId (Product)
// para evitar errores de Foreign Key cuando se seleccionan materiales del Inventario para Instalación.
const resolveModelMaterialsForCreate = async (materials = []) => {
  if (!Array.isArray(materials) || materials.length === 0) return [];

  const candidateIds = Array.from(
    new Set(
      materials
        .flatMap((m) => [m.materialId, m.productId])
        .filter((id) => typeof id === 'string' && id.trim() !== '')
    )
  );

  if (candidateIds.length === 0) return [];

  const [foundMaterials, foundProducts] = await Promise.all([
    prisma.installationMaterial.findMany({
      where: { id: { in: candidateIds } },
      select: { id: true },
    }),
    prisma.product.findMany({
      where: { id: { in: candidateIds } },
      select: { id: true },
    }),
  ]);

  const validMaterialIds = new Set(foundMaterials.map((x) => x.id));
  const validProductIds = new Set(foundProducts.map((x) => x.id));

  const createList = [];
  for (const m of materials) {
    const rawMatId = m.materialId && validMaterialIds.has(m.materialId)
      ? m.materialId
      : m.productId && validMaterialIds.has(m.productId)
        ? m.productId
        : null;

    const rawProdId = !rawMatId && m.productId && validProductIds.has(m.productId)
      ? m.productId
      : !rawMatId && m.materialId && validProductIds.has(m.materialId)
        ? m.materialId
        : null;

    if (!rawMatId && !rawProdId) continue;

    createList.push({
      quantity: parseFloat(m.quantity) || 1,
      unit: m.unit || 'Pza',
      materialId: rawMatId,
      productId: rawProdId,
    });
  }

  return createList;
};

const hydrateInstallationModels = (models, materialsMap) => {
  const enrichMat = (mat) => {
    const resolvedMaterial =
      mat.material ||
      (mat.materialId ? materialsMap.get(mat.materialId) : null) ||
      (mat.productId ? materialsMap.get(mat.productId) : null) ||
      null;

    return {
      ...mat,
      materialId: mat.materialId || resolvedMaterial?.id || null,
      material: resolvedMaterial,
      product:
        mat.product ||
        (resolvedMaterial
          ? {
              id: resolvedMaterial.id,
              name: resolvedMaterial.name,
              category: resolvedMaterial.category,
              stock: resolvedMaterial.stock,
              price: resolvedMaterial.cost || 0,
            }
          : null),
    };
  };

  return models.map((model) => ({
    ...model,
    materials: (model.materials || []).map(enrichMat),
    modules: (model.modules || []).map((modJoin) => {
      if (!modJoin.module) return modJoin;
      return {
        ...modJoin,
        module: {
          ...modJoin.module,
          materials: (modJoin.module.materials || []).map(enrichMat),
        },
      };
    }),
  }));
};

const INSTALLATION_MODEL_INCLUDE = {
  materials: { include: { material: true, product: true } },
  modules: {
    include: {
      module: {
        include: {
          materials: { include: { material: true, product: true } },
        },
      },
    },
  },
};

router.get('/installation-models', verifyToken, requirePermission(INSTALL_MODELS_READ), async (req, res) => {
  try {
    await ensureModelMaterialSchema();
    const [models, allMaterials] = await Promise.all([
      prisma.installationModel.findMany({
        include: INSTALLATION_MODEL_INCLUDE,
        orderBy: { name: 'asc' },
      }),
      prisma.installationMaterial.findMany(),
    ]);

    const materialsMap = new Map(allMaterials.map((m) => [m.id, m]));
    res.json(hydrateInstallationModels(models, materialsMap));
  } catch (error) {
    console.error("Error fetching installation models:", error);
    res.status(500).json({ error: 'Error fetching models', details: error.message });
  }
});

router.post('/installation-models', verifyToken, requirePermission(INSTALL_MODELS_CREATE), async (req, res) => {
  try {
    await ensureModelMaterialSchema();
    const { name, description, isModule, materials, moduleIds } = req.body;
    const materialsToCreate = await resolveModelMaterialsForCreate(materials);
    const uniqueModuleIds = Array.from(new Set((moduleIds || []).filter(Boolean)));

    const model = await prisma.installationModel.create({
      data: {
        name,
        description,
        isModule: !!isModule,
        materials: {
          create: materialsToCreate,
        },
        modules: {
          create: uniqueModuleIds.map((mid) => ({
            moduleId: mid,
            quantity: 1,
          })),
        },
      },
      include: INSTALLATION_MODEL_INCLUDE,
    });

    const allMaterials = await prisma.installationMaterial.findMany();
    const materialsMap = new Map(allMaterials.map((m) => [m.id, m]));
    res.json(hydrateInstallationModels([model], materialsMap)[0]);
  } catch (error) {
    console.error('Error al crear modelo de instalación:', error);
    res.status(500).json({ error: 'Error al crear modelo de instalación', details: error.message });
  }
});

router.put('/installation-models/:id', verifyToken, requirePermission(INSTALL_MODELS_EDIT), async (req, res) => {
  try {
    await ensureModelMaterialSchema();
    const { id } = req.params;
    const { name, description, isModule, materials, moduleIds } = req.body;

    const materialsToCreate = await resolveModelMaterialsForCreate(materials);
    const uniqueModuleIds = Array.from(new Set((moduleIds || []).filter((mid) => mid && mid !== id)));

    // Limpiar relaciones anteriores
    await prisma.modelMaterial.deleteMany({ where: { installationModelId: id } });
    await prisma.installationModuleJoin.deleteMany({ where: { modelId: id } });

    const model = await prisma.installationModel.update({
      where: { id },
      data: {
        name,
        description,
        isModule: !!isModule,
        materials: {
          create: materialsToCreate,
        },
        modules: {
          create: uniqueModuleIds.map((mid) => ({
            moduleId: mid,
            quantity: 1,
          })),
        },
      },
      include: INSTALLATION_MODEL_INCLUDE,
    });

    const allMaterials = await prisma.installationMaterial.findMany();
    const materialsMap = new Map(allMaterials.map((m) => [m.id, m]));
    res.json(hydrateInstallationModels([model], materialsMap)[0]);
  } catch (error) {
    console.error('Error al actualizar modelo de instalación:', error);
    res.status(500).json({ error: 'Error al actualizar modelo de instalación', details: error.message });
  }
});

router.delete('/installation-models/:id', verifyToken, requirePermission(INSTALL_MODELS_DELETE), async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.modelMaterial.deleteMany({ where: { installationModelId: id } });
    await prisma.installationModuleJoin.deleteMany({ where: { modelId: id } });
    await prisma.installationModuleJoin.deleteMany({ where: { moduleId: id } });
    await prisma.installationModel.delete({ where: { id } });
    res.json({ message: 'Modelo eliminado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar modelo' });
  }
});

// --- SHOWCASE INSTALLATIONS ---
router.get('/showcase', async (req, res) => {
    try {
        const installations = await prisma.showcaseInstallation.findMany({
            include: { 
                lead: { select: { nombre: true, createdAt: true, status: true, telefono: true } },
                legalDocument: { select: { nombre: true, archivoUrl: true } }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(installations);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching installations' });
    }
});

router.post('/showcase', verifyToken, requirePermission(SHOWCASE_CREATE), async (req, res) => {
    try {
        const data = req.body;
        const installation = await prisma.showcaseInstallation.create({
            data: {
                nombre: data.nombre,
                tipo: data.tipo,
                direccion: data.direccion,
                ciudad: data.ciudad,
                estado: data.estado,
                lat: parseFloat(data.lat),
                lng: parseFloat(data.lng),
                telefono: data.telefono,
                descripcion: data.descripcion,
                fechaInstalacion: data.fechaInstalacion ? new Date(data.fechaInstalacion) : null,
                isPublic: data.isPublic !== undefined ? data.isPublic : true,
                leadId: data.leadId || null,
                legalDocumentId: data.legalDocumentId || null
            }
        });
        res.json(installation);
    } catch (error) {
        console.error("Error creating showcase point:", error);
        res.status(500).json({ error: 'Error al crear punto de instalación' });
    }
});

router.put('/showcase/:id', verifyToken, requirePermission(SHOWCASE_EDIT), async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;
        const installation = await prisma.showcaseInstallation.update({
            where: { id },
            data: {
                nombre: data.nombre,
                tipo: data.tipo,
                direccion: data.direccion,
                ciudad: data.ciudad,
                estado: data.estado,
                lat: data.lat !== undefined ? parseFloat(data.lat) : undefined,
                lng: data.lng !== undefined ? parseFloat(data.lng) : undefined,
                telefono: data.telefono,
                descripcion: data.descripcion,
                fechaInstalacion: data.fechaInstalacion ? new Date(data.fechaInstalacion) : undefined,
                isPublic: data.isPublic,
                leadId: data.leadId !== undefined ? (data.leadId === "" ? null : data.leadId) : undefined,
                legalDocumentId: data.legalDocumentId !== undefined ? (data.legalDocumentId === "" ? null : data.legalDocumentId) : undefined
            }
        });
        res.json(installation);
    } catch (error) {
        console.error("Error updating showcase point:", error);
        res.status(500).json({ error: 'Error al actualizar instalación' });
    }
});

router.delete('/showcase/:id', verifyToken, requirePermission(SHOWCASE_DELETE), async (req, res) => {
    try {
        await prisma.showcaseInstallation.delete({ where: { id: req.params.id } });
        res.json({ message: 'Instalación eliminada del mapa' });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar instalación' });
    }
});

// --- PDF LIST ---
router.get('/utils/pdfs', (req, res) => {
  const pdfsDir = path.join(__dirname, '../../public/pdfs');
  if (!fs.existsSync(pdfsDir)) return res.json([]);
  try {
    const files = fs.readdirSync(pdfsDir);
    const pdfFiles = files.filter(file => file.toLowerCase().endsWith('.pdf')).map((file, index) => {
        const cleanName = file.replace(/\.pdf$/i, '').replace(/_/g, ' ').toLowerCase().replace(/(^|\s)\S/g, l => l.toUpperCase());
        return { id: index + 1, name: cleanName, file: `/pdfs/${encodeURIComponent(file)}`, icon: 'description', color: 'text-primary' };
    });
    res.json(pdfFiles);
  } catch (error) {
    res.status(500).json({ error: 'Error reading PDFs' });
  }
});

module.exports = router;
