'use client';

import React, { useCallback, useState } from 'react';
import { Upload, FileType, CheckCircle2, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { calculateStatus, calculateAgeRange } from '@/lib/utils';

export default function ExcelImporter({ onDataLoaded }) {
    const [isDragging, setIsDragging] = useState(false);
    const [fileName, setFileName] = useState('');

    const processFile = (file) => {
        if (!file) return;
        setFileName(file.name);

        const reader = new FileReader();
        reader.onload = (e) => {
            const bstr = e.target.result;
            const wb = XLSX.read(bstr, { type: 'binary' });
            const wsname = wb.SheetNames[0];
            const ws = wb.Sheets[wsname];
            const data = XLSX.utils.sheet_to_json(ws, { header: 1 });

            if (data.length < 1) return;

            // Identify headers (case-insensitive)
            const headers = data[0].map(h => String(h).toLowerCase().trim());

            const idxNombre = headers.findIndex(h => h.includes('nombre') || h.includes('paciente') || h.includes('niño'));
            const idxEdad = headers.findIndex(h => h.includes('edad') || h.includes('años'));

            // Everything that is not name or age and is not empty might be a diagnostic column
            const diagnosticCols = headers.reduce((acc, h, i) => {
                if (i !== idxNombre && i !== idxEdad && h !== '' && h !== 'undefined') {
                    acc.push({ index: i, name: data[0][i] });
                }
                return acc;
            }, []);

            const processedData = data.slice(1).map((row, rowIndex) => {
                const nombre = row[idxNombre] || 'Sin Nombre';
                const rawEdad = row[idxEdad];

                // Sanitize edad: ensure it's a number (integer) or null
                let edad = null;
                if (rawEdad !== undefined && rawEdad !== null && String(rawEdad).trim() !== '') {
                    const parsed = parseInt(String(rawEdad).replace(/[^-0-9]/g, ''), 10);
                    if (!isNaN(parsed)) {
                        edad = parsed;
                    }
                }

                const sectores = [];
                let countX = 0;

                diagnosticCols.forEach(col => {
                    const val = String(row[col.index] || '').toUpperCase().trim();
                    if (val === 'X') {
                        sectores.push(col.name);
                        countX++;
                    }
                });

                // Semáforo Logic using utility
                const status = calculateStatus(edad, countX);
                const rangoEdad = calculateAgeRange(edad);

                return {
                    id: rowIndex,
                    nombre,
                    edad,
                    rango_edad: rangoEdad,
                    sectores,
                    status,
                    rawRow: row // Keep for debugging if needed
                };
            }).filter(p => !(!p.edad && p.nombre === 'Sin Nombre' && p.sectores.length === 0)); // Filter truly empty rows

            onDataLoaded(processedData);
        };
        reader.readAsBinaryString(file);
    };

    const onDrop = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            processFile(files[0]);
        }
    }, []);

    const onFileChange = (e) => {
        const files = e.target.files;
        if (files.length > 0) {
            processFile(files[0]);
        }
    };

    return (
        <div className="w-full">
            <label
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                className={`relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-xl cursor-pointer transition-all ${isDragging
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-slate-400'
                    }`}
            >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className={`w-10 h-10 mb-3 ${isDragging ? 'text-blue-500' : 'text-slate-400'}`} />
                    <p className="mb-2 text-sm text-slate-700">
                        <span className="font-semibold">Click para subir</span> o arrastra y suelta
                    </p>
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Excel (.xlsx)</p>
                </div>
                <input
                    type="file"
                    className="hidden"
                    accept=".xlsx, .xls"
                    onChange={onFileChange}
                />
            </label>

            {fileName && (
                <div className="mt-3 flex items-center gap-2 text-xs text-blue-600 bg-blue-50/50 p-2 rounded-lg border border-blue-100">
                    <FileType size={14} />
                    <span className="font-medium truncate">{fileName}</span>
                </div>
            )}
        </div>
    );
}
