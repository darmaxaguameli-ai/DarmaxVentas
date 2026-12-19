import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import DraggableBottomSheet from '../../components/common/DraggableBottomSheet';
import apiClient, { 
    fetchBlogPosts, 
    createBlogPost, 
    updateBlogPost, 
    deleteBlogPost,
    fetchExternalBlogPosts,
    createExternalBlogPost,
    updateExternalBlogPost,
    deleteExternalBlogPost
} from '../../api/apiClient';
import Swal from 'sweetalert2';
import { 
    FaPlus, FaEdit, FaTrash, FaEye, FaImage, FaVideo, 
    FaNewspaper, FaCheckCircle, FaTimesCircle, FaArrowLeft, 
    FaSave, FaCode, FaHeading, FaParagraph, FaLightbulb, 
    FaListUl, FaQuoteLeft, FaChevronUp, FaChevronDown, FaBold, FaItalic,
    FaUndo, FaRedo, FaColumns, FaGlobe, FaShieldAlt, FaTimes
} from 'react-icons/fa';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';

// ====================================================================
// Block Editor Helpers & Components
// ====================================================================

const getEmbedUrl = (url) => {
  if (!url) return "";
  if (url.includes("youtube.com") || url.includes("youtu.be")) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
    const match = url.match(regExp);
    if (match && match[2].length === 11) return `https://www.youtube.com/embed/${match[2]}`;
  }
  if (url.includes("instagram.com")) {
    let cleanUrl = url.split("?")[0];
    if (cleanUrl.endsWith("/")) cleanUrl = cleanUrl.slice(0, -1);
    return `${cleanUrl}/embed`;
  }
  if (url.includes("facebook.com")) {
    if (url.includes("plugins/video.php")) return url;
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=0&width=560`;
  }
  if (url.includes("tiktok.com")) {
    const match = url.match(/\/video\/(\d+)/);
    if (match && match[1]) return `https://www.tiktok.com/embed/v2/${match[1]}`;
  }
  return url;
};

const ACCENT_COLORS = {
    cyan: { hex: '#06b6d4', bg: 'rgba(6, 182, 212, 0.05)', label: 'Cyan' },
    teal: { hex: '#168387', bg: 'rgba(22, 131, 135, 0.05)', label: 'Teal' },
    indigo: { hex: '#6366f1', bg: 'rgba(99, 102, 241, 0.05)', label: 'Indigo' },
    rose: { hex: '#f43f5e', bg: 'rgba(244, 63, 94, 0.05)', label: 'Rose' },
    amber: { hex: '#f59e0b', bg: 'rgba(245, 158, 11, 0.05)', label: 'Amber' },
};

const BLOCK_TYPES = [
    { type: 'heading', label: 'Título H2', icon: <FaHeading />, color: 'text-cyan-600' },
    { type: 'paragraph', label: 'Párrafo', icon: <FaParagraph />, color: 'text-slate-500' },
    { type: 'highlight', label: 'Cita / Destacado', icon: <FaQuoteLeft />, color: 'text-blue-500' },
    { type: 'video', label: 'Video Central', icon: <FaVideo />, color: 'text-red-500' },
    { type: 'video-sidebar', label: 'Video Lateral', icon: <FaVideo />, color: 'text-orange-500' },
    { type: 'tip', label: 'Tip de Darmax', icon: <FaLightbulb />, color: 'text-amber-500' },
    { type: 'image', label: 'Imagen', icon: <FaImage />, color: 'text-emerald-500' },
    { type: 'list', label: 'Lista', icon: <FaListUl />, color: 'text-indigo-500' },
    { type: 'comparison', label: 'Comparativa', icon: <FaColumns />, color: 'text-indigo-600' },
    { type: 'extra', label: 'Producto/Accesorio', icon: <FaPlus />, color: 'text-purple-500' },
];

