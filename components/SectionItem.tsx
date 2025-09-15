
import React, { useState, useRef, DragEvent } from 'react';
import { Section } from '../types';
import { PlusIcon, TrashIcon, WandIcon, DragHandleIcon } from './icons';

interface SectionItemProps {
  section: Section;
  level: number;
  activeSectionId: string | null;
  setActiveSectionId: (id: string | null) => void;
  onGenerate: (sectionId: string) => void;
  isLoading: boolean;
  addSection: (parentId?: string | null) => void;
  removeSection: (sectionId: string) => void;
  updateSectionTitle: (sectionId: string, newTitle: string) => void;
  setSections: (sections: Section[]) => void;
  sections: Section[];
}

const findSectionAndParent = (sections: Section[], sectionId: string, parent: Section | null = null): { section: Section | null, parent: Section | null } => {
    for (const section of sections) {
        if (section.id === sectionId) return { section, parent };
        const found = findSectionAndParent(section.subSections, sectionId, section);
        if (found.section) return found;
    }
    return { section: null, parent: null };
};

const removeSectionFromTree = (sections: Section[], sectionId: string): Section[] => {
    return sections
        .filter(section => section.id !== sectionId)
        .map(section => ({
            ...section,
            subSections: removeSectionFromTree(section.subSections, sectionId),
        }));
};

const addSectionToTree = (sections: Section[], dropTargetId: string, draggedSection: Section, asChild: boolean): Section[] => {
    return sections.flatMap(section => {
        if (section.id === dropTargetId) {
            if (asChild) {
                return {
                    ...section,
                    subSections: [draggedSection, ...section.subSections],
                };
            }
            return [section, draggedSection];
        }
        return {
            ...section,
            subSections: addSectionToTree(section.subSections, dropTargetId, draggedSection, asChild),
        };
    });
};

const SectionItem: React.FC<SectionItemProps> = (props) => {
  const {
    section, level, activeSectionId, setActiveSectionId, onGenerate, isLoading, addSection, removeSection, updateSectionTitle, sections, setSections
  } = props;
  
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(section.title);
  const [dropPosition, setDropPosition] = useState<'top' | 'bottom' | 'child' | null>(null);
  const itemRef = useRef<HTMLDivElement>(null);

  const handleTitleDoubleClick = () => {
    setIsEditing(true);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditText(e.target.value);
  };

  const handleTitleBlur = () => {
    if (editText.trim()) {
      updateSectionTitle(section.id, editText.trim());
    } else {
      setEditText(section.title);
    }
    setIsEditing(false);
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleTitleBlur();
    } else if (e.key === 'Escape') {
      setEditText(section.title);
      setIsEditing(false);
    }
  };

  const handleDragStart = (e: DragEvent) => {
    e.dataTransfer.setData('application/json', JSON.stringify(section));
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => {
        if(itemRef.current) itemRef.current.style.opacity = '0.5';
    }, 0);
  };

  const handleDragEnd = () => {
    if(itemRef.current) itemRef.current.style.opacity = '1';
    setDropPosition(null);
  };
  
  const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (!itemRef.current) return;

      const rect = itemRef.current.getBoundingClientRect();
      const clientY = e.clientY - rect.top;
      
      const isChild = level < 3 && clientY > rect.height * 0.25 && clientY < rect.height * 0.75;

      if (isChild) {
        setDropPosition('child');
      } else if (clientY < rect.height / 2) {
        setDropPosition('top');
      } else {
        setDropPosition('bottom');
      }
  };
  
  const handleDragLeave = () => {
    setDropPosition(null);
  };
  
  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const draggedSectionData = e.dataTransfer.getData('application/json');
    if (!draggedSectionData) return;

    const draggedSection: Section = JSON.parse(draggedSectionData);
    const dropTargetId = section.id;

    if (draggedSection.id === dropTargetId) {
        setDropPosition(null);
        return;
    }

    setSections(
        moveSection(sections, draggedSection, dropTargetId, dropPosition || 'bottom')
    );
    setDropPosition(null);
  };

  const moveSection = (currentSections: Section[], draggedSection: Section, dropTargetId: string, position: 'top' | 'bottom' | 'child'): Section[] => {
      // 1. Remove the dragged section from its original position
      const sectionsWithoutDragged = removeSectionFromTree(currentSections, draggedSection.id);
      
      // 2. Add it to the new position
      const reorder = (sections: Section[]): Section[] => {
          return sections.flatMap((sec) => {
              if (sec.id === dropTargetId) {
                  if (position === 'child') {
                      return { ...sec, subSections: [draggedSection, ...sec.subSections] };
                  }
                  if (position === 'top') {
                      return [draggedSection, sec];
                  }
                  // bottom
                  return [sec, draggedSection];
              }
              return { ...sec, subSections: reorder(sec.subSections) };
          });
      };
      
      return reorder(sectionsWithoutDragged);
  };

  const isSelected = activeSectionId === section.id;

  return (
    <div ref={itemRef} className="relative group"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
    >
        {dropPosition === 'top' && <div className="absolute top-0 left-0 w-full h-0.5 bg-blue-500 z-10" style={{ marginLeft: `${level * 20}px` }} />}
        {dropPosition === 'bottom' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 z-10" />}
        {dropPosition === 'child' && <div className="absolute inset-0 border-2 border-blue-500 rounded-md bg-blue-500/10 z-10 pointer-events-none" />}
        
        <div
            className={`flex items-center rounded transition-colors ${isSelected ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            style={{ paddingLeft: `${level * 20}px` }}
        >
            <div
                draggable
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                className="cursor-move p-2 text-gray-400 opacity-0 group-hover:opacity-100"
            >
                <DragHandleIcon className="w-4 h-4"/>
            </div>

            <div className="flex-grow py-2 cursor-pointer" onClick={() => setActiveSectionId(section.id)} onDoubleClick={handleTitleDoubleClick}>
                {isEditing ? (
                    <input
                        type="text"
                        value={editText}
                        onChange={handleTitleChange}
                        onBlur={handleTitleBlur}
                        onKeyDown={handleTitleKeyDown}
                        autoFocus
                        className="w-full bg-transparent p-0 border-0 focus:ring-0"
                        style={{ paddingLeft: '4px' }}
                    />
                ) : (
                    <span className="px-1">{section.title}</span>
                )}
            </div>

            <div className="flex items-center pr-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={(e) => { e.stopPropagation(); addSection(section.id); }} className="p-1 text-green-500 hover:text-green-700" title="Añadir sub-sección">
                    <PlusIcon className="w-4 h-4" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); onGenerate(section.id); }} disabled={isLoading || section.isGenerating} className="p-1 text-blue-500 hover:text-blue-700 disabled:text-gray-400" title="Generar contenido">
                    <WandIcon className="w-4 h-4" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); removeSection(section.id); }} className="p-1 text-red-500 hover:text-red-700" title="Eliminar sección">
                    <TrashIcon className="w-4 h-4" />
                </button>
            </div>
        </div>

        {section.subSections && section.subSections.length > 0 && (
            <div>
                {section.subSections.map(subSection => (
                    <SectionItem key={subSection.id} section={subSection} level={level + 1} {...props} />
                ))}
            </div>
        )}
    </div>
  );
};

export default SectionItem;
