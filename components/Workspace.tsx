
import React from 'react';
import { Section } from '../types';
import Loader from './Loader';
import { WandIcon, BookIcon, LinkIcon } from './icons';

interface WorkspaceProps {
  activeSection: Section | undefined;
  updateSectionContent: (sectionId: string, content: string) => void;
  updateSectionInstructions: (sectionId: string, instructions: string) => void;
  onGenerate: (sectionId: string) => void;
  isLoading: boolean;
}

const Workspace: React.FC<WorkspaceProps> = ({ activeSection, updateSectionContent, updateSectionInstructions, onGenerate, isLoading }) => {

  if (!activeSection) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 dark:text-gray-400 p-8">
        <BookIcon className="w-16 h-16 mb-4"/>
        <h2 className="text-2xl font-semibold">Bienvenido a Nexus Académico</h2>
        <p className="mt-2 max-w-md">Seleccione una sección a la izquierda para comenzar, o agregue una nueva para construir la estructura de su informe.</p>
      </div>
    );
  }

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateSectionContent(activeSection.id, e.target.value);
  };
  
  const handleInstructionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateSectionInstructions(activeSection.id, e.target.value);
  };

  return (
    <div className="p-6 h-full flex flex-col bg-gray-50 dark:bg-gray-800/50 overflow-y-auto">
        <div className="flex justify-between items-center mb-4 flex-shrink-0">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{activeSection.title}</h2>
            <button 
                onClick={() => onGenerate(activeSection.id)} 
                disabled={isLoading || activeSection.isGenerating}
                className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
                {activeSection.isGenerating ? <Loader size="sm"/> : <WandIcon className="w-5 h-5" />}
                <span>{activeSection.content ? 'Regenerar' : 'Generar Contenido'}</span>
            </button>
        </div>
        {activeSection.error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4 flex-shrink-0" role="alert">{activeSection.error}</div>}
        
        <div className="flex-grow flex flex-col relative mb-4 min-h-0">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contenido de la Sección</label>
            <textarea 
                value={activeSection.content}
                onChange={handleContentChange}
                placeholder={`Haga clic en "Generar Contenido" para que la IA escriba la sección de ${activeSection.title}...`}
                className="w-full flex-grow p-4 border rounded-md resize-none bg-white dark:bg-gray-900 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[300px]"
            />
             {activeSection.isGenerating && !activeSection.content && (
                <div className="absolute inset-0 bg-gray-50/80 dark:bg-gray-900/80 flex flex-col items-center justify-center text-center rounded-md">
                    <Loader size="lg" />
                    <p className="mt-4 text-lg font-semibold text-gray-700 dark:text-gray-300">Generando {activeSection.title}...</p>
                    <p className="text-sm text-gray-500">Buscando fuentes y redactando... Esto puede tardar unos segundos.</p>
                </div>
            )}
        </div>

        <div className="flex-shrink-0 mb-4">
            <label htmlFor={`instructions-${activeSection.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Instrucciones Específicas (Opcional)
            </label>
            <textarea 
                id={`instructions-${activeSection.id}`}
                value={activeSection.instructions || ''}
                onChange={handleInstructionsChange}
                placeholder={`Ej: Enfócate en el contexto histórico del problema...`}
                rows={3}
                className="w-full p-2 border rounded bg-white dark:bg-gray-900 dark:border-gray-700 focus:ring-blue-500 focus:border-blue-500"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Añade indicaciones para guiar a la IA en la generación de esta sección.</p>
        </div>
        
        {activeSection.groundingSources && activeSection.groundingSources.length > 0 && (
            <div className="flex-shrink-0 border-t border-gray-200 dark:border-gray-700 pt-4">
                 <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Fuentes Web Consultadas por la IA</h3>
                 <ul className="space-y-1 text-xs">
                    {activeSection.groundingSources.map((source, index) => (
                        <li key={index} className="flex items-start gap-2">
                           <LinkIcon className="w-3 h-3 mt-0.5 text-gray-400 flex-shrink-0"/>
                           <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline truncate" title={source.uri}>
                               {source.title || source.uri}
                           </a>
                        </li>
                    ))}
                 </ul>
            </div>
        )}
    </div>
  );
};

export default Workspace;