const compileToHTML = (blocks, extras = []) => {
    return blocks.map((block, idx) => {
        const contentWrapper = (html) => `<div class="mx-auto px-4 mb-8">${html}</div>`;
        switch (block.type) {
            case 'heading':
                const accent = ACCENT_COLORS[block.accent] || ACCENT_COLORS.cyan;
                let finalHeading = block.content;
                if (block.content.includes('//')) {
                    const [line1, line2] = block.content.split('//').map(s => s.trim());
                    finalHeading = `${line1}<br/><span style="color: ${accent.hex}">${line2}</span>`;
                }
                return contentWrapper(`<h2 style="border-left: 8px solid ${accent.hex}; background-color: ${accent.bg}; font-size: 28px; line-height: 1.3;" class="pl-10 py-6 font-black text-slate-900 rounded-r-2xl mt-16 mb-8 shadow-sm tracking-tight">${finalHeading}</h2>`);
            case 'paragraph':
                const paragraphs = block.content.split('<div>').map(p => {
                    let text = p.replace('</div>', '').trim();
                    if (!text || text === '<br>') return '';
                    return `<p style="font-size: 18px; line-height: 1.8;" class="text-slate-600 mb-6">${text}</p>`;
                }).filter(p => p !== '').join('');
                return contentWrapper(paragraphs || `<p style="font-size: 18px; line-height: 1.8;" class="text-slate-600 mb-8">${block.content}</p>`);
            case 'highlight':
                return contentWrapper(`<div class="border-l-8 border-cyan-500 rounded-2xl bg-slate-50 pl-10 pr-10 py-12 pb-14 mt-12 mb-16 shadow-sm mx-2 md:mx-6"><p style="font-size: 21px; line-height: 1.7;" class="font-bold text-slate-700 italic leading-relaxed">${block.content}</p></div>`);
            case 'video':
                return contentWrapper(`<div class="aspect-video w-full rounded-[2.5rem] overflow-hidden my-14 shadow-2xl border border-slate-100 bg-black"><iframe src="${getEmbedUrl(block.content)}" class="w-full h-full" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>`);
            case 'video-sidebar':
                const isAfterHeading = idx > 0 && blocks[idx-1].type === 'heading';
                const overlapClass = (isAfterHeading && block.align === 'right') ? 'lg:-mt-40' : '';
                const alignClass = block.align === 'left' ? `float-left mr-10 ml-0 lg:-ml-12 ${overlapClass}` : `float-right ml-10 mr-0 lg:-mr-12 ${overlapClass}`;
                return `<div class="${alignClass} mb-14 w-[380px] sm:w-[480px] aspect-[9/16] rounded-[3rem] overflow-hidden shadow-2xl border-4 border-white bg-black z-10 relative ring-1 ring-slate-100"><iframe src="${getEmbedUrl(block.content)}" class="w-full h-full border-0" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>`;
            case 'tip':
                return contentWrapper(`<div class="bg-cyan-50 p-10 rounded-3xl border border-cyan-100 my-14 shadow-inner shadow-cyan-900/5"><h4 class="font-black text-cyan-900 mb-4 text-xl flex items-center gap-2">💡 Tip clave de Darmax:</h4><p style="font-size: 17px; line-height: 1.7;" class="text-cyan-800 italic">${block.content}</p></div>`);
            case 'image':
                return `<div class="max-w-4xl mx-auto rounded-[3rem] overflow-hidden my-20 shadow-2xl shadow-slate-900/15"><img src="${block.content}" alt="Blog Image" class="w-full h-auto" /></div>`;
            case 'list':
                const listItems = block.content.split('<div>').filter(i => i.trim()).map(i => {
                    let cleaned = i.replace('</div>', '').trim();
                    return cleaned ? `<li style="font-size: 18px; line-height: 1.8;" class="relative pl-0 mb-6 text-slate-600 list-none border-l-4 border-cyan-500/20 pl-6">${cleaned}</li>` : '';
                }).filter(i => i !== '').join('');
                return contentWrapper(listItems || block.content.split('\n').map(i => `<li style="font-size: 18px; line-height: 1.8;" class="relative pl-0 mb-6 text-slate-600 list-none border-l-4 border-cyan-500/20 pl-6">${i.trim()}</li>`).join(''));
            case 'extra':
                const extra = extras.find(ex => ex.id === block.content);
                if (!extra) return '';
                return `<div class="bg-white border border-gray-100 rounded-[2rem] p-8 my-12 shadow-xl shadow-slate-200/50 flex flex-col md:flex-row items-center gap-8"><div class="flex-1"><span class="text-[10px] font-black text-primary uppercase tracking-widest mb-2 block">Accesorio Destacado</span><h3 class="text-2xl font-black text-slate-900 mb-2">${extra.name}</h3><p class="text-slate-500 text-sm leading-relaxed mb-4">${extra.description || 'Potencia tu planta de agua con este componente original de Darmax.'}</p><div class="flex items-center gap-4"><span class="text-2xl font-black text-slate-900">$${extra.basePrice} <small class="text-xs font-bold text-slate-400 uppercase">MXN</small></span><a href="https://darmaxagua.com.mx/configurador" class="bg-primary text-white text-[10px] font-black uppercase tracking-widest px-6 py-3 rounded-xl hover:scale-105 transition-all">Cotizar ahora</a></div></div></div>`;
            case 'comparison':
                let cols = [];
                try { cols = JSON.parse(block.content); } catch (e) { return ''; }
                const gridCols = cols.length === 1 ? 'grid-cols-1' : cols.length === 2 ? 'md:grid-cols-2' : cols.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-4';
                const colItems = cols.map(col => {
                    const colorMap = {
                        cyan: { bg: 'bg-cyan-50/50', heading: 'text-cyan-950', text: 'text-cyan-900', strong: 'prose-strong:text-cyan-950' },
                        teal: { bg: 'bg-teal-50/50', heading: 'text-teal-950', text: 'text-teal-900', strong: 'prose-strong:text-teal-950' },
                        indigo: { bg: 'bg-indigo-50/50', heading: 'text-indigo-950', text: 'text-indigo-900', strong: 'prose-strong:text-indigo-950' },
                        rose: { bg: 'bg-rose-50/50', heading: 'text-rose-950', text: 'text-rose-900', strong: 'prose-strong:text-rose-950' },
                        amber: { bg: 'bg-amber-50/50', heading: 'text-amber-950', text: 'text-amber-900', strong: 'prose-strong:text-amber-950' },
                    };
                    const cls = colorMap[col.accent] || colorMap.cyan;
                    return `<div class="${cls.bg} rounded-[2.5rem] p-8 md:p-10 shadow-sm transition-transform hover:scale-[1.02]"><h3 class="text-xl font-black ${cls.heading} mb-6 uppercase tracking-tight">${col.title}</h3><div class="prose prose-slate prose-sm max-w-none ${cls.text} ${cls.strong} leading-relaxed font-medium">${col.content}</div></div>`;
                }).join('');
                return `<div class="mx-auto px-4 my-16"><div class="grid grid-cols-1 ${gridCols} gap-6 md:gap-8">${colItems}</div></div>`;
            default:
                return '';
        }
    }).join('\n');
};

