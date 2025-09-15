
export enum Tone {
    Formal = "Formal",
    Analitico = "Analítico",
    Critico = "Crítico",
    Expositivo = "Expositivo",
}

export enum CitationStyle {
    APA7 = "APA 7ma ed.",
    MLA = "MLA",
    Chicago = "Chicago",
}

export interface Source {
    id: string;
    authors: string[];
    year: number;
    title: string;
    source: string;
    url_or_doi?: string;
}

export interface GroundingSource {
    uri: string;
    title: string;
}

export interface Section {
    id: string;
    title: string;
    content: string;
    sources: Source[];
    isGenerating: boolean;
    error?: string;
    instructions?: string;
    groundingSources?: GroundingSource[];
    subSections: Section[];
}