import { Search } from 'lucide-react';

export default function SearchBar({ value, onChange, placeholder = 'Search books, authors, subjects…', onSubmit, className = '' }) {
  return (
    <form
      role="search"
      className={`search-bar ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
      }}
    >
      <Search size={18} aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        aria-label="Search the library"
      />
    </form>
  );
}