const RichTextToolbar = ({ onAction, onUndo, onRedo, canUndo, canRedo, hideFormatting = false, accent, onAccentChange, containerId }) => {
    const [activeStyles, setActiveStyles] = useState({ bold: false, italic: false });
    useEffect(() => {
        const checkStyles = () => {
            const selection = window.getSelection();
            if (!selection || selection.rangeCount === 0 || !containerId) return;
            const container = document.getElementById(containerId);
            if (!container || !container.contains(selection.anchorNode)) {
                setActiveStyles({ bold: false, italic: false });
                return;
            }
            setActiveStyles({ bold: document.queryCommandState('bold'), italic: document.queryCommandState('italic') });
        };
        document.addEventListener('selectionchange', checkStyles);
        return () => document.removeEventListener('selectionchange', checkStyles);
    }, [containerId]);

    return (
        <div className="absolute -top-12 right-0 flex items-center gap-1 bg-white dark:bg-gray-800 p-1.5 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 z-10 animate-in fade-in slide-in-from-bottom-2">
            {onAccentChange && (
                <div className="flex items-center gap-1 border-r border-gray-100 dark:border-gray-700 pr-1 mr-1">
                    <select className="text-[8px] font-black bg-gray-50 dark:bg-gray-900 px-2 py-1.5 rounded-lg border-none outline-none uppercase tracking-widest text-primary" value={accent} onChange={(e) => onAccentChange(e.target.value)}>
                        {Object.entries(ACCENT_COLORS).map(([key, val]) => (<option key={key} value={key}>{val.label}</option>))}
                    </select>
                </div>
            )}
            <div className={`flex gap-1 ${!hideFormatting ? 'border-r border-gray-100 dark:border-gray-700 pr-1 mr-1' : ''}`}>
                <button type="button" onClick={(e) => { e.preventDefault(); onUndo(); }} disabled={!canUndo} className={`p-2 rounded-lg transition-colors ${!canUndo ? 'text-gray-200 cursor-not-allowed opacity-30' : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-primary'}`}><FaUndo size={11} /></button>
                <button type="button" onClick={(e) => { e.preventDefault(); onRedo(); }} disabled={!canRedo} className={`p-2 rounded-lg transition-colors ${!canRedo ? 'text-gray-200 cursor-not-allowed opacity-30' : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-primary'}`}><FaRedo size={11} /></button>
            </div>
            {!hideFormatting && (
                <>
                    <button type="button" onMouseDown={(e) => { e.preventDefault(); onAction('bold'); }} className={`p-2 rounded-lg transition-colors ${activeStyles.bold ? 'bg-primary text-white shadow-inner' : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300'}`}><FaBold size={11} /></button>
                    <button type="button" onMouseDown={(e) => { e.preventDefault(); onAction('italic'); }} className={`p-2 rounded-lg transition-colors ${activeStyles.italic ? 'bg-primary text-white shadow-inner' : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300'}`}><FaItalic size={11} /></button>
                </>
            )}
        </div>
    );
};

