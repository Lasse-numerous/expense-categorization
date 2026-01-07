'use client';

interface PlaceholderProps {
  title: string;
  description?: string;
  icon?: string;
}

export function Placeholder({ title, description, icon = '🚧' }: PlaceholderProps) {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="card p-12 text-center max-w-md">
        <div className="text-5xl mb-4">{icon}</div>
        <h2 className="text-xl font-semibold text-[var(--color-text)] mb-2">
          {title}
        </h2>
        <p className="text-[var(--color-text-secondary)]">
          {description || 'This feature is coming soon.'}
        </p>
      </div>
    </div>
  );
}



