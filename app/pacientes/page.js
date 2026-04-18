'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
    ArrowLeft, Search, Filter, Loader2, User, Activity,
    MessageSquare, Brain, Heart, Sparkles, Calendar, Zap, school, Home, School, ChevronDown, ChevronRight, CheckCircle2, Clock
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import PatientTable from '@/components/PatientTable';
import { calculateStatus, calculateAgeRange } from '@/lib/utils';

export default function PacientesPage() {
    const [patients, setPatients] = useState([]);
    const [filteredPatients, setFilteredPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState('ALL');
    const [filterRange, setFilterRange] = useState('ALL');
    const [filterOrigin, setFilterOrigin] = useState('ALL');

    useEffect(() => {
        fetchPatients();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [patients, searchTerm, activeFilter, filterRange, filterOrigin]);

    const fetchPatients = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('pacientes')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPatients(data);
        } catch (error) {
            console.error('Error fetching patients:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (id, updatedData) => {
        try {
            const { error } = await supabase
                .from('pacientes')
                .update({
                    nombre: updatedData.nombre,
                    edad: updatedData.edad,
                    rango_edad: updatedData.rango_edad,
                    sectores: updatedData.sectores,
                    procedencia: updatedData.procedencia
                })
                .eq('id', id);

            if (error) throw error;
            setPatients(prev => prev.map(p => p.id === id ? { ...p, ...updatedData } : p));
        } catch (error) {
            alert('Error al actualizar: ' + error.message);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('¿Deseas eliminar este expediente de la base de datos?')) return;
        try {
            const { error } = await supabase.from('pacientes').delete().eq('id', id);
            if (error) throw error;
            setPatients(prev => prev.filter(p => p.id !== id));
        } catch (error) {
            alert('Error al eliminar: ' + error.message);
        }
    };

    const applyFilters = () => {
        let result = patients;
        if (searchTerm) {
            result = result.filter(p => p.nombre.toLowerCase().includes(searchTerm.toLowerCase()));
        }
        if (activeFilter !== 'ALL') {
            result = result.filter(p => calculateStatus(p.edad, p.sectores?.length || 0) === activeFilter);
        }
        if (filterRange !== 'ALL') {
            result = result.filter(p => p.rango_edad === filterRange);
        }
        if (filterOrigin !== 'ALL') {
            result = result.filter(p => {
                const lowerOrigin = (p.procedencia || 'particular').toLowerCase();
                if (filterOrigin === 'PARTICULAR') return lowerOrigin === 'particular';
                return lowerOrigin !== 'particular';
            });
        }
        setFilteredPatients(result);
    };

    const groupPatientsByOrigin = (data) => {
        const groups = {};
        data.forEach(p => {
            const origin = p.procedencia && p.procedencia.toLowerCase() !== 'particular'
                ? p.procedencia.toUpperCase()
                : 'PARTICULARES';
            if (!groups[origin]) groups[origin] = [];
            groups[origin].push(p);
        });
        return Object.keys(groups).sort((a, b) => {
            if (a === 'PARTICULARES') return 1;
            if (b === 'PARTICULARES') return -1;
            return a.localeCompare(b);
        }).reduce((acc, key) => { acc[key] = groups[key]; return acc; }, {});
    };

    // Workshop Logic with Thresholds
    const generateWorkshops = () => {
        const ready = [];
        const pending = [];
        const ageRanges = ['2 a 4 años', '5 a 7 años', '8 años (Transición)', '9 a 11 años', '12 a 14 años'];

        const categories = [
            { id: 'Emoción', name: 'Inteligencia Emocional', tag: 'Emoción', icon: Heart, color: 'text-rose-500', bg: 'bg-rose-50', from: 'from-rose-500', to: 'to-rose-600' },
            { id: 'Atención', name: 'Atención y Memoria', tag: 'Atención', icon: Brain, color: 'text-purple-500', bg: 'bg-purple-50', from: 'from-purple-500', to: 'to-purple-600' },
            { id: 'Lenguaje', name: 'Habilidades de Lenguaje', tag: 'Lenguaje', icon: MessageSquare, color: 'text-blue-500', bg: 'bg-blue-50', from: 'from-blue-500', to: 'to-blue-600' }
        ];

        const pairs = [[categories[0], categories[2]], [categories[1], categories[2]], [categories[0], categories[1]]];

        ageRanges.forEach(range => {
            const patientsInRange = patients.filter(p => p.rango_edad === range);
            let childrenAssignedToIntegral = new Set();

            const clusterByOriginFunc = (group) => {
                const origins = {};
                group.forEach(p => {
                    const origin = p.procedencia && p.procedencia.toLowerCase() !== 'particular' ? p.procedencia : 'Particular';
                    if (!origins[origin]) origins[origin] = [];
                    origins[origin].push(p);
                });
                return origins;
            };

            // 1. Integral Workshops
            pairs.forEach(([catA, catB]) => {
                const potentialIntegralGroup = patientsInRange.filter(p => {
                    const sects = (p.sectores || []).map(s => s.toLowerCase());
                    return sects.some(s => s.includes(catA.tag.toLowerCase())) && sects.some(s => s.includes(catB.tag.toLowerCase()));
                });

                if (potentialIntegralGroup.length > 0) {
                    const originClusters = clusterByOriginFunc(potentialIntegralGroup);
                    Object.entries(originClusters).forEach(([originName, group]) => {
                        const wsData = {
                            isIntegral: true,
                            title: `Taller Integral: ${catA.tag} y ${catB.tag}`,
                            range, origin: originName, children: group, categoryA: catA, categoryB: catB,
                            gradient: `bg-gradient-to-br ${catA.from} ${catB.to}`
                        };

                        if (group.length >= 5) {
                            const numGroups = Math.ceil(group.length / 10);
                            const groupSize = Math.ceil(group.length / numGroups);
                            for (let i = 0; i < numGroups; i++) {
                                const subGroup = group.slice(i * groupSize, (i + 1) * groupSize);
                                const groupSuffix = numGroups > 1 ? ` (G.${String.fromCharCode(65 + i)})` : '';
                                const sourceTag = originName !== 'Particular' ? ` - ${originName}` : '';
                                ready.push({ ...wsData, id: `INT-${range}-${catA.tag}-${catB.tag}-${originName}-${i}`, title: `${wsData.title}${sourceTag}${groupSuffix}`, children: subGroup });
                            }
                            group.forEach(p => childrenAssignedToIntegral.add(`${p.id}-${catA.tag}-${catB.tag}`));
                        } else {
                            pending.push({ ...wsData, id: `PEND-INT-${range}-${catA.tag}-${catB.tag}-${originName}` });
                        }
                    });
                }
            });

            // 2. Individual Workshops
            categories.forEach(cat => {
                const potentialGroup = patientsInRange.filter(p => {
                    const sects = (p.sectores || []).map(s => s.toLowerCase());
                    const hasTag = sects.some(s => s.includes(cat.tag.toLowerCase()));
                    if (!hasTag) return false;
                    const otherCats = categories.filter(c => c.tag !== cat.tag);
                    const isPartOfAnyIntegral = otherCats.some(other => childrenAssignedToIntegral.has(`${p.id}-${cat.tag}-${other.tag}`) || childrenAssignedToIntegral.has(`${p.id}-${other.tag}-${cat.tag}`));
                    return !isPartOfAnyIntegral;
                }).map(p => ({ ...p, isDouble: (p.sectores || []).length > 1 }));

                const originClusters = clusterByOriginFunc(potentialGroup);
                Object.entries(originClusters).forEach(([originName, group]) => {
                    const wsData = {
                        range, origin: originName, children: group, category: cat,
                        title: `Taller de ${cat.name}`
                    };

                    if (group.length >= 5) {
                        const numGroups = Math.ceil(group.length / 10);
                        const groupSize = Math.ceil(group.length / numGroups);
                        for (let i = 0; i < numGroups; i++) {
                            const subGroup = group.slice(i * groupSize, (i + 1) * groupSize);
                            const groupSuffix = numGroups > 1 ? ` (G.${String.fromCharCode(65 + i)})` : '';
                            const sourceTag = originName !== 'Particular' ? ` - ${originName}` : '';
                            ready.push({ ...wsData, id: `${range}-${cat.tag}-${originName}-${i}`, title: `${wsData.title}${sourceTag}${groupSuffix}`, children: subGroup });
                        }
                    } else if (group.length > 0) {
                        pending.push({ ...wsData, id: `PEND-${range}-${cat.tag}-${originName}` });
                    }
                });
            });
        });
        return { ready, pending };
    };

    const { ready: readyWorkshops, pending: pendingWorkshops } = generateWorkshops();
    const groupedPatients = groupPatientsByOrigin(filteredPatients);

    return (
        <div className="min-h-screen bg-white font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">
            {/* Minimalist Header */}
            <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-100 px-4 md:px-0">
                <div className="max-w-7xl mx-auto py-4 md:py-6 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center justify-between w-full md:w-auto gap-4 md:gap-6">
                        <Link href="/" className="group flex items-center gap-2 text-slate-400 hover:text-slate-950 transition-all">
                            <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                            <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Panel Principal</span>
                        </Link>
                        <div className="hidden sm:block h-6 w-px bg-slate-100"></div>
                        <div className="flex items-center gap-3">
                            <div className="bg-slate-950 p-2 rounded-xl text-white shadow-xl shadow-slate-200 shrink-0">
                                <Activity size={18} />
                            </div>
                            <h1 className="text-lg md:text-xl font-serif italic tracking-tight text-slate-950">NeuroSync <span className="text-[10px] font-black uppercase tracking-[0.3em] ml-2 text-slate-300 not-italic">Premium</span></h1>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-16">
                {/* Intro Section */}
                <div className="max-w-4xl mb-12 md:mb-24 animate-in fade-in slide-in-from-bottom-4 duration-1000">
                    <h2 className="text-4xl md:text-7xl font-serif leading-tight text-slate-950 mb-8 font-bold tracking-tight">Capacidad <br /><span className="italic text-blue-600 font-normal">y Segmentación</span></h2>
                    <p className="text-lg md:text-xl text-slate-400 font-light leading-relaxed max-w-2xl">
                        Automatización clínica de alta sensibilidad. Solo sugerimos talleres listos para agendar, optimizando el tiempo de la especialista.
                    </p>
                </div>

                {/* Ready Workshops Section */}
                <section className="mb-20 md:mb-32">
                    <div className="flex items-center justify-between mb-8 md:mb-12">
                        <div className="flex items-center gap-4">
                            <div className="w-8 md:w-12 h-px bg-slate-200"></div>
                            <h3 className="text-xs md:text-sm font-black text-slate-400 uppercase tracking-[0.4em]">Talleres Sugeridos (Listos)</h3>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-black text-emerald-600 bg-emerald-50 px-4 py-2 rounded-full uppercase tracking-widest shadow-sm">
                            <CheckCircle2 size={14} />
                            {readyWorkshops.length} Grupos Disponibles
                        </div>
                    </div>

                    {readyWorkshops.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
                            {readyWorkshops.map((ws, idx) => (
                                <div
                                    key={ws.id}
                                    className={`group bg-white p-8 md:p-10 rounded-[2.5rem] md:rounded-[4rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-700 animate-in fade-in slide-in-from-bottom-8 relative overflow-hidden flex flex-col`}
                                >
                                    {ws.isIntegral && <div className={`absolute top-0 left-0 w-full h-2 ${ws.gradient} opacity-80`}></div>}
                                    <div className="flex justify-between items-start mb-8 md:mb-10">
                                        <div className="flex gap-2">
                                            {ws.isIntegral ? (
                                                <div className="flex gap-2">
                                                    <div className={`${ws.categoryA.bg} ${ws.categoryA.color} p-3 rounded-2xl shadow-inner`}><ws.categoryA.icon size={18} /></div>
                                                    <div className={`${ws.categoryB.bg} ${ws.categoryB.color} p-3 rounded-2xl shadow-inner`}><ws.categoryB.icon size={18} /></div>
                                                </div>
                                            ) : (
                                                <div className={`${ws.category.bg} ${ws.category.color} p-4 rounded-[1.5rem] shadow-inner`}><ws.category.icon size={28} /></div>
                                            )}
                                        </div>
                                        <div className="bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0 border border-emerald-100">
                                            <Sparkles size={12} className="animate-pulse" />
                                            <span className="text-[9px] font-black uppercase tracking-widest">Listo</span>
                                        </div>
                                    </div>
                                    <h4 className={`text-2xl md:text-3xl font-serif italic text-slate-900 mb-2 leading-tight group-hover:text-blue-600 transition-colors font-bold`}>{ws.title}</h4>
                                    <div className="flex items-center gap-3 mb-8">
                                        <Calendar size={14} className="text-slate-400" />
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{ws.range}</p>
                                        <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{ws.origin}</p>
                                    </div>
                                    <div className="space-y-3 mb-8 bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100">
                                        <div className="flex justify-between items-end"><p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Aforo Máximo</p><span className="text-xs font-black text-slate-900">{ws.children.length}/10</span></div>
                                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                                            <div className="h-full rounded-full transition-all duration-1000 bg-blue-600" style={{ width: `${(ws.children.length / 10) * 100}%` }}></div>
                                        </div>
                                    </div>
                                    <button className="w-full mt-auto py-5 rounded-[1.5rem] bg-slate-950 text-white text-[10px] font-black uppercase tracking-[0.3em] hover:bg-blue-600 transition-all shadow-xl shadow-slate-200 min-h-[44px]">Ver Detalles</button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-20 text-center bg-slate-50/50 rounded-[3rem] border border-dashed border-slate-200">
                            <p className="text-slate-400 italic font-serif text-lg">No hay grupos que alcancen el mínimo de 5 pacientes aún.</p>
                        </div>
                    )}
                </section>

                {/* Pending Workshops Section */}
                <section className="mb-24 md:mb-40">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-8 md:w-16 h-px bg-slate-100"></div>
                        <h3 className="text-[10px] font-black text-slate-300 uppercase tracking-[0.5em]">Grupos en formación (Pendientes)</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {pendingWorkshops.map((ws, idx) => (
                            <div key={ws.id} className="bg-white/40 p-6 rounded-[2rem] border border-slate-50 hover:bg-white transition-all group shadow-sm flex flex-col justify-between min-h-[140px]">
                                <div>
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-2">
                                            <Clock size={12} className="text-amber-400" />
                                            <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{ws.children.length}/5</span>
                                        </div>
                                        <p className="text-[8px] font-black text-slate-200 uppercase tracking-widest truncate max-w-[80px]">{ws.origin}</p>
                                    </div>
                                    <p className="text-xs font-serif italic text-slate-500 line-clamp-2 leading-tight group-hover:text-amber-600 transition-colors uppercase font-bold">
                                        {ws.title}
                                    </p>
                                </div>
                                <div className="mt-4 pt-4 border-t border-slate-50/50">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">{ws.range}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Archive Section */}
                <section>
                    <div className="flex flex-col xl:flex-row items-start xl:items-end justify-between gap-8 mb-16">
                        <div className="flex items-center gap-4">
                            <div className="w-8 md:w-12 h-px bg-slate-200"></div>
                            <h3 className="text-xs md:text-sm font-black text-slate-300 uppercase tracking-[0.4em]">Carpeta de Expedientes</h3>
                        </div>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full xl:w-auto">
                            <div className="relative flex-grow">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                <input
                                    type="text"
                                    placeholder="Buscar paciente..."
                                    value={searchTerm}
                                    className="pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white transition-all font-bold text-sm w-full xl:w-80 min-h-[44px]"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-12 md:space-y-24">
                        {Object.entries(groupedPatients).map(([origin, group]) => (
                            <div key={origin}>
                                <div className="flex items-center gap-6 mb-10">
                                    <div className={`p-4 rounded-[1.5rem] ${origin === 'PARTICULARES' ? 'bg-slate-50 text-slate-400' : 'bg-slate-950 text-white shadow-2xl shadow-slate-200'}`}>
                                        {origin === 'PARTICULARES' ? <Home size={24} /> : <School size={24} />}
                                    </div>
                                    <div>
                                        <h4 className="text-3xl md:text-5xl font-serif font-black italic text-slate-950 tracking-tight leading-none mb-2">{origin}</h4>
                                        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{group.length} Pacientes en esta sección</p>
                                    </div>
                                </div>
                                <div className="bg-white rounded-[2.5rem] md:rounded-[4rem] border border-slate-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.03)] overflow-hidden">
                                    <PatientTable patients={group} isEditable={true} onUpdate={handleUpdate} onDelete={handleDelete} />
                                </div>
                                <div className="mt-16 md:mt-24 flex items-center gap-6 opacity-10">
                                    <div className="h-px flex-grow bg-slate-950"></div>
                                    <Sparkles size={12} className="text-slate-950" />
                                    <div className="h-px flex-grow bg-slate-950"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </main>

            <footer className="mt-32 py-24 bg-white border-t border-slate-50 text-center">
                <Activity className="text-blue-600 mx-auto mb-8" size={32} />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] mb-4">NeuroSync Intelligence 💎</p>
                <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest">Elite Clinical Management v2.5</p>
            </footer>

            <style jsx global>{`
                .font-serif { font-family: var(--font-playfair), serif; }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
}