const Blog = () => {
    const { user: authUser } = useAuth();
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState('list');
    const [activeTab, setActiveTab] = useState('WEB'); // 'WEB' o 'INTERNAL'
    const [editingPost, setEditingPost] = useState(null);
    const [extrasDisponibles, setExtrasDisponibles] = useState([]);
    const [loadingExtras, setLoadingExtras] = useState(false);
    const [activeCollaborators, setActiveCollaborators] = useState([]);
    const [formData, setFormData] = useState({
        title: '',
        excerpt: '',
        category: 'Articulo',
        author: authUser?.name || 'Darmax',
        image: '',
        videoUrl: '',
        tags: 'Darmax',
        published: true,
        target: 'WEB'
    });
    const [blocks, setBlocks] = useState([]);
    const [blockHistories, setBlockHistories] = useState({});

    useEffect(() => { 
        loadPosts(); 
        loadExtras(); 
        loadActiveCollaborators();
    }, [activeTab]);

    // Sincronizar el autor por defecto con el usuario logueado al iniciar
    useEffect(() => {
        if (!editingPost && authUser?.name && (formData.author === 'Darmax' || !formData.author)) {
            setFormData(prev => ({ ...prev, author: authUser.name }));
        }
    }, [authUser, editingPost]);

    const loadActiveCollaborators = async () => {
        try {
            const hrRes = await apiClient.get('/hr/empleados');
            if (Array.isArray(hrRes.data)) {
                const actives = hrRes.data
                    .filter(emp => emp.estatus === 'ACTIVO' && !emp.fechaTerminacion)
                    .map(emp => ({
                        id: emp.usuarioId || emp.id,
                        name: `${emp.nombre || ''} ${emp.apellidos || ''}`.trim(),
                        puesto: emp.puesto || ''
                    }))
                    .filter(c => c.name);
                setActiveCollaborators(actives);
                return;
            }
        } catch (e) {
            // Fallback a /users
            try {
                const uRes = await apiClient.get('/users');
                if (Array.isArray(uRes.data)) {
                    const actives = uRes.data
                        .filter(u => {
                            if (u.empleado && u.empleado.estatus !== 'ACTIVO') return false;
                            if (u.empleado && u.empleado.fechaTerminacion) return false;
                            return true;
                        })
                        .map(u => ({
                            id: u.id,
                            name: u.name,
                            puesto: u.roles?.[0]?.name || ''
                        }))
                        .filter(c => c.name);
                    setActiveCollaborators(actives);
                }
            } catch (err) {
                console.warn("No se pudieron cargar colaboradores para el autor del blog:", err);
            }
        }
    };

    // Helper para garantizar que nunca se envíen nombres combinados como "Juan y Pedro"
    const sanitizeBlogAuthor = (raw) => {
        if (!raw) return authUser?.name || 'Darmax';
        const str = String(raw).trim();
        if (/(\s+y\s+|\s*,\s*|\s*&\s*)/i.test(str)) {
            const parts = str.split(/(\s+y\s+|\s*,\s*|\s*&\s*)/i)
                .map(s => s.trim())
                .filter(s => s && !/^(&|,|y|e)$/i.test(s));
            if (parts.length > 0) return parts[0];
        }
        return str || 'Darmax';
    };

    const saveToBlockHistory = (id, content) => {
        setBlockHistories(prev => {
            const current = prev[id] || { undo: [], redo: [] };
            if (current.undo.length > 0 && current.undo[current.undo.length - 1] === content) return prev;
            return { ...prev, [id]: { undo: [...current.undo.slice(-19), content], redo: [] } };
        });
    };

    const handleBlockUndo = (id) => {
        const history = blockHistories[id];
        if (!history || history.undo.length === 0) return;
        setBlocks(prevBlocks => {
            const currentBlock = prevBlocks.find(b => b.id === id);
            if (!currentBlock) return prevBlocks;
            const previousContent = history.undo[history.undo.length - 1];
            const newUndo = history.undo.slice(0, -1);
            const newRedo = [currentBlock.content, ...history.redo.slice(0, 19)];
            setBlockHistories(prevH => ({ ...prevH, [id]: { undo: newUndo, redo: newRedo } }));
            return prevBlocks.map(b => b.id === id ? { ...b, content: previousContent } : b);
        });
    };

    const handleBlockRedo = (id) => {
        const history = blockHistories[id];
        if (!history || history.redo.length === 0) return;
        setBlocks(prevBlocks => {
            const currentBlock = prevBlocks.find(b => b.id === id);
            if (!currentBlock) return prevBlocks;
            const nextContent = history.redo[0];
            const newRedo = history.redo.slice(1);
            const newUndo = [...history.undo, currentBlock.content];
            setBlockHistories(prevH => ({ ...prevH, [id]: { undo: newUndo, redo: newRedo } }));
            return prevBlocks.map(b => b.id === id ? { ...b, content: nextContent } : b);
        });
    };

    const loadPosts = async () => {
        setLoading(true);
        try {
            if (activeTab === 'WEB') {
                const data = await fetchExternalBlogPosts();
                setPosts(data.map(p => ({ ...p, isExternal: true })));
            } else {
                const data = await fetchBlogPosts('INTERNAL');
                setPosts(data || []);
            }
        } catch (error) { 
            console.error("Error loading posts:", error);
            setPosts([]); 
        } finally { 
            setLoading(false); 
        }
    };

    const loadExtras = async () => {
        setLoadingExtras(true);
        try {
            const response = await fetch('https://darmaxagua.com.mx/api/configurador/extras');
            if (response.ok) {
                const data = await response.json();
                const uniqueExtras = data.reduce((acc, current) => {
                    if (!acc.find(item => item.id === current.id)) return acc.concat([current]);
                    return acc;
                }, []);
                setExtrasDisponibles(uniqueExtras);
            }
        } catch (error) { console.error(error); } finally { setLoadingExtras(false); }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        const htmlContent = compileToHTML(blocks, extrasDisponibles);
        const tagsArray = formData.tags.split(',').map(t => t.trim()).filter(t => t !== "");
        const cleanAuthor = sanitizeBlogAuthor(formData.author);
        if (formData.author && formData.author.trim() !== cleanAuthor) {
            toast.info(`Autor asignado individualmente como "${cleanAuthor}" para evitar nombres compuestos.`);
        }
        const payload = { 
            ...formData, 
            author: cleanAuthor, 
            content: htmlContent, 
            blocks: blocks, 
            tags: tagsArray 
        };
        
        try {
            let savedPost = null;
            if (activeTab === 'WEB') {
                if (editingPost) {
                    savedPost = await updateExternalBlogPost(editingPost.id, payload);
                    toast.success('Artículo web actualizado');
                } else {
                    savedPost = await createExternalBlogPost(payload);
                    toast.success('Artículo publicado en la web');
                }
            } else {
                if (editingPost) {
                    savedPost = await updateBlogPost(editingPost.id, payload);
                    toast.success('Guía técnica actualizada');
                } else {
                    savedPost = await createBlogPost(payload);
                    toast.success('Guía técnica guardada localmente');
                }
            }
            if (savedPost?.id) {
                if (editingPost) {
                    setPosts(prev => prev.map(p => p.id === editingPost.id ? { ...p, ...savedPost } : p));
                } else {
                    setPosts(prev => [savedPost, ...prev]);
                }
            } else {
                loadPosts();
            }
            setView('list'); resetForm();
        } catch (error) { 
            console.error("Error saving post:", error);
            Swal.fire('Error', 'No se pudo guardar.', 'error'); 
        }
    };

    const resetForm = () => {
        setFormData({ 
            title: '', 
            excerpt: '', 
            category: 'Articulo', 
            author: authUser?.name || 'Darmax', 
            image: '', 
            videoUrl: '', 
            tags: 'Darmax', 
            published: true, 
            target: activeTab 
        });
        setBlocks([]); setEditingPost(null);
    };

    const handleEdit = (post) => {
        setEditingPost(post);
        setFormData({ 
            title: post.title, 
            excerpt: post.excerpt || '', 
            category: post.category, 
            author: post.author, 
            image: post.image || '', 
            videoUrl: post.videoUrl || '', 
            tags: (post.tags || ["Darmax"]).join(', '), 
            published: post.published,
            target: post.target || 'WEB'
        });
        setBlocks(post.blocks || [{ id: uuidv4(), type: 'paragraph', content: '' }]);
        setView('editor');
    };

    const addBlock = (type) => { 
        let initialContent = '';
        if (type === 'comparison') {
            initialContent = JSON.stringify([
                { id: uuidv4(), title: 'Opción A', content: 'Detalles...', accent: 'cyan' },
                { id: uuidv4(), title: 'Opción B', content: 'Detalles...', accent: 'teal' }
            ]);
        }
        setBlocks([...blocks, { id: uuidv4(), type, content: initialContent, accent: 'cyan', align: 'right' }]); 
    };

    const updateBlock = (id, newContent, accent = 'cyan', align = 'right') => {
        const oldBlock = blocks.find(b => b.id === id);
        if (oldBlock && oldBlock.content !== newContent) saveToBlockHistory(id, oldBlock.content);
        setBlocks(prev => prev.map(b => b.id === id ? { ...b, content: newContent, accent, align } : b));
    };

    const removeBlock = (id) => {
        setBlocks(blocks.filter(b => b.id !== id));
        setBlockHistories(prev => { const newState = { ...prev }; delete newState[id]; return newState; });
    };

    const moveBlock = (index, direction) => {
        const newBlocks = [...blocks];
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= newBlocks.length) return;
        [newBlocks[index], newBlocks[targetIndex]] = [newBlocks[targetIndex], newBlocks[index]];
        setBlocks(newBlocks);
    };

    const handleDelete = async (post) => {
        const result = await Swal.fire({ 
            title: '¿Eliminar artículo?', 
            text: 'Esta acción no se puede deshacer.', 
            icon: 'warning', 
            showCancelButton: true,
            confirmButtonText: 'Sí, borrar',
            confirmButtonColor: '#ef4444'
        });

        if (result.isConfirmed) {
            try {
                if (activeTab === 'WEB') {
                    await deleteExternalBlogPost(post.id);
                } else {
                    await deleteBlogPost(post.id);
                }
                setPosts(prev => prev.filter(p => p.id !== post.id));
                toast.success("Eliminado correctamente");
            } catch (error) {
                Swal.fire('Error', 'No se pudo eliminar.', 'error');
            }
        }
    };

    if (view === 'editor') {
        return (
            <DraggableBottomSheet
                isOpen={true}
                onClose={() => setView('list')}
                expandable={true}
                initialExpanded={true}
                maxWidth="max-w-7xl"
                sheetClassName="bg-white dark:bg-gray-900 sm:h-[92vh]"
            >
                {/* Header Superior persistente */}
                <div className="p-3.5 sm:p-4 border-b dark:border-gray-800 flex justify-between items-center bg-white dark:bg-gray-900 shrink-0 gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                        <button onClick={() => setView('list')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all text-gray-500 shrink-0">
                            <FaArrowLeft />
                        </button>
                        <div className="min-w-0">
                            <h2 className="text-sm font-black uppercase tracking-tight flex items-center gap-2 leading-none truncate">
                                {editingPost ? 'Editando Artículo' : 'Nuevo Contenido'}
                            </h2>
                            <p className="text-[10px] text-gray-400 font-bold uppercase mt-1 tracking-widest italic truncate">{activeTab === 'WEB' ? 'Publicación Web' : 'Guía Técnica Interna'}</p>
                        </div>
                    </div>
                    <div className="flex gap-2 sm:gap-3 shrink-0">
                        <button onClick={() => setView('list')} className="hidden sm:block px-6 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-500 font-black rounded-xl uppercase text-[10px] tracking-widest hover:bg-gray-200">Descartar</button>
                        <button onClick={handleSave} className="btn-primary px-4 sm:px-8 py-2.5 rounded-xl shadow-xl shadow-primary/20 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest"><FaSave /> Guardar</button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain bg-gray-50/50 dark:bg-black/20 custom-scrollbar pb-[env(safe-area-inset-bottom,0px)]">
                    <div className="max-w-7xl mx-auto p-4 sm:p-8">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            {/* SIDEBAR: FICHA TÉCNICA */}
                            <div className="lg:col-span-4 space-y-6">
                                <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm">
                                    <h3 className="text-xs font-black text-gray-800 dark:text-white uppercase tracking-widest flex items-center gap-2 mb-6 pb-4 border-b dark:border-gray-700">
                                        <FaNewspaper className="text-primary" /> Datos del Post
                                    </h3>
                                    <div className="space-y-4">
                                        <div>
                                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block italic">Título *</label>
                                            <input type="text" required className="w-full bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-transparent focus:border-primary/20 font-bold text-sm outline-none transition-all" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                                        </div>
                                        <div>
                                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block italic">Resumen / Extracto *</label>
                                            <textarea rows="3" required className="w-full bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border border-transparent focus:border-primary/20 font-medium text-xs outline-none resize-none" value={formData.excerpt} onChange={e => setFormData({...formData, excerpt: e.target.value})} />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block italic">Categoría</label>
                                                <select className="w-full bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border-none font-bold text-[10px] outline-none" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                                                    <option value="Articulo">Articulo</option>
                                                    <option value="Mantenimiento">Mantenimiento</option>
                                                    <option value="Manejo">Manejo</option>
                                                    <option value="Guía Rápida">Guía Rápida</option>
                                                    <option value="Vending">Vending</option>
                                                </select>
                                            </div>
                                            <div>
                                                <div className="flex justify-between items-center mb-1.5">
                                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block italic">Autor (Individual)</label>
                                                    {formData.author && /(\s+y\s+|\s*,\s*|\s*&\s*)/i.test(formData.author) && (
                                                        <span className="text-[9px] font-black text-amber-500 uppercase tracking-tight">⚠️ 1 solo autor</span>
                                                    )}
                                                </div>
                                                <input 
                                                    type="text" 
                                                    list="blog-authors-list"
                                                    required
                                                    placeholder="Nombre de autor..."
                                                    className={`w-full bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border font-bold text-[10px] outline-none transition-all ${
                                                        formData.author && /(\s+y\s+|\s*,\s*|\s*&\s*)/i.test(formData.author)
                                                            ? 'border-amber-400 focus:border-amber-500 text-amber-700 dark:text-amber-300'
                                                            : 'border-transparent focus:border-primary/20'
                                                    }`} 
                                                    value={formData.author} 
                                                    onChange={e => setFormData({...formData, author: e.target.value})} 
                                                />
                                                <datalist id="blog-authors-list">
                                                    {authUser?.name && <option value={authUser.name}>{authUser.name} (Tú)</option>}
                                                    <option value="Darmax">Darmax</option>
                                                    <option value="Equipo Darmax">Equipo Darmax</option>
                                                    {activeCollaborators.map(c => (
                                                        <option key={c.id || c.name} value={c.name}>{c.name} {c.puesto ? `(${c.puesto})` : ''}</option>
                                                    ))}
                                                </datalist>
                                                {formData.author && /(\s+y\s+|\s*,\s*|\s*&\s*)/i.test(formData.author) ? (
                                                    <p className="text-[8px] text-amber-600 dark:text-amber-400 mt-1 font-bold">
                                                        No uses nombres combinados como "Juan y Pedro".
                                                    </p>
                                                ) : (
                                                    <p className="text-[8px] text-gray-400 mt-1 italic">
                                                        Colaborador individual o equipo.
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block italic">Imagen de Portada (URL)</label>
                                            <input type="text" className="w-full bg-gray-50 dark:bg-gray-900 p-3 rounded-xl border-none font-bold text-[10px] outline-none" value={formData.image} onChange={e => setFormData({...formData, image: e.target.value})} placeholder="https://..." />
                                        </div>
                                        <div className="pt-4 flex items-center justify-between bg-gray-50 dark:bg-gray-900/40 p-4 rounded-2xl">
                                            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Publicar ahora</span>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input type="checkbox" checked={formData.published} onChange={e => setFormData({...formData, published: e.target.checked})} className="sr-only peer" />
                                                <div className="w-11 h-6 bg-gray-200 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* ÁREA DE TRABAJO: EDITOR DE BLOQUES */}
                            <div className="lg:col-span-8 space-y-6">
                                <div className="bg-white dark:bg-gray-800 p-6 sm:p-10 rounded-[3rem] border border-gray-100 dark:border-gray-700 shadow-xl min-h-[600px] flex flex-col relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mt-32" />
                                    
                                    <div className="flex flex-wrap gap-2 mb-10 pb-6 border-b dark:border-gray-700 relative z-10">
                                        {BLOCK_TYPES.map(bt => (
                                            <button key={bt.type} onClick={() => addBlock(bt.type)} className="flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-900 hover:bg-primary/10 hover:text-primary rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm border border-gray-100 dark:border-gray-700">
                                                <span className={bt.color}>{bt.icon}</span>{bt.label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="space-y-4 flex-1 relative z-10">
                                        {blocks.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-gray-100 dark:border-gray-700 rounded-3xl opacity-30">
                                                <FaPlus size={32} className="mb-4" />
                                                <p className="text-[10px] font-black uppercase tracking-widest">Elige un bloque para comenzar</p>
                                            </div>
                                        ) : (
                                            blocks.map((block, idx) => (
                                                <div key={block.id} className="group relative bg-gray-50/50 dark:bg-gray-900/30 p-6 rounded-[2rem] border border-transparent hover:border-primary/20 transition-all">
                                                    {/* Controles de Bloque */}
                                                    <div className="absolute -left-3 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                                        <button onClick={() => moveBlock(idx, -1)} className="p-2 bg-white dark:bg-gray-800 shadow-md rounded-lg text-gray-400 hover:text-primary transition-all"><FaChevronUp size={10}/></button>
                                                        <button onClick={() => moveBlock(idx, 1)} className="p-2 bg-white dark:bg-gray-800 shadow-md rounded-lg text-gray-400 hover:text-primary transition-all"><FaChevronDown size={10}/></button>
                                                        <button onClick={() => removeBlock(block.id)} className="p-2 bg-white dark:bg-gray-800 shadow-md rounded-lg text-gray-400 hover:text-red-500 transition-all"><FaTrash size={10}/></button>
                                                    </div>

                                                    <div className="space-y-4">
                                                        <div className="flex justify-between items-center px-1">
                                                            <div className="flex items-center gap-3">
                                                                <div className={`p-2 rounded-xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 ${BLOCK_TYPES.find(t => t.type === block.type)?.color}`}>
                                                                    {BLOCK_TYPES.find(t => t.type === block.type)?.icon}
                                                                </div>
                                                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">{BLOCK_TYPES.find(t => t.type === block.type)?.label}</span>
                                                            </div>
                                                        </div>

                                                        {/* Renderizado de Inputs de Bloque */}
                                                        {block.type === 'heading' && (
                                                            <div className="relative">
                                                                <RichTextToolbar onAction={() => {}} onUndo={() => handleBlockUndo(block.id)} onRedo={() => handleBlockRedo(block.id)} canUndo={(blockHistories[block.id]?.undo || []).length > 0} canRedo={(blockHistories[block.id]?.redo || []).length > 0} hideFormatting={true} accent={block.accent} onAccentChange={(newAccent) => updateBlock(block.id, block.content, newAccent)} />
                                                                <textarea rows="2" value={block.content} onChange={(e) => updateBlock(block.id, e.target.value, block.accent)} style={{ borderLeft: `8px solid ${ACCENT_COLORS[block.accent]?.hex || '#06b6d4'}`, backgroundColor: ACCENT_COLORS[block.accent]?.bg || 'rgba(6, 182, 212, 0.05)', fontSize: '28px', lineHeight: '1.3' }} className="w-full p-6 pl-12 rounded-r-2xl border-none font-black text-gray-800 dark:text-white outline-none transition-all resize-none overflow-hidden" placeholder="Título... (Usa // para resaltar)" />
                                                            </div>
                                                        )}

                                                        {block.type === 'paragraph' && (
                                                            <div className="relative">
                                                                <RichTextToolbar onAction={(action) => document.execCommand(action, false, null)} onUndo={() => handleBlockUndo(block.id)} onRedo={() => handleBlockRedo(block.id)} canUndo={(blockHistories[block.id]?.undo || []).length > 0} canRedo={(blockHistories[block.id]?.redo || []).length > 0} />
                                                                <div contentEditable suppressContentEditableWarning onBlur={(e) => updateBlock(block.id, e.currentTarget.innerHTML)} style={{ fontSize: '18px', lineHeight: '1.7' }} className="w-full bg-white dark:bg-gray-900 p-6 rounded-2xl border border-transparent focus:ring-2 focus:ring-primary/10 text-gray-600 dark:text-gray-300 outline-none min-h-[120px]" dangerouslySetInnerHTML={{ __html: block.content }} />
                                                            </div>
                                                        )}

                                                        {block.type === 'highlight' && (
                                                            <div className="space-y-2">
                                                                <div className="relative">
                                                                    <RichTextToolbar onAction={() => {}} onUndo={() => handleBlockUndo(block.id)} onRedo={() => handleBlockRedo(block.id)} canUndo={(blockHistories[block.id]?.undo || []).length > 0} canRedo={(blockHistories[block.id]?.redo || []).length > 0} hideFormatting={true} />
                                                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 italic">" Texto de la Cita / Frase "</p>
                                                                </div>
                                                                <textarea rows="3" style={{ fontSize: '22px', lineHeight: '1.6' }} className="w-full bg-white dark:bg-gray-900 p-8 rounded-2xl border-l-8 border-cyan-500 font-bold italic text-slate-700 outline-none focus:ring-2 focus:ring-cyan-500/10 leading-tight" value={block.content} onChange={e => updateBlock(block.id, e.target.value)} placeholder="Frase destacada o cita..." />
                                                            </div>
                                                        )}

                                                        {(block.type === 'video' || block.type === 'video-sidebar') && (
                                                            <div className="space-y-4">
                                                                {block.type === 'video-sidebar' && (
                                                                    <div className="flex items-center gap-4 bg-white dark:bg-gray-800 p-3 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm w-fit">
                                                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest italic px-1">Lado:</span>
                                                                        <div className="flex gap-1">
                                                                            <button onClick={() => updateBlock(block.id, block.content, block.accent, 'left')} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${block.align === 'left' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}>Izquierda</button>
                                                                            <button onClick={() => updateBlock(block.id, block.content, block.accent, 'right')} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${block.align === 'right' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-gray-100 text-gray-400 hover:bg-gray-100'}`}>Derecha</button>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                <input type="text" className="w-full bg-white dark:bg-gray-900 p-4 rounded-2xl border-none text-xs font-mono text-primary outline-none" value={block.content} onChange={e => updateBlock(block.id, e.target.value, block.accent, block.align)} placeholder="URL del video (YouTube, TikTok, Reels)..." />
                                                            </div>
                                                        )}

                                                        {block.type === 'image' && (
                                                            <input type="text" className="w-full bg-white dark:bg-gray-900 p-4 rounded-2xl border-none text-xs font-mono text-primary outline-none" value={block.content} onChange={e => updateBlock(block.id, e.target.value)} placeholder="URL de la imagen..." />
                                                        )}

                                                        {block.type === 'tip' && (
                                                            <div className="space-y-2">
                                                                <h4 className="text-[11px] font-black text-cyan-900 dark:text-cyan-400 px-1 flex items-center gap-2">💡 Tip clave de Darmax:</h4>
                                                                <textarea rows="2" style={{ fontSize: '16px', lineHeight: '1.6' }} className="w-full bg-cyan-50 dark:bg-cyan-900/20 p-6 rounded-2xl border border-cyan-100 text-cyan-800 italic outline-none focus:ring-2 focus:ring-cyan-500/20" value={block.content} onChange={e => updateBlock(block.id, e.target.value)} placeholder="Consejo práctico..." />
                                                            </div>
                                                        )}

                                                        {block.type === 'list' && (
                                                            <div contentEditable suppressContentEditableWarning onBlur={(e) => updateBlock(block.id, e.currentTarget.innerHTML)} style={{ fontSize: '18px', lineHeight: '1.7' }} className="w-full bg-white dark:bg-gray-900 p-6 rounded-2xl border border-transparent text-gray-600 font-medium outline-none min-h-[100px]" dangerouslySetInnerHTML={{ __html: block.content }} />
                                                        )}

                                                        {block.type === 'comparison' && (
                                                            <div className="space-y-6">
                                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                                    {(() => {
                                                                        let columns = [];
                                                                        try { columns = JSON.parse(block.content); } catch (e) { columns = []; }
                                                                        const colorMap = {
                                                                            cyan: { bg: 'bg-cyan-50/50', heading: 'text-cyan-950', text: 'text-cyan-900' },
                                                                            teal: { bg: 'bg-teal-50/50', heading: 'text-teal-950', text: 'text-teal-900' },
                                                                            indigo: { bg: 'bg-indigo-50/50', heading: 'text-indigo-950', text: 'text-indigo-900' },
                                                                            rose: { bg: 'bg-rose-50/50', heading: 'text-rose-950', text: 'text-rose-900' },
                                                                            amber: { bg: 'bg-amber-50/50', heading: 'text-amber-950', text: 'text-amber-900' },
                                                                        };
                                                                        return columns.map((col, cIdx) => {
                                                                            const cls = colorMap[col.accent] || colorMap.cyan;
                                                                            return (
                                                                                <div key={col.id || cIdx} className={`${cls.bg} p-6 rounded-[2rem] shadow-sm space-y-4 relative group/col`}>
                                                                                    <div className="flex justify-between items-center">
                                                                                        <select className="text-[9px] font-black bg-white/50 dark:bg-black/20 px-3 py-1.5 rounded-lg border-none outline-none uppercase tracking-widest text-primary" value={col.accent} onChange={(e) => { const newCols = [...columns]; newCols[cIdx].accent = e.target.value; updateBlock(block.id, JSON.stringify(newCols)); }}>{Object.entries(ACCENT_COLORS).map(([key, val]) => (<option key={key} value={key}>{val.label}</option>))}</select>
                                                                                        <button onClick={() => { const newCols = columns.filter((_, i) => i !== cIdx); updateBlock(block.id, JSON.stringify(newCols)); }} className="p-2 text-gray-400 hover:text-red-500 transition-colors"><FaTimesCircle size={14} /></button>
                                                                                    </div>
                                                                                    <input type="text" className={`w-full bg-transparent border-b border-black/5 font-black text-sm uppercase tracking-tight outline-none focus:border-primary py-1 ${cls.heading}`} placeholder="Título..." value={col.title} onChange={(e) => { const newCols = [...columns]; newCols[cIdx].title = e.target.value; updateBlock(block.id, JSON.stringify(newCols)); }} />
                                                                                    <div id={`col-editor-${block.id}-${cIdx}`} contentEditable suppressContentEditableWarning onBlur={(e) => { const newCols = [...columns]; newCols[cIdx].content = e.currentTarget.innerHTML; updateBlock(block.id, JSON.stringify(newCols)); }} className={`w-full min-h-[100px] text-xs outline-none leading-relaxed ${cls.text}`} dangerouslySetInnerHTML={{ __html: col.content }} />
                                                                                </div>
                                                                            );
                                                                        });
                                                                    })()}
                                                                </div>
                                                                <button onClick={() => { let columns = []; try { columns = JSON.parse(block.content); } catch (e) { columns = []; } const newCols = [...columns, { id: uuidv4(), title: 'Nueva Columna', content: 'Detalles...', accent: 'cyan' }]; updateBlock(block.id, JSON.stringify(newCols)); }} className="w-full py-4 border-2 border-dashed border-gray-100 dark:border-gray-700 rounded-3xl text-[10px] font-black uppercase tracking-widest text-gray-400 hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2"><FaPlus /> Añadir Columna</button>
                                                            </div>
                                                        )}

                                                        {block.type === 'extra' && (
                                                            <select className="w-full bg-white dark:bg-gray-900 p-4 rounded-2xl border-none text-sm font-bold text-primary outline-none shadow-sm" value={block.content} onChange={e => updateBlock(block.id, e.target.value)}>
                                                                <option value="">Selecciona un producto del catálogo...</option>
                                                                {extrasDisponibles.map(ex => ( <option key={ex.id} value={ex.id}>{ex.name} (${ex.basePrice})</option> ))}
                                                            </select>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </DraggableBottomSheet>
        );
    }

    return (
        <div className="animate-fade-in space-y-6 pb-16">
            {/* Bento Card: Encabezado Editor de Contenido */}
            <div className="p-5 sm:p-6 lg:p-7 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-xs border border-gray-100 dark:border-gray-700/80 mb-5 sm:mb-6 transition-all">
                <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                    <div className="space-y-1">
                        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white">
                            Editor de Contenido
                        </h1>
                        <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">
                            Administra artículos del sitio web y guías técnicas internas
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5 w-full xl:w-auto">
                        <button 
                            onClick={() => { resetForm(); setBlocks([{id: uuidv4(), type: 'heading', content: ''}]); setView('editor'); }} 
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold bg-primary hover:bg-primary-dark active:bg-primary-dark text-white shadow-md shadow-primary/25 transition-all active:scale-95"
                        >
                            <FaPlus className="text-xs" /> 
                            <span>Nuevo {activeTab === 'WEB' ? 'Artículo' : 'Guía Técnica'}</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex bg-gray-100 dark:bg-gray-900/50 p-1 rounded-2xl w-fit">
                <button onClick={() => setActiveTab('WEB')} className={`flex items-center gap-2 px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'WEB' ? 'bg-white dark:bg-gray-800 shadow-md text-primary' : 'text-gray-400'}`}><FaGlobe /> Sitio Web</button>
                <button onClick={() => setActiveTab('INTERNAL')} className={`flex items-center gap-2 px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'INTERNAL' ? 'bg-white dark:bg-gray-800 shadow-md text-indigo-600' : 'text-gray-400'}`}><FaShieldAlt /> Gestión Interna (Guías)</button>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-[3rem] border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-gray-900/50 border-b dark:border-gray-700"><th className="px-8 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Contenido</th><th className="px-8 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Información</th><th className="px-8 py-6 text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">Estatus</th><th className="px-8 py-6 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">Acciones</th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                            {loading ? ( <tr><td colSpan="4" className="py-20 text-center"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary mx-auto"></div></td></tr> ) : posts.length === 0 ? ( <tr><td colSpan="4" className="py-20 text-center text-gray-400 italic text-sm">No hay contenido en esta sección.</td></tr> ) : (
                                posts.map(post => (
                                    <tr key={post.id} className="group hover:bg-gray-50/50 dark:hover:bg-gray-900/20 transition-all">
                                        <td className="px-8 py-6"><div className="flex items-center gap-6"><div className="w-20 h-14 bg-gray-100 dark:bg-gray-700 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">{post.image ? <img src={post.image} className="w-full h-full object-cover" /> : <FaImage className="text-gray-300" />}</div><div className="min-w-0"><h3 className="font-black text-gray-800 dark:text-white uppercase text-sm truncate max-w-xs">{post.title}</h3><div className="flex items-center gap-2 mt-1"><span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-tighter shadow-sm ${activeTab === 'WEB' ? 'bg-primary/10 text-primary' : 'bg-indigo-100 text-indigo-600'}`}>{post.category}</span>{post.isLive && <span className="text-[9px] font-black bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded uppercase tracking-tighter shadow-sm">Live</span>}</div></div></div></td>
                                        <td className="px-8 py-6"><div className="space-y-1"><p className="text-[10px] font-black text-gray-800 dark:text-gray-200 uppercase tracking-tight italic">Por {post.author}</p><p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{format(new Date(post.createdAt), 'dd MMM yyyy', { locale: es })}</p></div></td>
                                        <td className="px-8 py-6 text-center">{post.published ? <div className="text-emerald-500 flex flex-col items-center gap-1"><FaCheckCircle size={16}/><span className="text-[8px] font-black uppercase">Público</span></div> : <div className="text-gray-400 opacity-50 flex flex-col items-center gap-1"><FaTimesCircle size={16}/><span className="text-[8px] font-black uppercase">Borrador</span></div>}</td>
                                        <td className="px-8 py-6 text-right"><div className="flex justify-end gap-2"><button onClick={() => handleEdit(post)} className="p-3 bg-gray-100 dark:bg-gray-700 text-gray-400 hover:text-blue-500 rounded-xl transition-all"><FaEdit size={14} /></button><button onClick={() => handleDelete(post)} className="p-3 bg-gray-100 dark:bg-gray-700 text-gray-400 hover:text-red-500 rounded-xl transition-all"><FaTrash size={14} /></button></div></td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Blog;
