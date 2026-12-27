import React, { useEffect, useRef } from 'react';

import RealPrism from './prism-shim';

interface PrismProps {
  children?: string;
  language: 'rust' | 'rust_mir' | 'rust_errors';
  className?: string;
}

const Prism: React.FC<PrismProps> = ({ children, language, className = '' }) => {
  const element = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!element.current) {
      return;
    }

    element.current.textContent = children ?? null;
    element.current.className = `${className} language-${language}`;
    RealPrism.highlightElement(element.current);
  }, [element, children, className, language]);

  return (
    <pre>
      <code ref={element} />
    </pre>
  );
};

export default Prism;
