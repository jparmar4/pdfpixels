'use client';

interface CategoryFilterProps {
    categories: string[];
    activeCategory: string;
    onCategoryChange: (category: string) => void;
}

export function CategoryFilter({ categories, activeCategory, onCategoryChange }: CategoryFilterProps) {
    return (
        <div className="flex flex-wrap items-center justify-center gap-2">
            <button
                onClick={() => onCategoryChange('all')}
                className={`filter-pill h-9 px-4 rounded-full text-[11px] font-semibold uppercase tracking-[0.06em] ${
                    activeCategory === 'all'
                        ? 'is-active'
                        : ''
                }`}
            >
                All
            </button>
            {categories.map((cat) => (
                <button
                    key={cat}
                    onClick={() => onCategoryChange(cat)}
                    className={`filter-pill h-9 px-4 rounded-full text-[11px] font-semibold uppercase tracking-[0.06em] ${
                        activeCategory === cat
                            ? 'is-active'
                            : ''
                    }`}
                >
                    {cat}
                </button>
            ))}
        </div>
    );
}
