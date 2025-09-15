
import React, { useState } from 'react';
import { Section, Tone, CitationStyle } from '../types';
import { PlusIcon } from './icons';
import SectionItem from './SectionItem';

interface ControlPanelProps {
  title: string;
  setTitle: (title: string) => void;
  mainTopic: string;
  setMainTopic: (topic: string) => void;
  tone: Tone;
  setTone: (tone: Tone) => void;
  citationStyle: CitationStyle;
  setCitationStyle: (style: CitationStyle) => void;
  sections: Section[];
  setSections: (sections: Section[]) => void;
  setActiveSectionId: (id: string | null) => void;
  activeSectionId: string | null;
  onGenerate: (sectionId: string) => void;
  isLoading: boolean;
  addSection: (parentId?: string | null) => void;
  removeSection: (sectionId: string) => void;
  updateSectionTitle: (sectionId: string, newTitle: string) => void;
}

const ControlPanel: React.FC<ControlPanelProps> = (props) => {
  const {
    title, setTitle, mainTopic, setMainTopic, tone, setTone, citationStyle, setCitationStyle,
    sections, setSections, addSection
  } = props;

  return (
    <div className="p-4 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 h-full flex flex-col overflow-y-auto">
      <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-100">Panel de Control</h2>
      
      <div className="space-y-4 flex-grow">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Título del Informe</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"/>
        </div>

        <div>
            <h3 className="text-lg font-semibold mb-2 mt-4 text-gray-800 dark:text-gray-100">Configuración General</h3>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tema Principal</label>
                <textarea value={mainTopic} onChange={e => setMainTopic(e.target.value)} rows={4} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500" placeholder="Ej: El impacto de la IA en la educación superior..."></textarea>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-2">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tono</label>
                    <select value={tone} onChange={e => setTone(e.target.value as Tone)} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500">
                        {Object.values(Tone).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Citación</label>
                    <select value={citationStyle} onChange={e => setCitationStyle(e.target.value as CitationStyle)} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500">
                        {Object.values(CitationStyle).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
            </div>
        </div>

        <div>
            <h3 className="text-lg font-semibold mb-2 mt-4 text-gray-800 dark:text-gray-100">Constructor de Estructura</h3>
            <div className="space-y-1">
                {sections.map(section => (
                    <SectionItem key={section.id} section={section} level={0} {...props} />
                ))}
            </div>
             <button onClick={() => addSection(null)} className="mt-2 flex items-center gap-2 text-sm text-blue-500 hover:text-blue-700">
                <PlusIcon className="w-4 h-4" />
                Añadir sección principal
            </button>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;