'use client'
import styles from '@/app/admin/admin-shell.module.css'

interface AdminSearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  totalCount?: number
  filteredCount?: number
  label?: string
}

export default function AdminSearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  totalCount,
  filteredCount,
  label = 'Search records',
}: AdminSearchInputProps) {
  return (
    <div className={styles.searchBarRow}>
      <div className={styles.searchInputWrap}>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={styles.searchIcon}
          aria-hidden
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="search"
          aria-label={label}
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          className={styles.searchInput}
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange('')}
            className={styles.searchClearBtn}
          >
            ✕
          </button>
        )}
      </div>
      {typeof totalCount === 'number' && typeof filteredCount === 'number' && (
        <span className={styles.searchCount}>
          {value.trim() ? `${filteredCount} of ${totalCount}` : `${totalCount} total`}
        </span>
      )}
    </div>
  )
}
