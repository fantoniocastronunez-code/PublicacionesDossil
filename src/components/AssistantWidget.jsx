import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  MessageCircle,
  ArrowRight,
  Loader2,
  Bot,
  Calendar,
  Gauge,
} from 'lucide-react';
import { useVehicleStore } from '../store/useVehicleStore';
import { useSettingsStore, buildVehicleWhatsAppUrl } from '../store/useSettingsStore';
import { useAssistantStore } from '../store/useAssistantStore';
import { buildPublicVehicleSummary, recommendVehiclesLocally } from '../utils/stockAdvisor';

const QUICK_PROMPTS = [
  'Camión con equipo de frío -18°C',
  'Camión para 5.000 kg o pallets',
  'Camioneta 4x4 para trabajo',
  'Furgón cerrado para reparto',
  'Vehículo bajo $20 millones',
];

const WELCOME_MSG = {
  id: 'welcome',
  role: 'assistant',
  text: '**¿En qué puedo ayudarte hoy?** Cuéntame qué tipo de vehículo, capacidad de carga, equipo de frío o presupuesto buscas y te recomiendo opciones reales de nuestro stock.',
  recommendations: [],
};

function renderBoldText(text = '') {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-extrabold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default function AssistantWidget() {
  const location = useLocation();
  const { vehiculos, fetchVehiculos } = useVehicleStore();
  const whatsappNumber = useSettingsStore((s) => s.whatsappNumber);
  const whatsappMessage = useSettingsStore((s) => s.whatsappMessage);

  const open = useAssistantStore((s) => s.isOpen);
  const setOpen = useAssistantStore((s) => s.setOpen);
  const pendingPrompt = useAssistantStore((s) => s.pendingPrompt);
  const clearPendingPrompt = useAssistantStore((s) => s.clearPendingPrompt);

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [thinking, setThinking] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  // Ocultar en pantallas internas de gestión
  const hiddenRoutes = ['/admin', '/agregar', '/editar', '/login'];
  const isHidden =
    hiddenRoutes.some((r) => location.pathname.startsWith(r)) ||
    location.pathname.endsWith('/publicar');

  useEffect(() => {
    if (open && vehiculos.length === 0) {
      fetchVehiculos();
    }
  }, [open, vehiculos.length, fetchVehiculos]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open, messages, thinking]);

  // Ejecutar consulta disparada desde el bloque principal de Home
  useEffect(() => {
    if (open && pendingPrompt && !thinking) {
      const promptToRun = pendingPrompt;
      clearPendingPrompt();
      sendMessage(promptToRun);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt, thinking]);

  if (isHidden) return null;

  const sendMessage = async (rawText) => {
    const text = String(rawText ?? input).trim();
    if (!text || thinking) return;

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      recommendations: [],
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setThinking(true);

    try {
      let result = null;

      // 1. Intentar con el endpoint serverless /api/asistente (Gemini si está configurado en Vercel)
      try {
        const res = await fetch('/api/asistente', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            stock: vehiculos.map(buildPublicVehicleSummary),
          }),
        });
        if (res.ok) {
          result = await res.json();
        }
      } catch {
        // Silencioso: usamos motor local inteligente
      }

      // 2. Respaldo instantáneo: motor local de recomendaciones sobre stock real
      if (!result || !result.reply) {
        result = recommendVehiclesLocally(text, vehiculos);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: result.reply,
          recommendations: Array.isArray(result.recommendations) ? result.recommendations : [],
          mode: result.mode,
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const resetChat = () => {
    setMessages([WELCOME_MSG]);
    setInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <>
      {/* Botón flotante animado con llamada de atención sutil */}
      {!open && (
        <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 bg-white dark:bg-[#14171d] text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-700 text-xs font-bold px-3 py-1.5 rounded-lg shadow-md hover:border-[#1b3b8a] transition-colors cursor-pointer animate-dossil-float"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            ¿Te ayudo a elegir?
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="dossil-shimmer-btn relative inline-flex items-center gap-2.5 bg-[#1b3b8a] hover:bg-[#142c68] text-white font-extrabold text-sm px-4 sm:px-5 py-3 rounded-xl shadow-xl border border-[#142c68] transition-colors cursor-pointer"
            aria-label="Abrir Asistente IA"
          >
            <span className="relative flex h-5 w-5 items-center justify-center">
              <span className="absolute inline-flex h-full w-full rounded-full bg-amber-300/60 animate-dossil-ring" />
              <Sparkles className="w-4 h-4 text-amber-300 relative z-10 animate-dossil-float" />
            </span>
            <span className="hidden sm:inline">Asistente IA</span>
            <span className="sm:hidden">Ayuda IA</span>
          </button>
        </div>
      )}

      {/* Ventana de chat */}
      {open && (
        <div
          className="fixed inset-0 sm:inset-auto sm:bottom-5 sm:right-5 z-50 w-full sm:w-[420px] h-full sm:h-[600px] sm:max-h-[85vh] bg-white dark:bg-[#14171d] sm:rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden"
          role="dialog"
          aria-label="Asistente IA Dossil Automotriz"
        >
          {/* Header sólido Navy con franja roja */}
          <div className="px-4 py-3.5 bg-[#1b3b8a] text-white flex items-center justify-between gap-2 shrink-0 border-b-[3px] border-[#dc2626]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-extrabold text-sm leading-tight truncate">
                  Asistente IA Dossil
                </h2>
                <p className="text-[11px] text-indigo-100 truncate">
                  Te ayudo a elegir según tu carga y uso
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={resetChat}
                className="p-2 rounded-xl hover:bg-white/20 transition-colors cursor-pointer"
                title="Reiniciar conversación"
                aria-label="Reiniciar conversación"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-xl hover:bg-white/20 transition-colors cursor-pointer"
                title="Cerrar asistente"
                aria-label="Cerrar asistente"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mensajes */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-900/60">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                      isUser
                        ? 'bg-[#1b3b8a] text-white rounded-br-sm'
                        : 'bg-white dark:bg-[#1b1f27] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-bl-sm'
                    }`}
                  >
                    {renderBoldText(msg.text)}
                  </div>

                  {/* Tarjetas de vehículos recomendados */}
                  {!isUser && Array.isArray(msg.recommendations) && msg.recommendations.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2">
                      {msg.recommendations.map((rec) => {
                        const v = vehiculos.find((item) => item.id === rec.id);
                        if (!v) return null;
                        const img =
                          v.fotos?.[0] ||
                          'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=400';
                        const marca = v.fichaTecnica?.marca || '';
                        const modelo = v.fichaTecnica?.modelo || '';
                        const anio = v.fichaTecnica?.anio || '';
                        const km = v.fichaTecnica?.kilometraje;
                        const precio = v.comercial?.precio
                          ? new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(v.comercial.precio)
                          : null;
                        const waUrl = buildVehicleWhatsAppUrl({
                          vehiculo: v,
                          whatsappNumber,
                          whatsappMessage,
                        });

                        return (
                          <div
                            key={v.id}
                            className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm hover:border-indigo-400 transition-colors"
                          >
                            <div className="flex gap-3 p-2.5">
                              <Link
                                to={`/vehiculo/${v.id}`}
                                onClick={() => setOpen(false)}
                                className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-900 shrink-0"
                              >
                                <img src={img} alt={`${marca} ${modelo}`} className="w-full h-full object-cover" />
                              </Link>
                              <div className="flex-1 min-w-0">
                                <Link
                                  to={`/vehiculo/${v.id}`}
                                  onClick={() => setOpen(false)}
                                  className="block font-black text-xs uppercase text-indigo-600 dark:text-indigo-400 truncate"
                                >
                                  {marca}
                                </Link>
                                <Link
                                  to={`/vehiculo/${v.id}`}
                                  onClick={() => setOpen(false)}
                                  className="block font-bold text-sm text-gray-900 dark:text-white truncate hover:text-indigo-600"
                                >
                                  {modelo}
                                </Link>
                                <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                                  {anio && (
                                    <span className="inline-flex items-center gap-0.5">
                                      <Calendar className="w-3 h-3" /> {anio}
                                    </span>
                                  )}
                                  {km ? (
                                    <span className="inline-flex items-center gap-0.5">
                                      <Gauge className="w-3 h-3" /> {Number(km).toLocaleString('es-CL')} km
                                    </span>
                                  ) : null}
                                </div>
                                {precio && (
                                  <p className="text-sm font-black text-gray-900 dark:text-white mt-0.5">
                                    {precio}
                                    {v.comercial?.masIva && (
                                      <span className="ml-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                                        +IVA
                                      </span>
                                    )}
                                  </p>
                                )}
                              </div>
                            </div>

                            {rec.reason && (
                              <div className="px-2.5 pb-2">
                                <p className="text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 rounded-lg">
                                  ✓ {rec.reason}
                                </p>
                              </div>
                            )}

                            <div className="px-2.5 pb-2.5 flex gap-2">
                              <Link
                                to={`/vehiculo/${v.id}`}
                                onClick={() => setOpen(false)}
                                className="flex-1 inline-flex items-center justify-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-1.5 rounded-xl transition-colors"
                              >
                                Ver ficha <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-colors"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Sugerencias rápidas al inicio */}
            {messages.length === 1 && !thinking && (
              <div className="pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                  Sugerencias rápidas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-xs font-semibold bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 text-gray-700 dark:text-gray-200 px-3 py-1.5 rounded-full transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {thinking && (
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3.5 py-2.5 rounded-2xl w-fit">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                Buscando en nuestro stock...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              maxLength={400}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ej: Necesito un camión para 5.000 kg..."
              className="flex-1 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer shrink-0"
              aria-label="Enviar mensaje"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
