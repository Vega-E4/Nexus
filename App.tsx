
import React, { useState, useMemo, useCallback } from 'react';
import ControlPanel from './components/ControlPanel';
import Workspace from './components/Workspace';
import BibliographyPanel from './components/BibliographyPanel';
import { Section, Tone, CitationStyle, Source } from './types';
import { generateSectionContent } from './services/geminiService';
import { BookIcon, DownloadIcon } from './components/icons';

const App: React.FC = () => {
    const [title, setTitle] = useState<string>('Informe de Investigación sin Título');
    const [mainTopic, setMainTopic] = useState<string>('');
    const [tone, setTone] = useState<Tone>(Tone.Formal);
    const [citationStyle, setCitationStyle] = useState<CitationStyle>(CitationStyle.APA7);
    const [sections, setSections] = useState<Section[]>([
        { id: '1', title: 'Introducción', content: '', sources: [], isGenerating: false, instructions: '', groundingSources: [], subSections: [] },
        { id: '2', title: 'Marco Teórico', content: '', sources: [], isGenerating: false, instructions: '', groundingSources: [], subSections: [] },
        { id: '3', title: 'Conclusión', content: '', sources: [], isGenerating: false, instructions: '', groundingSources: [], subSections: [] },
    ]);
    const [activeSectionId, setActiveSectionId] = useState<string | null>('1');
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const findSection = useCallback((sections: Section[], sectionId: string): Section | null => {
        for (const section of sections) {
            if (section.id === sectionId) return section;
            const foundInChildren = findSection(section.subSections, sectionId);
            if (foundInChildren) return foundInChildren;
        }
        return null;
    }, []);

    const activeSection = useMemo(() => activeSectionId ? findSection(sections, activeSectionId) : undefined, [sections, activeSectionId, findSection]);
    
    const flattenSections = (sections: Section[]): Section[] => {
        return sections.reduce((acc, section) => {
            return [...acc, section, ...flattenSections(section.subSections)];
        }, [] as Section[]);
    };

    const bibliography: Source[] = useMemo(() => flattenSections(sections).flatMap(s => s.sources), [sections]);

    const updateSectionRecursively = (sections: Section[], sectionId: string, updates: Partial<Section>): Section[] => {
        return sections.map(section => {
            if (section.id === sectionId) {
                return { ...section, ...updates };
            }
            return { ...section, subSections: updateSectionRecursively(section.subSections, sectionId, updates) };
        });
    };
    
    const updateSectionState = (sectionId: string, updates: Partial<Section>) => {
        setSections(prev => updateSectionRecursively(prev, sectionId, updates));
    };

    const addSection = useCallback((parentId: string | null = null) => {
        const newSection: Section = {
            id: self.crypto.randomUUID(),
            title: 'Nueva Sección',
            content: '',
            sources: [],
            isGenerating: false,
            instructions: '',
            groundingSources: [],
            subSections: [],
        };

        if (parentId === null) {
            setSections(prev => [...prev, newSection]);
        } else {
            const addRec = (sections: Section[]): Section[] => {
                return sections.map(s => {
                    if (s.id === parentId) {
                        return { ...s, subSections: [...s.subSections, newSection] };
                    }
                    return { ...s, subSections: addRec(s.subSections) };
                });
            };
            setSections(prev => addRec(prev));
        }
        setActiveSectionId(newSection.id);
    }, []);

    const removeSection = useCallback((sectionId: string) => {
        const removeRec = (sections: Section[]): Section[] => {
            return sections.filter(s => s.id !== sectionId).map(s => {
                return { ...s, subSections: removeRec(s.subSections) };
            });
        };
        setSections(prev => removeRec(prev));
        if (activeSectionId === sectionId) {
            setActiveSectionId(null);
        }
    }, [activeSectionId]);
    
    const updateSectionTitle = (sectionId: string, title: string) => {
        updateSectionState(sectionId, { title });
    };

    const moveSection = (dragId: string, dropId: string, asChild: boolean) => {
        let draggedItem: Section | null = null;
        
        const findAndRemove = (sections: Section[]): Section[] => {
            for (let i = 0; i < sections.length; i++) {
                if (sections[i].id === dragId) {
                    [draggedItem] = sections.splice(i, 1);
                    return sections;
                }
                sections[i].subSections = findAndRemove(sections[i].subSections);
            }
            return sections;
        };

        const placeItem = (sections: Section[]): Section[] => {
             if (!draggedItem) return sections;
            for (let i = 0; i < sections.length; i++) {
                if (sections[i].id === dropId) {
                    if (asChild) {
                        sections[i].subSections = [draggedItem, ...sections[i].subSections];
                    } else {
                         sections.splice(i + 1, 0, draggedItem);
                    }
                    draggedItem = null; // Mark as placed
                    return sections;
                }
                 sections[i].subSections = placeItem(sections[i].subSections);
                 if (!draggedItem) return sections;
            }
            return sections;
        };
       
        setSections(currentSections => {
            const sectionsWithoutDragged = findAndRemove(JSON.parse(JSON.stringify(currentSections)));
            const newSections = placeItem(sectionsWithoutDragged);
            return newSections;
        });
    };

    const handleGenerate = async (sectionId: string) => {
        if (!mainTopic.trim()) {
            alert('Por favor, defina el "Tema Principal" antes de generar contenido.');
            return;
        }

        const sectionToGenerate = findSection(sections, sectionId);
        if (!sectionToGenerate) return;
        
        setIsLoading(true);
        updateSectionState(sectionId, { isGenerating: true, error: undefined });

        try {
            const result = await generateSectionContent(mainTopic, tone, citationStyle, sections, sectionToGenerate);
            updateSectionState(sectionId, { 
                content: result.content, 
                sources: result.sources,
                groundingSources: result.groundingSources,
                isGenerating: false 
            });
        } catch (error: any) {
            updateSectionState(sectionId, { isGenerating: false, error: error.message });
        } finally {
            setIsLoading(false);
        }
    };
    
    const updateSectionContent = (sectionId: string, content: string) => {
        updateSectionState(sectionId, { content });
    };

    const updateSectionInstructions = (sectionId: string, instructions: string) => {
        updateSectionState(sectionId, { instructions });
    };
    
    const exportToTxt = () => {
        let fullText = `${title}\n\n`;
        const exportRec = (sections: Section[], prefix = "") => {
            sections.forEach((section, index) => {
                const number = `${prefix}${index + 1}.`;
                if (section.content) {
                    fullText += `--- ${number} ${section.title.toUpperCase()} ---\n\n`;
                    fullText += `${section.content}\n\n`;
                }
                if (section.subSections.length > 0) {
                    exportRec(section.subSections, `${number}`);
                }
            });
        };
        exportRec(sections);
        
        fullText += `--- BIBLIOGRAFÍA ---\n\n`;
        const uniqueSources = Array.from(new Map(bibliography.map(s => [s.id, s])).values());
        uniqueSources.forEach(s => {
            fullText += `${s.authors.join(', ')} (${s.year}). ${s.title}. ${s.source}. ${s.url_or_doi || ''}\n`;
        });
        
        const blob = new Blob([fullText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title.replace(/\s/g, '_')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const setSectionsWithMove = (newSections: Section[]) => {
      setSections(newSections);
    };

    return (
        <div className="h-screen w-screen flex flex-col font-sans">
            <header className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center gap-2">
                    <BookIcon className="w-6 h-6 text-blue-500"/>
                    <h1 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Nexus Académico</h1>
                </div>
                <button 
                  onClick={exportToTxt}
                  className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:bg-gray-400 transition-colors"
                >
                  <DownloadIcon className="w-5 h-5"/>
                  Exportar a .txt
                </button>
            </header>
            <main className="flex-grow grid grid-cols-1 md:grid-cols-12 lg:grid-cols-10 xl:grid-cols-12" style={{height: 'calc(100vh - 57px)'}}>
                <div className="md:col-span-4 lg:col-span-3 xl:col-span-3">
                    <ControlPanel 
                        title={title} setTitle={setTitle}
                        mainTopic={mainTopic} setMainTopic={setMainTopic}
                        tone={tone} setTone={setTone}
                        citationStyle={citationStyle} setCitationStyle={setCitationStyle}
                        sections={sections} setSections={setSectionsWithMove}
                        activeSectionId={activeSectionId} setActiveSectionId={setActiveSectionId}
                        onGenerate={handleGenerate}
                        isLoading={isLoading}
                        addSection={addSection}
                        removeSection={removeSection}
                        updateSectionTitle={updateSectionTitle}
                    />
                </div>
                <div className="md:col-span-8 lg:col-span-4 xl:col-span-6">
                    <Workspace 
                        activeSection={activeSection}
                        updateSectionContent={updateSectionContent}
                        updateSectionInstructions={updateSectionInstructions}
                        onGenerate={handleGenerate}
                        isLoading={isLoading}
                    />
                </div>
                <div className="hidden lg:block lg:col-span-3 xl:col-span-3">
                    <BibliographyPanel sources={bibliography} citationStyle={citationStyle} />
                </div>
            </main>
        </div>
    );
};

export default App;
