'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, Filter, Loader2, User, Activity, MoreVertical } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import PatientTable from '@/components/PatientTable';
import { calculateStatus } from '@/lib/utils';

export default function PacientesPage() {
    const [patients, setPatients] = useState([]);
    const [filteredPatients, setFilteredPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState('ALL');

    useEffect(() => {
        fetchPatients();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [patients, searchTerm, activeFilter]);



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
                    edad: updatedData.edad,
                    sectores: updatedData.sectores
                })
                .eq('id', id);

            if (error) throw error;

            // Update local state
            setPatients(prev => prev.map(p => p.id === id ? { ...p, ...updatedData } : p));
        } catch (error) {
            alert('Error al actualizar: ' + error.message);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('¿Estás seguro de que deseas eliminar este registro?')) return;

        try {
            const { error } = await supabase
                .from('pacientes')
                .delete()
                .eq('id', id);

            if (error) throw error;

            // Update local state
            setPatients(prev => prev.filter(p => p.id !== id));
        } catch (error) {
            alert('Error al eliminar: ' + error.message);
        }
    };

    const applyFilters = () => {
        let result = patients;

        if (searchTerm) {
            result = result.filter(p =>
                p.nombre.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (activeFilter !== 'ALL') {
            result = result.filter(p => {
                const status = calculateStatus(p.edad, p.sectores ? p.sectores.length : 0);
                return status === activeFilter;
            });
        }

        setFilteredPatients(result);
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link
                            href="/"
                            className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
                            title="Volver"
                        >
                            <ArrowLeft size={20} />
                        </Link>
                        <div className="flex items-center gap-2">
                            <div className="bg-blue-600 p-2 rounded-lg text-white">
                                <Activity size={20} />
                            </div>
                            <h1 className="text-xl font-bold tracking-tight text-blue-900">NeuroSync</h1>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-800 mb-2 tracking-tight">Historial de Pacientes</h2>
                        <p className="text-slate-600">Consulta y filtra todos los registros capturados desde Excel.</p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder="Buscar por nombre..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none w-full sm:w-64 transition-all shadow-sm"
                            />
                        </div>
                    </div>
                </div>

                {/* Filters Strip */}
                <div className="flex flex-wrap gap-2 mb-6">
                    <button
                        onClick={() => setActiveFilter('ALL')}
                        className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border ${activeFilter === 'ALL'
                            ? 'bg-blue-900 text-white border-blue-900 shadow-md'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                            }`}
                    >
                        Todos ({patients.length})
                    </button>
                    <button
                        onClick={() => setActiveFilter('BLUE')}
                        className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border flex items-center gap-2 ${activeFilter === 'BLUE'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                            : 'bg-white text-blue-600 border-blue-100 hover:bg-blue-50'
                            }`}
                    >
                        <div className={`w-2 h-2 rounded-full ${activeFilter === 'BLUE' ? 'bg-white' : 'bg-blue-500'}`}></div>
                        Comorbilidad
                    </button>
                    <button
                        onClick={() => setActiveFilter('GREEN')}
                        className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border flex items-center gap-2 ${activeFilter === 'GREEN'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                            : 'bg-white text-emerald-600 border-emerald-100 hover:bg-emerald-50'
                            }`}
                    >
                        <div className={`w-2 h-2 rounded-full ${activeFilter === 'GREEN' ? 'bg-white' : 'bg-emerald-500'}`}></div>
                        Normal
                    </button>
                    <button
                        onClick={() => setActiveFilter('RED')}
                        className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border flex items-center gap-2 ${activeFilter === 'RED'
                            ? 'bg-red-600 text-white border-red-600 shadow-md'
                            : 'bg-white text-red-600 border-red-100 hover:bg-red-50'
                            }`}
                    >
                        <div className={`w-2 h-2 rounded-full ${activeFilter === 'RED' ? 'bg-white' : 'bg-red-500'}`}></div>
                        Revisión
                    </button>
                </div>

                {/* Table/Content Area */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
                            <Loader2 className="animate-spin mb-4 text-blue-500" size={32} />
                            <p className="text-sm font-medium">Cargando pacientes...</p>
                        </div>
                    ) : (
                        <PatientTable
                            patients={filteredPatients}
                            isEditable={true}
                            onUpdate={handleUpdate}
                            onDelete={handleDelete}
                        />
                    )}
                </div>
            </main>

            <footer className="mt-12 py-8 bg-slate-100 border-t border-slate-200">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p className="text-slate-500 text-sm">© 2026 NeuroSync - Sistema de Gestión Neuropsicológica</p>
                </div>
            </footer>
        </div>
    );
}
