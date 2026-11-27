import { parseFuriganaSegments } from '@/lib/japanese';
import { cn } from '@/lib/cn';

interface FuriganaTextProps {
  text: string;
  furigana?: string | null;
  showFurigana?: boolean;
  className?: string;
}

export function FuriganaText({
  text,
  furigana,
  showFurigana = true,
  className,
}: FuriganaTextProps) {
  if (!showFurigana || !furigana || !furigana.includes('[')) {
    return <span className={cn('font-jp', className)}>{text}</span>;
  }

  const segments = parseFuriganaSegments(furigana);
  return (
    <span className={cn('font-jp leading-[2.05]', className)}>
      {segments.map((seg, idx) =>
        seg.reading ? (
          <ruby key={idx} className="mx-[0.5px]">
            {seg.text}
            <rp>(</rp>
            <rt className="text-indigo-600 dark:text-indigo-300 font-medium">{seg.reading}</rt>
            <rp>)</rp>
          </ruby>
        ) : (
          <span key={idx}>{seg.text}</span>
        ),
      )}
    </span>
  );
}
