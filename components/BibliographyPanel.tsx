
import React from 'react';
import { Source, CitationStyle } from '../types';

interface BibliographyPanelProps {
  sources: Source[];
  citationStyle: CitationStyle;
}

const formatAuthors = (authors: string[]) => {
    if (authors.length === 0) return '';
    if (authors.length === 1) return authors[0];
    if (authors.length === 2) return `${authors[0]} & ${authors[1]}`;
    const lastAuthor = authors[authors.length - 1];
    const otherAuthors = authors.slice(0, -1).join(', ');
    return `${otherAuthors}, & ${lastAuthor}`;
}

const formatAPA7 = (source: Source) => {
    const authors = formatAuthors(source.authors);
    const year = `(${source.year})`;
    const title = `<em>${source.title}</em>.`;
    const sourceInfo = source.source;
    const link = source.url_or_doi ? `<a href="${source.url_or_doi}" target="_blank" rel="noopener noreferrer" class="text-blue-400 hover:underline">${source.url_or_doi}</a>` : '';

    return `${authors} ${year}. ${title} ${sourceInfo}. ${link}`;
}

const BibliographyPanel: React.FC<BibliographyPanelProps> = ({ sources, citationStyle }) => {
  const uniqueSources = Array.from(new Map(sources.map(s => [s.id, s])).values());
  
  const sortedSources = uniqueSources.sort((a, b) => {
      const authorA = a.authors[0] || '';
      const authorB = b.authors[0] || '';
      if (authorA.localeCompare(authorB) !== 0) {
          return authorA.localeCompare(authorB);
      }
      return a.year - b.year;
  });

  return (
    <div className="p-4 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 h-full flex flex-col overflow-y-auto">
      <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-100">Bibliografía ({citationStyle})</h2>
      {sortedSources.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center mt-8">Las fuentes aparecerán aquí a medida que se genere el contenido.</p>
      ) : (
        <ul className="space-y-4 text-sm">
          {sortedSources.map(source => (
            <li key={source.id} className="leading-relaxed">
              <p dangerouslySetInnerHTML={{ __html: formatAPA7(source) }} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default BibliographyPanel;
