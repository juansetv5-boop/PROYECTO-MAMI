'use client';

import React, { useState } from 'react';
import { Upload, FileSpreadsheet, Plus, Check, AlertCircle, Users, Activity } from 'lucide-react';
import ExcelImporter from '@/components/ExcelImporter';
import PatientTable from '@/components/PatientTable';
import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link';

export default function Home() {
  const [patients, setPatients] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ type: null, message: '' });
  const [isSuccess, setIsSuccess] = useState(false);

  const handleExcelData = (data) => {
    setPatients(data);
    setUploadStatus({ type: 'success', message: `${data.length} pacientes procesados correctamente.` });
    setIsSuccess(false);
  };

  const saveToSupabase = async () => {
    if (patients.length === 0) return;

    setIsUploading(true);
    setUploadStatus({ type: 'info', message: 'Guardando en la base de datos...' });

    try {
      // Map candidates for database
      const dataToInsert = patients.map(p => ({
        nombre: p.nombre,
        edad: p.edad,
        motivo_consulta: p.motivo_consulta || 'Importado desde Excel',
        sectores: p.sectores,
        rango_edad: p.rango_edad,
        nivel_lenguaje: p.nivel_lenguaje || 1,
        nivel_atencion: p.nivel_atencion || 1,
        nivel_emocion: p.nivel_emocion || 1,
      }));

      const { error } = await supabase
        .from('pacientes')
        .insert(dataToInsert);

      if (error) throw error;

      setIsSuccess(true);
      setPatients([]);
    } catch (error) {
      console.error('Error saving patients:', error);
      setUploadStatus({ type: 'error', message: 'Error al guardar: ' + error.message });
    } finally {
      setIsUploading(false);
    }
  };

  const resetUpload = () => {
    setIsSuccess(false);
    setPatients([]);
    setUploadStatus({ type: null, message: '' });
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <Activity size={24} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-blue-900">NeuroSync</h1>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/pacientes"
              className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
            >
              <Users size={16} />
              Historial
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isSuccess ? (
          /* Success View */
          <div className="max-w-2xl mx-auto mt-12 text-center bg-white p-12 rounded-3xl border border-slate-200 shadow-xl">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 scale-110 border-4 border-emerald-50">
              <Check size={40} strokeWidth={3} />
            </div>
            <h2 className="text-3xl font-bold text-slate-800 mb-4">¡Carga Exitosa!</h2>
            <p className="text-slate-600 mb-10 text-lg">Los pacientes han sido registrados correctamente en el sistema.</p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/pacientes"
                className="bg-blue-600 text-white font-bold py-4 px-8 rounded-2xl flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg hover:shadow-blue-200"
              >
                <Users size={20} />
                Ver todos los pacientes
              </Link>
              <button
                onClick={resetUpload}
                className="bg-slate-100 text-slate-700 font-bold py-4 px-8 rounded-2xl flex items-center justify-center gap-2 hover:bg-slate-200 transition-all"
              >
                <Upload size={20} />
                Subir nuevo Excel
              </button>
            </div>
          </div>
        ) : (
          /* Import View */
          <>
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-slate-800 mb-2 font-display tracking-tight">Importar Pacientes</h2>
              <p className="text-slate-600">Sube tu archivo de Excel para clasificar y registrar automáticamente a los niños.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Import Area */}
              <div className="lg:col-span-4 flex flex-col gap-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <FileSpreadsheet className="text-blue-500" size={20} />
                    Cargar Archivo
                  </h3>
                  <ExcelImporter onDataLoaded={handleExcelData} />

                  {uploadStatus.message && (
                    <div className={`mt-4 p-3 rounded-lg flex items-start gap-2 text-sm ${uploadStatus.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                      uploadStatus.type === 'error' ? 'bg-red-50 text-red-700 border border-red-100' :
                        'bg-blue-50 text-blue-700 border border-blue-100'
                      }`}>
                      {uploadStatus.type === 'success' ? <Check size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
                      <span>{uploadStatus.message}</span>
                    </div>
                  )}
                </div>

                <div className="bg-blue-900 rounded-2xl p-6 text-white shadow-lg overflow-hidden relative">
                  <div className="relative z-10">
                    <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                      <Users size={20} />
                      Resumen de Importación
                    </h3>
                    <div className="space-y-3 mt-4">
                      <div className="flex justify-between items-center border-b border-blue-800 pb-2">
                        <span className="text-blue-200 text-sm">Total Pacientes</span>
                        <span className="text-2xl font-bold">{patients.length}</span>
                      </div>
                      <button
                        disabled={patients.length === 0 || isUploading}
                        onClick={saveToSupabase}
                        className="w-full mt-4 bg-white text-blue-900 font-bold py-4 px-4 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-inner active:scale-95"
                      >
                        {isUploading ? 'Guardando...' : (
                          <>
                            <Plus size={20} />
                            Guardar en Base de Datos
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-blue-800 rounded-full opacity-50 blur-2xl"></div>
                </div>
              </div>

              {/* Preview Area */}
              <div className="lg:col-span-8">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
                  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <h3 className="font-semibold text-slate-800">Previsualización de Clasificación</h3>
                    <div className="flex gap-4 text-[10px] font-bold uppercase tracking-wider">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                        <span className="text-slate-500">Normal</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                        <span className="text-slate-500">Comorbilidad</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
                        <span className="text-slate-500">Revisión</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-0 overflow-x-auto">
                    <PatientTable patients={patients} />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="mt-12 py-8 bg-slate-100 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-slate-500 text-sm">© 2026 NeuroSync - Sistema de Gestión Neuropsicológica</p>
        </div>
      </footer>
    </div>
  );
}
