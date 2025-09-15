
import { GoogleGenAI } from "@google/genai";
import { Tone, CitationStyle, Section } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const flattenSectionsWithContext = (sections: Section[], sectionPath: string[] = []): { section: Section, path: string, content: string }[] => {
    let flattened: { section: Section, path: string, content: string }[] = [];
    sections.forEach((section, index) => {
        const currentPath = [...sectionPath, section.title];
        const pathString = currentPath.join(' / ');
        flattened.push({
            section: section,
            path: pathString,
            content: `Sección: ${pathString}\nContenido: ${section.content}`
        });
        if (section.subSections && section.subSections.length > 0) {
            flattened = flattened.concat(flattenSectionsWithContext(section.subSections, currentPath));
        }
    });
    return flattened;
};


export const generateSectionContent = async (
    topic: string,
    tone: Tone,
    citationStyle: CitationStyle,
    allSections: Section[],
    sectionToGenerate: Section
) => {

    const flattened = flattenSectionsWithContext(allSections);
    const currentIndex = flattened.findIndex(f => f.section.id === sectionToGenerate.id);
    const currentItem = flattened[currentIndex];

    const previousContent = flattened
        .slice(0, currentIndex)
        .map(f => f.content)
        .join('\n\n---\n\n');

    const prompt = `
        Eres un asistente de investigación académica. Tu tarea es escribir una sección de un informe de investigación.

        Tema General del Informe: "${topic}"

        Contexto (Secciones Anteriores y Jerarquía):
        ${previousContent ? previousContent : "Esta es la primera sección del informe."}

        ---

        SECCIÓN A GENERAR: "${currentItem.path}"

        INSTRUCCIONES ESPECÍFICAS PARA ESTA SECCIÓN:
        ${sectionToGenerate.instructions || "No se proporcionaron instrucciones específicas."}

        ---

        REQUISITOS DE RESPUESTA:

        1.  **Contenido:** Escribe el contenido para la sección "${sectionToGenerate.title}". El tono debe ser ${tone}. Debe ser coherente con el contexto proporcionado.
        2.  **Fuentes Verificables:** Utiliza Google Search para encontrar fuentes académicas y confiables (artículos de revistas, libros, sitios web de universidades). ¡NO INVENTES FUENTES NI URLS! Cada dato o afirmación debe estar respaldado.
        3.  **Citación:** Incluye citas en el texto en formato (${citationStyle === 'APA 7ma ed.' ? 'Apellido, Año' : 'según el estilo'}) donde sea necesario.
        4.  **Formato de Salida:**
            *   Primero, escribe el contenido completo de la sección.
            *   NO uses formato markdown (ej. \`**bold**\`). Escribe en texto plano.
            *   Después de terminar el contenido, añade una línea separadora que contenga EXACTAMENTE esto: \`---SOURCES---\`
            *   Después del separador, proporciona una lista de las fuentes utilizadas como un array JSON válido. Cada objeto en el array debe tener: \`authors\` (array de strings), \`year\` (número), \`title\` (string), \`source\` (string, ej. nombre de la revista o sitio web), y \`url_or_doi\` (string).

        Ejemplo de formato de salida:
        Contenido de la sección aquí... Lorem ipsum dolor sit amet... (Autor, 2023). ...más contenido.
        ---SOURCES---
        [
          {
            "authors": ["Autor, A."],
            "year": 2023,
            "title": "Título del Artículo",
            "source": "Revista Académica",
            "url_or_doi": "https://doi.org/10.1234/ejemplo"
          }
        ]
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                tools: [{googleSearch: {}}],
                temperature: 0.5,
            },
        });
        
        const rawText = response.text;
        
        const cleanedText = rawText.replace(/\*\*(.*?)\*\*/g, '$1');

        const parts = cleanedText.split('---SOURCES---');
        if (parts.length < 2) {
            console.error("La respuesta de la IA no contiene el separador '---SOURCES---'. Respuesta recibida:", rawText);
            throw new Error("La respuesta de la IA no tuvo el formato esperado. Intenta regenerar o ajustar el tema.");
        }

        const content = parts[0].trim();
        const sourcesJsonString = parts[1].trim();
        
        let sources = [];
        try {
            sources = JSON.parse(sourcesJsonString);
        } catch (e) {
            console.error("No se pudo parsear el JSON de fuentes:", sourcesJsonString, e);
        }

        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const groundingSources = groundingChunks
            .map((chunk: any) => chunk.web)
            .filter((web: any) => web && web.uri && web.title)
            .map((web: any) => ({ uri: web.uri, title: web.title }));

        const uniqueGroundingSources = Array.from(new Map(groundingSources.map(item => [item.uri, item])).values());

        return {
            content,
            sources: sources.map((s: any) => ({ ...s, id: self.crypto.randomUUID() })),
            groundingSources: uniqueGroundingSources,
        };
    } catch (error) {
        console.error("Error generating content with Google Search:", error);
        throw new Error("No se pudo generar el contenido. La búsqueda de fuentes web pudo haber fallado. Por favor, intente de nuevo.");
    }
};