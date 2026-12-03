import React, { useState, useEffect } from 'react';
import { RichTextRenderer } from './RichTextRenderer';

interface TypewriterTextProps {
  text: string;
  speedMs?: number;
  className?: string;
  richFormatting?: boolean;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  speedMs = 18,
  className = '',
  richFormatting = false,
}) => {
  const [displayed, setDisplayed] = useState('');
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    setDisplayed('');
    setSkipped(false);
    if (!text) return;

    let index = 0;
    const timer = setInterval(() => {
      index += 1;
      setDisplayed(text.slice(0, index));
      if (index >= text.length) {
        clearInterval(timer);
      }
    }, speedMs);

    return () => clearInterval(timer);
  }, [text, speedMs]);

  const currentText = skipped ? text : displayed;
  const isTyping = !skipped && displayed.length < text.length;

  if (richFormatting) {
    return (
      <div
        onClick={() => isTyping && setSkipped(true)}
        title={isTyping ? 'Klik om de volledige tekst direct te tonen' : undefined}
        className={isTyping ? 'cursor-pointer' : undefined}
      >
        <RichTextRenderer text={currentText} className={className} showCursor={isTyping} />
      </div>
    );
  }

  return (
    <span
      onClick={() => isTyping && setSkipped(true)}
      className={`whitespace-pre-line ${className}`}
    >
      {currentText}
      {isTyping && (
        <span className="inline-block w-2 h-4 ml-1 bg-amber-400 animate-pulse align-middle" />
      )}
    </span>
  );
};
