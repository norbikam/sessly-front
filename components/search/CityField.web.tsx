import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { API_BASE_URL } from '../../api/client';
import { recordCityPick } from '../../utils/popularCities';
import { usePopularCities } from './usePopularCities';

type CityFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  onSearch: (city: string) => void;
  cities: readonly string[];
  placeholder?: string;
  accessibilityLabel?: string;
};

export default function CityField({
  value,
  onChangeText,
  onSearch,
  cities,
  placeholder = 'np. Słupsk',
  accessibilityLabel = 'Miasto',
}: CityFieldProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const { options, refresh } = usePopularCities();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: PointerEvent) => {
      const root = rootRef.current;
      if (root && event.target instanceof Node && root.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  const choose = (city: string) => {
    const name = city.trim();
    onChangeText(name);
    onSearch(name);
    recordCityPick(API_BASE_URL, name);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open || !options.length) {
        setOpen(true);
        setActive(0);
        refresh(value, cities);
        return;
      }
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => {
        if (current < 0) return delta > 0 ? 0 : options.length - 1;
        return (current + delta + options.length) % options.length;
      });
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (open && active >= 0 && options[active]) choose(options[active].city);
      else choose(value);
    }
  };

  const show = open && options.length > 0;

  return (
    <div ref={rootRef} style={{ position: 'relative', zIndex: 40, width: '100%', minWidth: 0 }}>
      <input
        value={value}
        role="combobox"
        aria-label={accessibilityLabel}
        aria-autocomplete="list"
        aria-expanded={show}
        aria-controls={listId}
        aria-activedescendant={show && active >= 0 ? `${listId}-${active}` : undefined}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        onPointerDown={() => {
          setOpen(true);
          setActive(0);
          refresh(value, cities);
        }}
        onFocus={() => {
          setOpen(true);
          setActive(0);
          refresh(value, cities);
        }}
        onChange={(event) => {
          const next = event.target.value;
          onChangeText(next);
          setOpen(true);
          setActive(0);
          refresh(next, cities);
        }}
        onKeyDown={onKeyDown}
        style={{
          width: '100%',
          minWidth: 0,
          border: 0,
          background: 'transparent',
          padding: '2px 0 0',
          font: 'inherit',
          fontSize: 16,
          fontWeight: 700,
          color: '#16141f',
          outline: 'none',
        }}
      />
      {show ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Miasta"
          style={{
            position: 'absolute',
            zIndex: 50,
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            margin: 0,
            padding: 6,
            listStyle: 'none',
            background: '#fff',
            border: '1px solid #e6e1f0',
            borderRadius: 14,
            boxShadow: '0 10px 30px rgba(40, 16, 80, 0.12)',
            maxHeight: 240,
            overflowY: 'auto',
            boxSizing: 'border-box',
          }}
        >
          {options.map((item, index) => {
            const selected = index === active;
            return (
              <li
                key={item.city}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={selected}
                onPointerDown={(event) => {
                  event.preventDefault();
                  choose(item.city);
                }}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(item.city);
                }}
                style={{
                  minHeight: 44,
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 12px',
                  borderRadius: 10,
                  fontWeight: 800,
                  cursor: 'pointer',
                  background: selected ? '#f3eefe' : 'transparent',
                  color: '#16141f',
                }}
              >
                {item.city}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
