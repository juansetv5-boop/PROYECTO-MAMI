'use client';

import React from 'react';
import { User, Calendar, Tag, AlertTriangle, Trash2, Save, X, Plus } from 'lucide-react';
import { calculateStatus, getStatusStyles } from '@/lib/utils';

export default function PatientTable({ patients, onUpdate, onDelete, isEditable = false }) {
    const [editingRow, setEditingRow] = React.useState(null);
    const [editData, setEditData] = React.useState({});

    if (!patients || patients.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <User size={48} className="mb-4 opacity-20" />
                <p className="text-sm font-medium italic">No hay datos para mostrar</p>
                <p className="text-xs mt-1">Sube un archivo Excel para ver la previsualización</p>
            </div>
        );
    }

    const startEditing = (patient) => {
        setEditingRow(patient.id);
        setEditData({ ...patient });
    };

    const cancelEditing = () => {
        setEditingRow(null);
        setEditData({});
    };

    const handleSave = () => {
        if (onUpdate) {
            onUpdate(editingRow, editData);
        }
        setEditingRow(null);
    };

    const toggleSector = (sector) => {
        const newSectores = editData.sectores.includes(sector)
            ? editData.sectores.filter(s => s !== sector)
            : [...editData.sectores, sector];

        setEditData({ ...editData, sectores: newSectores });
    };

    const addSector = (e) => {
        if (e.key === 'Enter' && e.target.value.trim()) {
            const val = e.target.value.trim();
            if (!editData.sectores.includes(val)) {
                setEditData({ ...editData, sectores: [...editData.sectores, val] });
            }
            e.target.value = '';
        }
    };

    return (
        <table className="w-full text-left border-collapse">
            <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Niño</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Edad</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Diagnósticos / Sectores</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Estado</th>
                    {isEditable && <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Acciones</th>}
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
                {patients.map((patient, idx) => {
                    const isRowEditing = editingRow === patient.id;
                    const currentPatient = isRowEditing ? editData : patient;
                    const status = calculateStatus(currentPatient.edad, currentPatient.sectores.length);
                    const styles = getStatusStyles(status);

                    return (
                        <tr key={patient.id || idx} className="hover:bg-slate-50/50 transition-colors group">
                            <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${styles.bg} ${styles.text}`}>
                                        <User size={18} />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-slate-800">{currentPatient.nombre}</p>
                                        <p className="text-[10px] text-slate-400 uppercase font-medium">ID: {currentPatient.id ? `#${currentPatient.id.toString().slice(-4)}` : 'PRESET'}</p>
                                    </div>
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                {isRowEditing ? (
                                    <input
                                        type="number"
                                        value={currentPatient.edad || ''}
                                        onChange={(e) => setEditData({ ...editData, edad: e.target.value ? parseInt(e.target.value) : null })}
                                        className="w-20 px-2 py-1 border border-blue-200 rounded-md outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                ) : (
                                    <div className="flex items-center gap-1.5 text-slate-600 font-medium bg-slate-100 px-2 py-1 rounded-md w-fit">
                                        <Calendar size={14} className="text-slate-400" />
                                        <span>{currentPatient.edad !== null ? currentPatient.edad : '---'} añ.</span>
                                    </div>
                                )}
                            </td>
                            <td className="px-6 py-4">
                                <div className="flex flex-wrap gap-1.5 items-center">
                                    {currentPatient.sectores.map((sec, i) => (
                                        <span
                                            key={i}
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border group/tag flex items-center gap-1 ${styles.bg} ${styles.text} ${styles.border}`}
                                        >
                                            {sec}
                                            {isRowEditing && (
                                                <button onClick={() => toggleSector(sec)} className="hover:text-red-500">
                                                    <X size={10} />
                                                </button>
                                            )}
                                        </span>
                                    ))}
                                    {isRowEditing && (
                                        <div className="relative">
                                            <Plus size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
                                            <input
                                                type="text"
                                                placeholder="Añadir..."
                                                onKeyDown={addSector}
                                                className="pl-6 pr-2 py-0.5 text-[10px] bg-slate-50 border border-slate-200 rounded-full outline-none focus:border-blue-300 w-24"
                                            />
                                        </div>
                                    )}
                                    {!isRowEditing && currentPatient.sectores.length === 0 && (
                                        <span className="text-[10px] italic text-slate-400 flex items-center gap-1">
                                            <AlertTriangle size={12} />
                                            Sin datos
                                        </span>
                                    )}
                                </div>
                            </td>
                            <td className="px-6 py-4 text-right">
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${styles.bg} ${styles.text} ${styles.border}`}>
                                    <div className={`w-1.5 h-1.5 rounded-full ${styles.dot}`}></div>
                                    {styles.label}
                                </div>
                            </td>
                            {isEditable && (
                                <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        {isRowEditing ? (
                                            <>
                                                <button
                                                    onClick={handleSave}
                                                    className="p-1.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors shadow-sm"
                                                    title="Guardar cambios"
                                                >
                                                    <Save size={16} />
                                                </button>
                                                <button
                                                    onClick={cancelEditing}
                                                    className="p-1.5 bg-slate-100 text-slate-500 rounded-lg hover:bg-slate-200 transition-colors"
                                                    title="Cancelar"
                                                >
                                                    <X size={16} />
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    onClick={() => startEditing(patient)}
                                                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                                    title="Editar"
                                                >
                                                    <Plus size={16} />
                                                </button>
                                                <button
                                                    onClick={() => onDelete && onDelete(patient.id)}
                                                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                                    title="Eliminar"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </td>
                            )}
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
